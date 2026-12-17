import { apiFetch, API_BASE_URL, ApiError } from './apiFetch';

export const localResumeOnly = import.meta.env.VITE_LOCAL_ONLY === 'true';

function requireLocalResumeServer(): void {
  if (!localResumeOnly) return;
  const url = new URL(API_BASE_URL, window.location.href);
  if (!['127.0.0.1','localhost'].includes(url.hostname) || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new ApiError(0, null, 'The local mode will not send a resume to a remote server.');
  }
}

export interface ParseResumeResult {
  skills: string[];
}

/** Skills already extracted from the resumes on the server. */
export async function fetchSavedSkills(): Promise<ParseResumeResult> {
  requireLocalResumeServer();
  return apiFetch<ParseResumeResult>('/api/resume/skills', { redirect: localResumeOnly ? 'error' : 'follow' });
}

export async function parseResumeSkills(file: File): Promise<ParseResumeResult> {
  requireLocalResumeServer();
  return apiFetch<ParseResumeResult>('/api/resume/skills', {
    method: 'POST',
    headers: { 'Content-Type': 'application/pdf' },
    body: file,
    redirect: localResumeOnly ? 'error' : 'follow',
  });
}

export function resumeErrorMessage(e: unknown): string {
  const status = e instanceof ApiError ? e.status : 0;
  if (e instanceof ApiError && status === 0) return e.message;
  if (status === 413) return 'This file is larger than 10 MB.';
  if (status === 415) return 'Please upload a PDF.';
  if (status === 422) return 'We could not read any text in this PDF.';
  return 'Could not reach the server. Add your skills manually below.';
}
