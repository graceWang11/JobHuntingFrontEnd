import { applicationStatuses, safeJobUrl, type LocalApplication, type LocalStatus } from './localCareer';

export type ImportRow = { row: number; title: string; url: string; status: LocalStatus };
export type ImportPreview = { rows: ImportRow[]; issues: string[] };
const FILE_LIMIT = 2 * 1024 * 1024;
const ARCHIVE_LIMIT = 8 * 1024 * 1024;
const PREVIEW_LIMIT = 100;
const ROW_LIMIT = 1000;
const COL_LIMIT = 80;
const CELL_LIMIT = 8000;

export function readCsv(input: string): string[][] {
  const source = input.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  let endedQuote = false;
  const pushCell = () => {
    if (row.length >= COL_LIMIT) throw new Error('The spreadsheet has too many columns.');
    row.push(cell);
    cell = '';
    endedQuote = false;
  };
  const pushRow = () => {
    pushCell();
    if (rows.length >= ROW_LIMIT) throw new Error('Use a smaller file with at most 1,000 rows.');
    rows.push(row);
    row = [];
  };
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (source[i + 1] === '"') { cell += '"'; i++; }
      else { quoted = false; endedQuote = true; }
    } else if (ch === ',') pushCell();
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && source[i + 1] === '\n') i++;
      pushRow();
    } else if (endedQuote) {
      if (!/^[ \t]$/.test(ch)) throw new Error('The CSV has unexpected text after a quoted cell.');
    } else if (ch === '"') {
      if (cell) throw new Error('The CSV has a quote inside an unquoted cell.');
      quoted = true;
    } else cell += ch;
    if (cell.length > CELL_LIMIT) throw new Error('A spreadsheet cell exceeds the import limit.');
  }
  if (quoted) throw new Error('The CSV has an unclosed quoted cell.');
  if (row.length || cell || endedQuote) pushRow();
  return rows;
}

const norm = (s: string) => s.normalize('NFKC').trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
const field = (row: unknown[], index: number) => typeof row[index] === 'string' ? (row[index] as string).trim() : '';
const names = {
  title: new Set(['title', 'job', 'job title', 'job title or label', 'role', 'position', '岗位', '职位']),
  url: new Set(['url', 'link', 'job link', 'job url', 'application link', '链接', '职位链接']),
  status: new Set(['status', 'application status', 'stage', '状态', '申请状态']),
};
const statusMap: Record<string, LocalStatus> = {
  applied: 'Applied', submitted: 'Applied', screening: 'Screening', interview: 'Interview',
  offer: 'Offer', rejected: 'Rejected', withdrawn: 'Withdrawn', preparing: 'Preparing',
  draft: 'Preparing', 'to apply': 'Preparing', '已申请': 'Applied', '已投递': 'Applied',
  '面试': 'Interview', '被拒': 'Rejected', '准备中': 'Preparing',
};

export function normalizeRows(cells: unknown[][]): ImportPreview {
  if (cells.length > ROW_LIMIT || cells.some((row) => row.length > COL_LIMIT)) throw new Error('Use a smaller spreadsheet.');
  const first = cells.findIndex((row) => row.some((value) => typeof value === 'string' && value.trim()));
  if (first < 0) throw new Error('The spreadsheet is empty.');
  const headers = cells[first].map((value) => typeof value === 'string' ? norm(value) : '');
  const titleAt = headers.findIndex((value) => names.title.has(value));
  const urlAt = headers.findIndex((value) => names.url.has(value));
  const statusAt = headers.findIndex((value) => names.status.has(value));
  if (titleAt < 0 || urlAt < 0) throw new Error('The first row needs Job title and URL columns (Status is optional).');
  const issues: string[] = [];
  let hiddenIssues = 0;
  const note = (message: string) => { if (issues.length < 20) issues.push(message); else hiddenIssues++; };
  const rows: ImportRow[] = [];
  const seen = new Set<string>();
  for (let i = first + 1; i < cells.length; i++) {
    const row = cells[i];
    const title = field(row, titleAt);
    const value = field(row, urlAt);
    const sourceStatus = field(row, statusAt);
    if (!title && !value && !sourceStatus) continue;
    if (!title || title.length > 140 || !value || value.length > 2000) {
      note(`Row ${i + 1} skipped: missing or oversized job title or URL.`);
      continue;
    }
    let url: string;
    try { url = safeJobUrl(value); } catch { note(`Row ${i + 1} skipped: entered link is not an HTTP(S) URL.`); continue; }
    if (seen.has(url)) { note(`Row ${i + 1} skipped: duplicated link in this file.`); continue; }
    if (rows.length >= PREVIEW_LIMIT) { note('Showing the first 100 valid jobs. Split the file to import more.'); break; }
    seen.add(url);
    const status = Object.hasOwn(statusMap, norm(sourceStatus)) ? statusMap[norm(sourceStatus)] : 'Preparing';
    if (sourceStatus && !Object.hasOwn(statusMap, norm(sourceStatus))) note(`Row ${i + 1}: unrecognized status, previewed as Preparing.`);
    rows.push({row: i + 1, title, url, status});
  }
  if (hiddenIssues) issues.push(`${hiddenIssues} further row warnings omitted.`);
  return {rows, issues};
}

/** Check bounded, single-volume OOXML archives before invoking the XLSX reader. */
export function checkXlsx(bytes: ArrayBuffer): void {
  const data = new DataView(bytes);
  if (data.byteLength < 22) throw new Error('This file is not a valid .xlsx workbook.');
  let end = -1;
  for (let p = data.byteLength - 22; p >= Math.max(0, data.byteLength - 65557); p--) {
    if (data.getUint32(p, true) === 0x06054b50 && p + 22 + data.getUint16(p + 20, true) === data.byteLength) {
      end = p;
      break;
    }
  }
  if (end < 0) throw new Error('This file is not a valid .xlsx workbook.');
  const count = data.getUint16(end + 10, true);
  const size = data.getUint32(end + 12, true);
  const start = data.getUint32(end + 16, true);
  if (data.getUint16(end + 4, true) || data.getUint16(end + 6, true) ||
      data.getUint16(end + 8, true) !== count || !count || count > 60 || start + size !== end) {
    throw new Error('The workbook archive is unsupported or too complex.');
  }
  const names = new Set<string>();
  const decoder = new TextDecoder();
  let expanded = 0;
  let p = start;
  for (let i = 0; i < count; i++) {
    if (p + 46 > end || data.getUint32(p, true) !== 0x02014b50) throw new Error('Malformed workbook directory.');
    const method = data.getUint16(p + 10, true);
    const flags = data.getUint16(p + 8, true);
    const compressed = data.getUint32(p + 20, true);
    const length = data.getUint32(p + 24, true);
    const nameLength = data.getUint16(p + 28, true);
    const local = data.getUint32(p + 42, true);
    const next = p + 46 + nameLength + data.getUint16(p + 30, true) + data.getUint16(p + 32, true);
    expanded += length;
    if (next > end || local + 30 > start || data.getUint32(local, true) !== 0x04034b50 ||
      (flags & 1) || ![0, 8].includes(method) || length > 2 * 1024 * 1024 || expanded > ARCHIVE_LIMIT ||
      local + 30 + data.getUint16(local + 26, true) + data.getUint16(local + 28, true) + compressed > start) {
      throw new Error('The workbook is encrypted, malformed, or expands beyond the import limit.');
    }
    const name = decoder.decode(new Uint8Array(bytes, p + 46, nameLength)).toLowerCase();
    if (!name || names.has(name) || name.startsWith('/') || name.includes('\\') || name.includes('\0') ||
        name.split('/').includes('..') || /vbaproject|externallinks|embeddings|activex/i.test(name)) {
      throw new Error('This workbook contains unsupported or external content.');
    }
    names.add(name);
    p = next;
  }
  if (p !== end || !names.has('[content_types].xml') || !names.has('xl/workbook.xml')) {
    throw new Error('This file does not contain an Excel worksheet.');
  }
}

export async function parseLocalSpreadsheet(file: File): Promise<ImportPreview> {
  if (!file.size || file.size > FILE_LIMIT) throw new Error('Choose a nonempty file no larger than 2 MB.');
  const name = file.name.toLowerCase();
  if (name.endsWith('.csv')) return normalizeRows(readCsv(await file.text()));
  if (!name.endsWith('.xlsx')) throw new Error('Only .csv and .xlsx are supported.');
  const bytes = await file.arrayBuffer();
  checkXlsx(bytes);
  const { readSheet } = await import('read-excel-file/browser');
  return normalizeRows(await readSheet(bytes));
}

export function mergeConfirmedRows(existing: LocalApplication[], candidates: ImportRow[],
  newId: () => string = () => crypto.randomUUID(), updatedAt = new Date().toISOString()) {
  const seen = new Set(existing.map((item) => item.url));
  const incoming: LocalApplication[] = [];
  let duplicates = 0;
  for (const candidate of candidates.slice(0, PREVIEW_LIMIT)) {
    const url = safeJobUrl(candidate.url);
    const title = candidate.title.trim();
    if (!title || title.length > 140 || url.length > 2000 ||
        !applicationStatuses.includes(candidate.status)) throw new Error('Review the import fields before saving.');
    if (seen.has(url)) { duplicates++; continue; }
    seen.add(url);
    incoming.push({id: newId(), title, url, status: candidate.status, versionId: null, updatedAt});
  }
  return {data: [...incoming, ...existing], added: incoming.length, duplicates};
}
