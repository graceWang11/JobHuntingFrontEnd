import { apiFetch, ApiError } from './apiFetch';

export interface ParseResumeResult {
  skills: string[];
}

/** Skills already extracted from the resumes on the server. */
export function fetchSavedSkills(): Promise<ParseResumeResult> {
  return apiFetch<ParseResumeResult>('/api/resume/skills');
}

export function parseResumeSkills(file: File): Promise<ParseResumeResult> {
  return apiFetch<ParseResumeResult>('/api/resume/skills', {
    method: 'POST',
    headers: { 'Content-Type': 'application/pdf' },
    body: file,
  });
}

export function resumeErrorMessage(e: unknown): string {
  const status = e instanceof ApiError ? e.status : 0;
  if (status === 413) return 'This file is larger than 10 MB.';
  if (status === 415) return 'Please upload a PDF.';
  if (status === 422) return 'We could not read any text in this PDF.';
  return 'Could not reach the server. Add your skills manually below.';
}
