import { safeJobUrl } from './localCareer';

export type LocalExtractResult = {
  pages: { page: number; method: string; text: string; links: string[] }[];
  warnings: string[];
};
const LOCAL_ENDPOINT = 'http://127.0.0.1:8000/api/local/documents/extract';
const MAX_BYTES = 8 * 1024 * 1024;

export function documentMime(bytes: Uint8Array): string | null {
  const prefix = [...bytes.slice(0, 8)];
  const starts = (values: number[]) => values.every((byte, i) => prefix[i] === byte);
  if (starts([37,80,68,70,45])) return 'application/pdf';
  if (starts([137,80,78,71,13,10,26,10])) return 'image/png';
  if (starts([255,216,255])) return 'image/jpeg';
  return null;
}

export function normalizeLocalDocument(value: unknown): LocalExtractResult {
  if (!value || typeof value !== 'object' || !('pages' in value) || !Array.isArray(value.pages)
      || !('warnings' in value) || !Array.isArray(value.warnings)) {
    throw new Error('The local helper returned an unsupported result.');
  }
  const pages = value.pages.slice(0, 8).flatMap((row: unknown) => {
    if (!row || typeof row !== 'object') return [];
    const x = row as Record<string, unknown>;
    if (typeof x.page !== 'number' || !Number.isInteger(x.page) || x.page < 1 || x.page > 8 ||
        typeof x.method !== 'string' || typeof x.text !== 'string' || !Array.isArray(x.links)) return [];
    const links = x.links.slice(0, 35).flatMap((candidate: unknown) => {
      if (typeof candidate !== 'string' || candidate.length > 2000) return [];
      try { return [safeJobUrl(candidate)]; } catch { return []; }
    });
    return [{ page:x.page, method:x.method.slice(0,30), text:x.text.slice(0,18000), links:[...new Set(links)] }];
  });
  const warnings = value.warnings.filter((w): w is string => typeof w === 'string').slice(0,20).map((w)=>w.slice(0,450));
  return {pages, warnings};
}

export async function extractDocumentOnThisComputer(file: File): Promise<LocalExtractResult> {
  if (!['127.0.0.1','localhost'].includes(window.location.hostname)) {
    throw new Error('Document reading is enabled only when you open JobRadar locally.');
  }
  if (!file.size || file.size > MAX_BYTES) throw new Error('Choose a nonempty file up to 8 MB.');
  const mime = documentMime(new Uint8Array(await file.slice(0, 8).arrayBuffer()));
  if (!mime) throw new Error('Choose a PDF, PNG or JPEG file.');
  let response: Response;
  try {
    response = await fetch(LOCAL_ENDPOINT, {
      method:'POST', body:file, signal:AbortSignal.timeout(25000), redirect:'error',
      cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer',
      headers:{'Content-Type':mime,'X-JobRadar-Local-Import':'1'},
    });
  } catch {
    throw new Error('The local document helper did not respond. No remote fallback was used.');
  }
  if (!response.ok) {
    if (response.status === 413) throw new Error('The document exceeds the helper limit.');
    if (response.status === 422 || response.status === 415) throw new Error('The local helper could not read this document.');
    throw new Error('Document reading is unavailable in the local helper. No remote fallback was used.');
  }
  return normalizeLocalDocument(await response.json());
}
