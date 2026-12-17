import { DUMMY_JOBS } from '../data/jobs';
import { apiFetch, API_BASE_URL, envFlag } from './apiFetch';
import type { JobResultSource } from './localOverview';
import type { Job, UserPreferences } from './types';

export const useSavedJobResults = envFlag('VITE_USE_REAL_JOBS');

export interface JobMatchRequest {
  preferences: UserPreferences;
  resumeSkills: string[];
  limit?: number;
}

type LegacyMatch = { cachedAt: string; fresh: boolean; jobs: Job[] };
type StoredMatch = Partial<LegacyMatch> & { source?: unknown; lastSuccessfulRun?: unknown; snapshotSavedAt?: unknown };
export interface JobMatchResponse extends LegacyMatch {
  source: Exclude<JobResultSource, 'unavailable'>;
  lastSuccessfulRun: string | null;
}

export async function fetchMatchedJobs(req: JobMatchRequest, opts: { refresh?: boolean } = {}): Promise<Job[]> {
  return (await fetchMatchedJobsWithMeta(req, opts)).jobs;
}

export async function fetchMatchedJobsWithMeta(req: JobMatchRequest, opts: { refresh?: boolean } = {}): Promise<JobMatchResponse> {
  if (useSavedJobResults) {
    const localOnly = import.meta.env.VITE_LOCAL_ONLY === 'true';
    if (localOnly) {
      const target = new URL(API_BASE_URL, window.location.href);
      if (!['127.0.0.1', 'localhost'].includes(target.hostname) || !['http:', 'https:'].includes(target.protocol) || target.username || target.password) {
        throw new Error('Local mode requires a loopback job API');
      }
    }
    const qs = opts.refresh ? '?refresh=1' : '';
    const path = localOnly ? '/api/local/jobs/match' : '/api/jobs/match';
    const result = await apiFetch<StoredMatch>(path + qs, {
      method: 'POST', json: req, redirect: localOnly ? 'error' : 'follow',
      headers: localOnly ? { 'X-JobRadar-Local-Match': '1' } : undefined,
    });
    if (!Array.isArray(result.jobs)) throw new Error('Unsupported local job result');
    if (localOnly && result.source !== 'saved' && result.source !== 'no_snapshot') {
      throw new Error('Local job endpoint returned an unknown source state');
    }
    const source = result.source === 'no_snapshot' ? 'no_snapshot' : 'saved';
    const stamp = result.snapshotSavedAt ?? result.lastSuccessfulRun;
    return { jobs: result.jobs, cachedAt: result.cachedAt ?? '', fresh: result.fresh ?? false, source, lastSuccessfulRun: typeof stamp === 'string' ? stamp : null };
  }
  const jobs = [...DUMMY_JOBS].sort((a, b) => b.matchScore - a.matchScore).slice(0, req.limit ?? 8);
  return { cachedAt: '', fresh: false, jobs, source: 'samples', lastSuccessfulRun: null };
}
