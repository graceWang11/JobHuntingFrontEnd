import React, { useState } from 'react';

type Kit = { id: string; resume: string; coverLetter: string; createdAt: string };
type Props = {
  jobTitle: string;
  kits: Kit[];
  remaining: number;
  onGenerate: (company: string) => Kit;
  onSave: (id: string, resume: string, coverLetter: string) => void;
  onDelete: (id: string) => void;
};
type Edit = { resume: string; coverLetter: string; dirty: boolean };

const css = `
.ldk{box-sizing:border-box;max-width:1000px;margin:0 auto;padding:24px;border-radius:16px;color:#eaf0ff;background:rgba(10,20,48,.94);border:1px solid rgba(160,190,255,.25);backdrop-filter:blur(14px)}
.ldk *{box-sizing:border-box}
.ldk-grid{display:grid;grid-template-columns:240px minmax(0,1fr);gap:20px}
.ldk label{display:block;margin:12px 0 4px;font-weight:600}
.ldk input,.ldk textarea{width:100%;padding:10px;border-radius:8px;border:1px solid #6178ad;background:#081230;color:#fff;font:inherit}
.ldk textarea{min-height:260px;resize:vertical}
.ldk button{padding:10px 14px;margin-top:10px;border-radius:8px;border:1px solid #8fb0ff;background:#1d3a7a;color:#fff;font:inherit;cursor:pointer}
.ldk button:disabled{opacity:.5;cursor:not-allowed}
.ldk button[aria-pressed=true]{background:#dbe6ff;color:#0a1430;font-weight:700}
.ldk :focus-visible{outline:3px solid #ffd166;outline-offset:2px}
.ldk ul{list-style:none;padding:0;margin:0}
.ldk li button{width:100%;text-align:left}
@media (max-width:700px){.ldk{padding:14px}.ldk-grid{grid-template-columns:minmax(0,1fr)}}
`;

function downloadDraft(name: string, value: string) {
  const url = URL.createObjectURL(new Blob([value + '\n'], {type: 'text/plain;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = name + '.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function when(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function Panel({ jobTitle, kits, remaining, onGenerate, onSave, onDelete }: Props) {
  const [company, setCompany] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [fresh, setFresh] = useState<Kit | null>(null);
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [deleteId,setDeleteId] = useState<string | null>(null);

  const all = fresh && !kits.some(k => k.id === fresh.id) ? [fresh, ...kits] : kits;
  const list = [...all].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const current = list.find(k => k.id === selected) || list[0];
  const draft = current ? edits[current.id] || { ...current, dirty: false } : null;

  function fail(e: unknown, fallback: string) {
    setStatus('');
    setError(e instanceof Error && e.message ? e.message : fallback);
  }
  function generate(e: React.MouseEvent) {
    if (e.detail > 1 || remaining <= 0) return;
    setError('');
    try {
      const kit = onGenerate(company.trim());
      setFresh(kit);
      setSelected(kit.id);
      setStatus('Drafts generated. Review them before using.');
    } catch (err) {
      fail(err, 'Could not generate drafts.');
    }
  }
  function change(field: 'resume' | 'coverLetter', value: string) {
    if (!current || !draft) return;
    setSelected(current.id);
    setEdits({ ...edits, [current.id]: { ...draft, [field]: value, dirty: true } });
    setStatus('');
    setError('');
  }
  function save() {
    if (!current || !draft) return;
    setError('');
    try {
      onSave(current.id, draft.resume, draft.coverLetter);
      setEdits({ ...edits, [current.id]: { ...draft, dirty: false } });
      setStatus('Draft edits saved.');
    } catch (err) {
      fail(err, 'Could not save draft edits.');
    }
  }

  return (
    <section className='ldk' aria-labelledby='ldk-title'>
      <style>{css}</style>
      <h2 id='ldk-title'>Application drafts</h2>
      <p><strong>{jobTitle}</strong></p>
      <p>Dev trial remaining: {remaining} (browser-only, no payment, no upload)</p>
      <p>Local template, drafted only from confirmed experience. Review everything first. Nothing is ever submitted automatically.</p>
      <label htmlFor='ldk-company'>Company for cover letter (optional)</label>
      <input id='ldk-company' value={company} maxLength={140} onChange={e => setCompany(e.target.value)} />
      <button type='button' onClick={generate} disabled={remaining <= 0}>Generate resume and cover letter</button>
      {error && <p role='alert' style={{ color: '#ffb4b4' }}>{error}</p>}
      <p role='status'>{status}</p>
      <div className='ldk-grid'>
        <nav aria-label='Prior draft kits'>
          <h3>Saved kits</h3>
          <p>Each generate consumes one trial. Edits do not count.</p>
          {list.length === 0 && <p>No drafts yet.</p>}
          <ul>{list.map(k => (
            <li key={k.id}>
              <button type='button' aria-pressed={k.id === current?.id} onClick={() => { setSelected(k.id); setStatus(''); setError(''); }}>
                {when(k.createdAt)}{k.id === current?.id ? ' (selected)' : ''}{edits[k.id]?.dirty ? ' - unsaved edits' : ''}
              </button>
            </li>
          ))}</ul>
        </nav>
        {draft && (
          <div>
            <label htmlFor='ldk-resume'>Resume draft</label>
            <textarea id='ldk-resume' value={draft.resume} maxLength={50000} onChange={e => change('resume', e.target.value)} />
            <label htmlFor='ldk-cover'>Cover letter draft</label>
            <textarea id='ldk-cover' value={draft.coverLetter} maxLength={20000} onChange={e => change('coverLetter', e.target.value)} />
            <button type='button' onClick={save} disabled={!draft.dirty}>Save draft edits</button>
            <button type='button' onClick={() => downloadDraft('resume-draft', draft.resume)} disabled={!draft.resume.trim()}>Download resume TXT</button>
            <button type='button' onClick={() => downloadDraft('cover-letter-draft', draft.coverLetter)} disabled={!draft.coverLetter.trim()}>Download cover letter TXT</button>
            {current && <>
              <button type='button' onClick={() => setDeleteId(current.id)}>Delete saved drafts</button>
              {deleteId === current.id && <div>
                <p>Remove both documents from this browser? This does not reset the trial counter.</p>
                <button type='button' onClick={() => {
                  try {
                    onDelete(current.id);
                    setFresh(null); setSelected(null); setDeleteId(null); setError('');
                    setEdits(previous => { const next={...previous}; delete next[current.id]; return next; });
                    setStatus('Draft content deleted from this browser.');
                  } catch (err) { fail(err, 'Could not delete drafts.'); }
                }}>Confirm draft deletion</button>
                <button type='button' onClick={() => setDeleteId(null)}>Keep drafts</button>
              </div>}
            </>}
          </div>
        )}
      </div>
    </section>
  );
}

export function LocalDraftKitPanel(props: Props) {
  return <Panel key={props.jobTitle} {...props} />;
}

