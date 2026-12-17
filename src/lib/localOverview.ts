export type JobResultSource = 'samples' | 'saved' | 'no_snapshot' | 'unavailable';

export interface JobResultMessage { label: string; detail: string; }

export interface ApplicationEntry { url?: string; status: string; updatedAt?: string; }

export interface ApplicationSummary { applications: number; appliedThisWeek: number; interviews: number; offers: number; }

const MILESTONES = new Set(['applied', 'screening', 'interview', 'offer', 'rejected', 'withdrawn']);
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function parseTime(value?: string | null): number | null {
  if (typeof value !== 'string' || value.trim() === '') return null;
  const t = Date.parse(value);
  return Number.isFinite(t) ? t : null;
}

const normStatus = (e: ApplicationEntry): string => String(e.status ?? '').trim().toLowerCase();
const isMilestone = (e: ApplicationEntry): boolean => MILESTONES.has(normStatus(e));

export function jobResultMessage(source: JobResultSource, lastSuccessfulRun: string | null = null): JobResultMessage {
  switch (source) {
    case 'samples':
      return { label: 'Samples', detail: 'These are example jobs for demonstration only. They are never live listings.' };
    case 'saved': {
      const t = parseTime(lastSuccessfulRun);
      const when = t === null ? 'Saved from an earlier run (time unknown).' : `Local snapshot saved on ${new Date(t).toLocaleString()}.`;
      return { label: 'Saved results', detail: `${when} Refresh only reruns matching on this saved snapshot; it does not fetch new jobs.` };
    }
    case 'no_snapshot':
      return { label: 'No local snapshot yet', detail: 'No job results have been saved on this device yet.' };
    case 'unavailable':
      return { label: 'Backend unavailable', detail: 'The job backend could not be reached. This does not mean there are no jobs.' };
  }
}

/** Returns true if candidate should replace current. Earlier (local) entries win ties. */
function isBetter(candidate: ApplicationEntry, current: ApplicationEntry): boolean {
  const cm = isMilestone(candidate), um = isMilestone(current);
  if (cm !== um) return cm;
  const ct = parseTime(candidate.updatedAt), ut = parseTime(current.updatedAt);
  if (ct === null) return false;
  return ut === null || ct > ut;
}

export function mergeApplications<T extends ApplicationEntry>(local: T[], imported: T[]): T[] {
  const byUrl = new Map<string, T>();
  const withoutUrl: T[] = [];

  for (const entry of [...(local ?? []), ...(imported ?? [])]) {
    const url = typeof entry?.url === 'string' ? entry.url.trim() : '';
    if (!url) { withoutUrl.push(entry); continue; }
    const current = byUrl.get(url);
    if (!current || isBetter(entry, current)) byUrl.set(url, entry);
  }

  return [...byUrl.values(), ...withoutUrl];
}

export function summarizeApplications(local: ApplicationEntry[], imported: ApplicationEntry[], nowMillis: number): ApplicationSummary {
  const milestones = mergeApplications(local, imported).filter(isMilestone);
  const weekStart = nowMillis - WEEK_MS;

  return {
    applications: milestones.length,
    appliedThisWeek: milestones.filter((e) => {
      const t = parseTime(e.updatedAt);
      return t !== null && t >= weekStart && t <= nowMillis;
    }).length,
    interviews: milestones.filter((e) => normStatus(e) === 'interview').length,
    offers: milestones.filter((e) => normStatus(e) === 'offer').length,
  };
}