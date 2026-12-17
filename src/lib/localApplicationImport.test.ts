import { describe, it, expect } from 'vitest';
import { checkXlsx, mergeConfirmedRows, normalizeRows, readCsv } from './localApplicationImport';

describe('local application import', () => {
  it('reads quoted cells, multiline text and a BOM', () => {
    const rows = readCsv('\uFEFFJob title,URL,Status\r\n"Analyst, Data","https://jobs.test/a","Applied"\r\n"QA ""Lead""\nTeam",https://jobs.test/b');
    expect(rows[1][0]).toBe('Analyst, Data');
    expect(rows[2][0]).toBe('QA "Lead"\nTeam');
    expect(normalizeRows(rows).rows.map((row) => row.status)).toEqual(['Applied', 'Preparing']);
    expect(() => readCsv('title,url\n"unfinished')).toThrow(/unclosed/);
  });
  it('does not infer unrecognized status, follow unsafe URLs, or preview duplicates', () => {
    const result = normalizeRows([
      ['Title','Link','Status'], ['Candidate','https://jobs.test/a','not sure'],
      ['Copy','https://jobs.test/a','Applied'], ['Unsafe','javascript:alert(1)','Offer'],
      ['False alias','https://jobs.test/c','__proto__'],
    ]);
    expect(result.rows.map((row)=>row.status)).toEqual(['Preparing','Preparing']);
    expect(result.issues).toHaveLength(4);
  });
  it('keeps existing records and deduplicates confirmed links', () => {
    const row = {row: 2, title:'Example', url:'https://jobs.test/a', status:'Applied' as const};
    const a = mergeConfirmedRows([], [row], ()=>'synthetic');
    const b = mergeConfirmedRows(a.data, [{...row,status:'Offer'}], ()=>'do-not-use');
    expect(b.data).toEqual(a.data);
    expect(b.duplicates).toBe(1);
    expect(() => checkXlsx(new ArrayBuffer(40))).toThrow(/valid/);
  });
});
