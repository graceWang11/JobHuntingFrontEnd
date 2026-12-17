import type { LocalApplication, LocalExperience } from './localCareer';
import { careerKeys, safeJobUrl, writeLocal } from './localCareer';
import { mergeConfirmedRows } from './localApplicationImport';

export type JobAdDraft = { title: string; url: string; description: string };
export type JobAdReview = {
  title: string;
  url: string;
  matchedSkills: string[];
  evidence: string[];
  workRightsText?: string;
};

const MAX_DESCRIPTION = 18_000;
const locallyNormalized = (text: string) => text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
const escapeRegex = (part: string) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function termPattern(term: string) {
  // Treat C, C++, C#, .NET and SQL as literal skills, not substrings of another skill.
  const left = /[\p{L}\p{N}+#_]/u.test(term[0]) ? '[\\p{L}\\p{N}+#_]' : '[\\p{L}\\p{N}+#_.]';
  return new RegExp('(?<!' + left + ')' + escapeRegex(term) + '(?![\\p{L}\\p{N}+#_])', 'u');
}

function workRightsLine(desc: string): string | undefined {
  const cues = /\b(?:citizens?(?:hip)?|permanent\s+residen(?:cy|ts?|t\s+status)|pr\s+only|visa\s+sponsorship|work(?:ing)?\s+rights|security\s+clearance)\b/i;
  for (const line of desc.split(/\r?\n|(?<=[.!?])\s+/u)) {
    const hit = cues.exec(line);
    if (!hit || hit.index === undefined) continue;
    const start = Math.max(0, hit.index - 75);
    const finish = Math.min(line.length, hit.index + 140);
    return (start > 0 ? '…' : '') + line.slice(start, finish).trim() + (finish < line.length ? '…' : '');
  }
  return undefined;
}

export function reviewJobAd(draft: JobAdDraft, skills: readonly string[], experiences: readonly LocalExperience[]): JobAdReview {
  const title = draft.title.trim();
  const desc = draft.description.trim();
  if (!title || title.length > 140) throw new Error('Enter a job title of up to 140 characters.');
  if (!desc || desc.length > MAX_DESCRIPTION) throw new Error('Paste a description of up to 18,000 characters.');
  const url = safeJobUrl(draft.url);
  if (url.length > 2000) throw new Error('Enter a link of up to 2,000 characters.');

  const normalized = locallyNormalized(title + ' ' + desc);
  const matched = new Map<string, { label: string; pattern: RegExp }>();
  for (const skill of skills.slice(0, 200)) {
    if (typeof skill !== 'string') continue;
    const term = locallyNormalized(skill);
    if (!term || term.length > 120 || matched.has(term)) continue;
    const pattern = termPattern(term);
    if (pattern.test(normalized)) matched.set(term, { label: skill.trim(), pattern });
  }
  const patterns = [...matched.values()].map((item) => item.pattern);
  const evidence = new Set<string>();
  if (patterns.length) {
    for (const row of experiences.slice(0, 100)) {
      if (!Array.isArray(row.bullets)) continue;
      for (const bullet of row.bullets.slice(0, 8)) {
        if (typeof bullet === 'string' && bullet.trim() && patterns.some((p) => p.test(locallyNormalized(bullet)))) {
          evidence.add(bullet.trim().slice(0, 600));
        }
        if (evidence.size >= 6) break;
      }
      if (evidence.size >= 6) break;
    }
  }
  return { title, url, matchedSkills: [...matched.values()].map((item) => item.label), evidence: [...evidence], workRightsText: workRightsLine(desc) };
}

export function trackReviewedJob(review: Pick<JobAdReview, 'title' | 'url'>): 'added' | 'duplicate' {
  let added = false;
  writeLocal<LocalApplication>(careerKeys.applications, (existing) => {
    const result = mergeConfirmedRows(existing, [{
      title: review.title, url: review.url, row: 1, status: 'Preparing',
    }]);
    added = result.added > 0;
    return added ? result.data : existing;
  });
  return added ? 'added' : 'duplicate';
}
