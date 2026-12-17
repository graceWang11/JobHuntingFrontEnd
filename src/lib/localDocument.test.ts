import { describe, expect, it } from 'vitest';
import { documentMime, normalizeLocalDocument } from './localDocument';
describe('local document bridge',()=>{
  it('identifies the real file type rather than the extension',()=>{
    expect(documentMime(new Uint8Array([37,80,68,70,45]))).toBe('application/pdf');
    expect(documentMime(new Uint8Array([255,216,255]))).toBe('image/jpeg');
    expect(documentMime(new Uint8Array([60,33,43,68,69,41,59,77]))).toBe(null);
  });
  it('accepts only ordinary URL evidence and never trusts an extracted status',()=>{
    const r=normalizeLocalDocument({pages:[{page:1,method:'text',text:'synthetic',status:'Applied',
      links:['javascript:alert(1)','https://jobs.test/x','https://user@jobs.test','https://jobs.test/x']}],warnings:[]});
    expect(r.pages[0]).toEqual({page:1,method:'text',text:'synthetic',links:['https://jobs.test/x']});
  });
});