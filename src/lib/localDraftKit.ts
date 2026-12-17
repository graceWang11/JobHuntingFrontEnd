import { createResumeText, type LocalExperience } from './localCareer';
export const localDraftKitKey = 'jobradar.local-draft-kits.v1';
export const trialKitLimit = 3;
export type LocalDraftKit = {id:string; jobId:string; resume:string; coverLetter:string; createdAt:string; deleted?:boolean};

export function createLocalDraftKit(input: {jobId:string; jobTitle:string; name:string; company:string},
  experience: LocalExperience[], previous: LocalDraftKit[],
  createId: () => string = () => crypto.randomUUID(), createdAt = new Date().toISOString()): LocalDraftKit {
  if (previous.length >= trialKitLimit) throw new Error('All three local trial drafts have been used. Saved drafts can still be edited.');
  const role=input.jobTitle.trim(), name=input.name.trim(), company=input.company.trim();
  if(!role||role.length>140||company.length>140||!name||name.length>140) throw new Error('Enter a valid job title and your profile name.');
  const entries=experience.slice(0,12).filter(x=>x.bullets.some(b=>b.trim()));
  const first=entries.flatMap(x=>x.bullets.filter(b=>b.trim())).slice(0,3);
  if(!first.length) throw new Error('Save and confirm at least one work experience entry first.');
  const target=company ? `${role} at ${company}` : role;
  const resume=[`Applying for ${target}`,createResumeText(name,entries)].join('\n\n');
  if(resume.length>50000) throw new Error('Shorten the saved experience before generating.');
  const coverLetter=['Dear Hiring Team,',`I am applying for ${target}. My work experience includes:`,
    first.map(b=>`• ${b}`).join('\n'),
    'Thank you for considering my application. I would welcome the opportunity to discuss how my experience relates to the role.',
    `Kind regards,\n${name}`].join('\n\n');
  return {id:createId(),jobId:input.jobId,createdAt,resume,coverLetter};
}
export function reviseLocalDraftKit(previous:LocalDraftKit[],id:string,jobId:string,resume:string,coverLetter:string):LocalDraftKit[]{
  const r=resume.trim(), c=coverLetter.trim();
  if(!r||!c||r.length>50000||c.length>20000) throw new Error('Both drafts need text within the edit limits.');
  if(!previous.some(x=>x.id===id&&x.jobId===jobId&&!x.deleted)) throw new Error('That draft no longer exists for this job.');
  return previous.map(x=>x.id===id&&x.jobId===jobId?{...x,resume:r,coverLetter:c}:x);
}


export function forgetLocalDraftKit(previous:LocalDraftKit[], id:string, jobId:string):LocalDraftKit[] {
  if (!previous.some(x => x.id === id && x.jobId === jobId && !x.deleted)) {
    throw new Error('That draft has already been removed.');
  }
  return previous.map(x => x.id === id && x.jobId === jobId
    ? {id:x.id, jobId:'', resume:'', coverLetter:'', createdAt:'', deleted:true}
    : x);
}
