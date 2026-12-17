import { beforeEach, describe, expect, it, vi } from 'vitest';
import { careerKeys, createResumeText, draftExperience, readLocal, safeJobUrl, writeLocal } from './localCareer';

beforeEach(() => localStorage.clear());

describe('browser-only career data', () => {
  it('formats real experience without inventing details and renders only reviewed bullets', () => {
    expect(draftExperience('I helped with incident triage; I did testing for release 3.')).toEqual([
      'Assisted with incident triage.', 'Tested release 3.',
    ]);
    expect(() => draftExperience('我负责测试和缺陷管理')).toThrow(/English notes/);
    const draft = createResumeText('Example Person', [{
      id: 'x', role: 'Support Analyst', company: 'Example Co', start_month: '2025-01',
      end_month: null, notes: 'Original private notes', bullets: ['Tested release 3.'],
    }]);
    expect(draft).toContain('Tested release 3.');
    expect(draft).not.toMatch(/Original private notes|Present/);
  });
  it('saves records in the browser, reports storage failures, and never uses fetch', () => {
    const network = vi.spyOn(globalThis, 'fetch');
    writeLocal<{ id: string }>(careerKeys.resumes, () => [{ id: '1' }]);
    writeLocal<{ id: string }>(careerKeys.resumes, (rows) => [...rows, { id: '2' }]);
    expect(readLocal(careerKeys.resumes)).toEqual([{ id: '1' }, { id: '2' }]);
    localStorage.setItem(careerKeys.applications, 'corrupt data');
    expect(() => writeLocal(careerKeys.applications, () => [])).toThrow();
    expect(localStorage.getItem(careerKeys.applications)).toBe('corrupt data');
    expect(network).not.toHaveBeenCalled();
    network.mockRestore();
  });
  it('accepts only job-link web URLs without embedded credentials', () => {
    expect(safeJobUrl(' https://jobs.example/1 ')).toBe('https://jobs.example/1');
    for (const url of ['javascript:alert(1)', 'file:///test.pdf', 'https://user:pass@example.com/']) {
      expect(() => safeJobUrl(url)).toThrow();
    }
  });
});
