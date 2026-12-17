import { beforeEach, expect, it } from 'vitest';
import { careerKeys, readLocal, writeLocal, type LocalApplication, type LocalExperience } from './localCareer';
import { reviewJobAd, trackReviewedJob } from './jobAdReview';

const draft = {
  title: ' Synthetic Analyst ',
  url: 'https://example.test/job-1',
  description: 'Experience with C++ and PostgreSQL. Australian citizenship required.',
};
beforeEach(() => localStorage.clear());
it('finds literal confirmed skills only and quotes meaningful work-rights wording without a verdict', () => {
  const e: LocalExperience = { id:'qa', role:'Analyst', company:'Test', start_month:null, end_month:null, notes:'Do not cite raw notes', bullets:['Supported C++ releases.', 'Used SQL.'] };
  const review = reviewJobAd(draft, ['C', 'C++', 'SQL', ' c++ '], [e]);
  expect(review.matchedSkills).toEqual(['C++']);
  expect(review.evidence).toEqual(['Supported C++ releases.']);
  expect(review.workRightsText).toContain('citizenship required');
  expect(review).not.toHaveProperty('description');
  expect(readLocal(careerKeys.applications)).toEqual([]);
});
it('adds only title and link as Preparing and does not replace existing status', () => {
  const review = reviewJobAd(draft, [], []);
  expect(trackReviewedJob(review)).toBe('added');
  writeLocal<LocalApplication>(careerKeys.applications, rows => rows.map(row => ({ ...row, status:'Interview' })));
  expect(trackReviewedJob(review)).toBe('duplicate');
  const stored = readLocal<LocalApplication>(careerKeys.applications);
  expect(stored).toHaveLength(1);
  expect(stored[0]).toMatchObject({title:'Synthetic Analyst',status:'Interview'});
  expect(JSON.stringify(stored)).not.toContain(draft.description);
});
it('rejects credentialed or non-http links and empty descriptions', () => {
  for (const url of ['javascript:alert(1)', 'file:///tmp/a', 'https://user:pass@example.test/']) {
    expect(() => reviewJobAd({ ...draft, url }, [], [])).toThrow();
  }
  expect(() => reviewJobAd({ ...draft, description:'  ' }, [], [])).toThrow();
});
