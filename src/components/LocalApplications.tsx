import { useState } from 'react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Card } from './ui/Card';
import { LocalDraftKitPanel } from './LocalDraftKitPanel';
import { createLocalDraftKit, reviseLocalDraftKit, forgetLocalDraftKit, localDraftKitKey, trialKitLimit, type LocalDraftKit } from '../lib/localDraftKit';
import { useUser } from '../context/UserContext';
import { LocalDocumentPanel } from './LocalDocumentPanel';
import { extractDocumentOnThisComputer } from '../lib/localDocument';
import { LocalMatchPanel } from './LocalMatchPanel';
import { compareLocalExperience } from '../lib/localCareerMatch';
import { LocalImportPanel } from './LocalImportPanel';
import { mergeConfirmedRows, parseLocalSpreadsheet, type ImportRow } from '../lib/localApplicationImport';
import { applicationStatuses, careerKeys, readableError, readLocal, safeJobUrl, writeLocal,
  type LocalApplication, type LocalExperience, type LocalStatus, type ResumeVersion } from '../lib/localCareer';

const field = 'ml-2 rounded-lg border border-black/15 bg-white/70 p-1';

export function LocalApplications() {
  const [initial] = useState(() => {
    try {
      return { rows: readLocal<LocalApplication>(careerKeys.applications),
        versions: readLocal<ResumeVersion>(careerKeys.resumes), error: '' };
    } catch (e) { return { rows: [], versions: [], error: readableError(e) }; }
  });
  const [rows, setRows] = useState(initial.rows);
  const { profile } = useUser();
  const [kits, setKits] = useState(() => {
    try { return readLocal<LocalDraftKit>(localDraftKitKey); }
    catch { return []; }
  });
  const [draftId, setDraftId] = useState<string | null>(null);
  const draftJob = rows.find((row) => row.id === draftId);
  const [title, setTitle] = useState('');
  const [link, setLink] = useState('');
  const [error, setError] = useState(initial.error);
  const [notice, setNotice] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [compareId, setCompareId] = useState<string | null>(null);
  const selectedJob = rows.find((row) => row.id === compareId);

  function change(fn: (rows: LocalApplication[]) => LocalApplication[], success: string) {
    setError(''); setNotice('');
    try { setRows(writeLocal<LocalApplication>(careerKeys.applications, fn)); setNotice(success); return true; }
    catch (e) { setError(readableError(e)); return false; }
  }

  function edit(id: string, patch: Partial<Pick<LocalApplication, 'status' | 'versionId'>>) {
    change((list) => list.map((row) => row.id === id ?
      { ...row, ...patch, updatedAt: new Date().toISOString() } : row), 'Application updated locally.');
  }
  async function commitImport(candidates: ImportRow[]) {
    let added = 0;
    let duplicates = 0;
    setRows(writeLocal<LocalApplication>(careerKeys.applications, (existing) => {
      const result = mergeConfirmedRows(existing, candidates);
      added = result.added;
      duplicates = result.duplicates;
      return result.data;
    }));
    return { added, duplicates };
  }

  return (
    <Card className="!p-5">
      <section id="local-application-log" tabIndex={-1} aria-label="Local application log" className="space-y-4 scroll-mt-6">
        <h2 className="font-display text-xl font-extrabold">Local application log</h2>
        <p className="text-sm">Manual tracking in this browser. Saving a résumé does not mark a job as applied. This log does not sync with the existing job tracker or contact employers.</p>
        <div className="flex flex-wrap gap-2" aria-label="Local application progress">
          {applicationStatuses.map((status) => <span key={status} className="rounded-lg bg-white/60 p-2 text-sm">{status}: {rows.filter((r) => r.status === status).length}</span>)}
        </div>
        <form className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(event) => {
          event.preventDefault();
          if (!title.trim() || !link.trim()) return;
          if (change((list) => {
            const url = safeJobUrl(link);
            if (list.some((row) => row.url === url)) throw new Error('This exact job link is already in the local log.');
            return [{ id: crypto.randomUUID(), title: title.trim(), url, status: 'Preparing',
              versionId: null, updatedAt: new Date().toISOString() }, ...list];
          }, 'Added locally as Preparing.')) { setTitle(''); setLink(''); }
        }}>
          <Input label="Job title or label" maxLength={140} value={title} onChange={(e) => setTitle(e.target.value)} required />
          <Input label="Job link" type="url" maxLength={2000} value={link} onChange={(e) => setLink(e.target.value)} required />
          <Button type="submit">Add job locally</Button>
        </form>
        <LocalImportPanel onRead={parseLocalSpreadsheet} onCommit={commitImport} />
        <LocalDocumentPanel onExtract={extractDocumentOnThisComputer} onAdd={(job) => commitImport([{...job, row: 1, status: 'Preparing'}])} />
        <ul className="space-y-2">
          {rows.map((row) => (
            <li className="flex flex-wrap items-center gap-3 rounded-xl bg-white/60 p-3" key={row.id}>
              <p className="break-all"><strong>{row.title}</strong><br /><span className="text-xs">{row.url}</span></p>
              <label className="text-sm">Status for {row.title}
                <select className={field} value={row.status} onChange={(e) => edit(row.id, { status: e.target.value as LocalStatus })}>
                  {applicationStatuses.map((status) => <option key={status}>{status}</option>)}
                </select>
              </label>
              <label className="text-sm">Résumé for {row.title}
                <select className={field} value={row.versionId ?? ''} onChange={(e) => edit(row.id, { versionId: e.target.value || null })}>
                  <option value="">No version linked</option>
                  {initial.versions.map((version) => <option key={version.id} value={version.id}>{version.title}</option>)}
                </select>
              </label>
              <Button type="button" size="sm" aria-expanded={compareId === row.id}
                onClick={() => setCompareId(compareId === row.id ? null : row.id)}>
                {compareId === row.id ? 'Close comparison' : 'Compare experience'}
              </Button>
              <Button type="button" size="sm" aria-expanded={draftId === row.id}
                onClick={() => setDraftId(draftId === row.id ? null : row.id)}>
                {draftId === row.id ? 'Close drafts' : 'Prepare application drafts'}
              </Button>
              <Button type="button" size="sm" aria-label={`Remove ${row.title} from local log`} onClick={() => setDeleteId(row.id)}>Remove</Button>
              {deleteId === row.id && <Button type="button" size="sm" variant="danger" onClick={() => {
                if (change((list) => {
                  if (readLocal<LocalDraftKit>(localDraftKitKey).some((kit) => kit.jobId === row.id && !kit.deleted)) {
                    throw new Error('This job has saved application drafts and cannot be removed in this version.');
                  }
                  return list.filter((item) => item.id !== row.id);
                }, 'Removed from local log.')) setDeleteId(null);
              }}>Confirm remove</Button>}
            </li>
          ))}
        </ul>
        {selectedJob && <LocalMatchPanel key={selectedJob.id} jobTitle={selectedJob.title}
          onCompare={(requirements) => compareLocalExperience(requirements, readLocal<LocalExperience>(careerKeys.experiences))} />}
        {draftJob && <LocalDraftKitPanel key={draftJob.id} jobTitle={draftJob.title}
          kits={kits.filter((kit) => kit.jobId === draftJob.id && !kit.deleted)}
          remaining={Math.max(0, trialKitLimit - kits.length)}
          onGenerate={(company) => {
            const evidence = readLocal<LocalExperience>(careerKeys.experiences);
            const next = writeLocal<LocalDraftKit>(localDraftKitKey, (previous) =>
              [createLocalDraftKit({jobId:draftJob.id, jobTitle:draftJob.title, name:profile?.fullName ?? '', company}, evidence, previous), ...previous]);
            setKits(next);
            return next[0];
          }}
          onSave={(id, resume, coverLetter) =>
            setKits(writeLocal<LocalDraftKit>(localDraftKitKey, (previous) =>
              reviseLocalDraftKit(previous, id, draftJob.id, resume, coverLetter)))}
          onDelete={(id) =>
            setKits(writeLocal<LocalDraftKit>(localDraftKitKey, (previous) =>
              forgetLocalDraftKit(previous, id, draftJob.id)))}
        />}
        {notice && <p role="status">{notice}</p>}
        {error && <p role="alert">{error}</p>}
      </section>
    </Card>
  );
}
