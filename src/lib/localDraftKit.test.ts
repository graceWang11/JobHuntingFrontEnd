import { describe,it,expect } from 'vitest';
import { createLocalDraftKit, reviseLocalDraftKit, forgetLocalDraftKit } from './localDraftKit';
const input={name:'Synthetic Person',jobTitle:'Analyst',jobId:'job-1',company:'Example Co'};
const experiences=[{id:'experience-1',role:'Tester',company:'Sample',start_month:null,end_month:null,
  notes:'Unconfirmed 50% impact',bullets:['Tested software releases.']}];
describe('local trial application drafts',()=>{
  it('uses only confirmed experience and labels the target as an application',()=>{
    const result=createLocalDraftKit(input,experiences,[],()=>'kit-1');
    expect(result.resume).toContain('Applying for Analyst at Example Co');
    expect(result.resume).toContain('Tester | Sample');
    expect(result.coverLetter).toContain('Tested software releases.');
    expect(result.resume+result.coverLetter).not.toContain('50%');
    expect(reviseLocalDraftKit([result],result.id,input.jobId,'edited resume','edited cover')[0].resume).toBe('edited resume');
  });
  it('does not draft without evidence or after the three-browser trial',()=>{
    expect(()=>createLocalDraftKit(input,[],[])).toThrow(/confirm/);
    const kit=createLocalDraftKit(input,experiences,[],()=>'kit');
    const deleted=forgetLocalDraftKit([kit],kit.id,input.jobId)[0];
    expect(deleted).toMatchObject({resume:'',coverLetter:'',jobId:'',createdAt:'',deleted:true});
    expect(()=>createLocalDraftKit(input,experiences,[deleted,kit,kit])).toThrow(/three/);
  });
});