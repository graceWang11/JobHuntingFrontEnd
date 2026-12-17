import type { LocalExperience } from './localCareer';

const stop = new Set('a an and are as at be by can for from have in is it of on or our so that the their this to use with you your required preferred must experience using knowledge strong excellent demonstrated ability skills proficiency practical minimum years year'.split(' '));
const tokens = (s: string) => s.normalize('NFKC').toLocaleLowerCase().match(/\.net\b|[\p{L}\p{N}]+(?:\+\+|#)?/gu) ?? [];
export type MatchResult = { hits: number; total: number; items: { requirement: string; evidence: string | null }[] };

export function compareLocalExperience(input: string, experiences: LocalExperience[]): MatchResult {
  if (input.length > 3000) throw new Error('Use at most 3,000 characters of job requirements.');
  const lines = [...new Set(input.split(/\r?\n/).map((line) => line.trim().replace(/^[-*•]\s+/, '')).filter(Boolean))];
  if (!lines.length || lines.length > 15 || lines.some((line) => line.length > 240)) {
    throw new Error('Enter 1–15 short requirements, one per line, up to 240 characters each.');
  }
  if (!experiences.length) throw new Error('Save and confirm a work experience entry first.');
  const bullets = experiences.slice(0, 100).flatMap((experience) =>
    experience.bullets.slice(0, 8).filter((text) => typeof text === 'string' && text.trim())
      .map((text) => ({ text, terms: new Set(tokens(text)) })));
  if (!bullets.length) throw new Error('Save at least one reviewed résumé bullet first.');
  const items = lines.map((requirement) => {
    const terms = [...new Set(tokens(requirement).filter((word) => !stop.has(word)))];
    const matches = terms.length > 0 && bullets.find((bullet) => terms.every((term) => bullet.terms.has(term)));
    return { requirement, evidence: matches ? matches.text : null };
  });
  return { items, total: items.length, hits: items.filter((item) => item.evidence !== null).length };
}