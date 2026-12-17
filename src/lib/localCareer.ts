// Local development mode: these functions never send career data over the network.
export type ExperienceInput = {
  role: string; company: string; start_month: string | null; end_month: string | null;
  notes: string; bullets: string[];
};
export type LocalExperience = ExperienceInput & { id: string };
export type ResumeVersion = { id: string; title: string; text: string; createdAt: string };
export const applicationStatuses = ['Preparing', 'Applied', 'Screening', 'Interview', 'Offer', 'Rejected', 'Withdrawn'] as const;
export type LocalStatus = typeof applicationStatuses[number];
export type LocalApplication = {
  id: string; title: string; url: string; status: LocalStatus;
  versionId: string | null; updatedAt: string;
};

export const careerKeys = {
  experiences: 'jobradar.local-experiences.v1',
  resumes: 'jobradar.local-resumes.v1',
  applications: 'jobradar.local-applications.v1',
} as const;
export const careerChange = 'jobradar:local-career-change';

export function readLocal<T>(key: string): T[] {
  const raw = localStorage.getItem(key);
  if (raw === null) return [];
  const data: unknown = JSON.parse(raw);
  if (!Array.isArray(data) || !data.every((row) => row && typeof row.id === 'string')) {
    throw new Error('Local data could not be read. Nothing was overwritten.');
  }
  return data as T[];
}

export function writeLocal<T>(key: string, change: (previous: T[]) => T[]): T[] {
  const next = change(readLocal<T>(key));
  localStorage.setItem(key, JSON.stringify(next));
  window.dispatchEvent(new Event(careerChange));
  return next;
}

export function draftExperience(notes: string): string[] {
  if (/[^\p{Script=Latin}\P{L}]/u.test(notes)) {
    throw new Error('The offline formatter takes English notes. You can still write your English bullets manually.');
  }
  const lines = notes.trim().split(/[\r\n;]+|(?<=[.!?])\s+(?=[A-Z])/u)
    .map((line) => line.trim().replace(/^(?:[-*•]\s*|\d+[.)]\s+)/u, '').replace(/^I\s+/i, '')
      .replace(/^helped (?:with|on) /i, 'Assisted with ')
      .replace(/^worked on /i, 'Contributed to ')
      .replace(/^did testing (?:for|on) /i, 'Tested '))
    .filter(Boolean)
    .map((line) => line[0].toUpperCase() + line.slice(1) + (/[.!?]$/u.test(line) ? '' : '.'));
  const unique = [...new Set(lines)];
  if (!unique.length || unique.length > 8 || unique.some((line) => line.length > 600)) {
    throw new Error('Use one to eight short notes, one responsibility per line.');
  }
  return unique;
}

export function createResumeText(name: string, entries: LocalExperience[]): string {
  const jobs = entries.map((entry) => {
    const dates = entry.start_month ? [entry.start_month, entry.end_month].filter(Boolean).join(' to ') : '';
    return [`${entry.role} | ${entry.company}`, dates, ...entry.bullets.map((bullet) => `• ${bullet}`)]
      .filter(Boolean).join('\n');
  });
  return [name.trim(), ...(jobs.length ? ['WORK EXPERIENCE', jobs.join('\n\n')] : [])]
    .filter(Boolean).join('\n\n');
}

export function safeJobUrl(value: string): string {
  try {
    const url = new URL(value.trim());
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error();
    return url.href;
  } catch {
    throw new Error('Enter a complete http or https job link.');
  }
}

export function readableError(error: unknown): string {
  if (error instanceof DOMException || error instanceof SyntaxError) {
    return 'Browser storage is unavailable or full. Your changes were not saved.';
  }
  return error instanceof Error ? error.message : 'Could not complete the local change.';
}
