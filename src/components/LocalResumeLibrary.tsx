import { useState } from 'react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { careerKeys, createResumeText, readLocal, readableError, writeLocal,
  type LocalApplication, type LocalExperience, type ResumeVersion } from '../lib/localCareer';

export function LocalResumeLibrary({ name }: { name: string }) {
  const [initial] = useState(() => {
    try { return { versions: readLocal<ResumeVersion>(careerKeys.resumes), error: '' }; }
    catch (error) { return { versions: [], error: readableError(error) }; }
  });
  const [versions, setVersions] = useState(initial.versions);
  const [selected, setSelected] = useState<ResumeVersion | null>(null);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState(initial.error);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  function act(fn: () => void) {
    setError(''); setMessage('');
    try { fn(); }
    catch (e) { setError(readableError(e)); }
  }

  function open(version: ResumeVersion) {
    setSelected(version); setTitle(version.title); setText(version.text); setDeleteId(null);
  }

  function saveVersion(versionTitle: string, content: string) {
    const version: ResumeVersion = { id: crypto.randomUUID(), title: versionTitle.trim(),
      text: content.trim(), createdAt: new Date().toISOString() };
    setVersions(writeLocal<ResumeVersion>(careerKeys.resumes, (list) => [version, ...list]));
    open(version);
    setMessage('Saved a new local résumé version.');
  }

  function generate() {
    act(() => {
      const experience = readLocal<LocalExperience>(careerKeys.experiences);
      if (!experience.length) throw new Error('Confirm and save at least one work experience first.');
      saveVersion(`Résumé · ${new Date().toLocaleString()}`, createResumeText(name, experience));
    });
  }

  function download(version: ResumeVersion) {
    const url = URL.createObjectURL(new Blob([version.text + '\n'], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = (version.title.replace(/[^\p{L}\p{N} _.-]+/gu, '-').slice(0, 80) || 'resume') + '.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section aria-label="Résumé versions" className="space-y-4">
      <h2 className="font-display text-xl font-extrabold">Résumé versions</h2>
      <p className="text-sm text-ink-soft">Build a plain-text résumé from your confirmed work experience, or write one yourself. Versions stay in this browser; download a copy before clearing site data.</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={generate}>Generate and save résumé</Button>
        <Button type="button" onClick={() => { setSelected(null); setTitle(''); setText(''); setMessage(''); setDeleteId(null); }}>Start blank version</Button>
      </div>
      <div className="space-y-2" aria-label="Saved versions">
        {!versions.length && <p className="text-sm">No résumé versions saved.</p>}
        {versions.map((version) => (
          <div key={version.id} className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" onClick={() => open(version)}>Open {version.title}</Button>
            <time className="text-xs" dateTime={version.createdAt}>{new Date(version.createdAt).toLocaleString()}</time>
            <Button type="button" size="sm" onClick={() => download(version)} aria-label={`Download ${version.title}`}>Download TXT</Button>
            <Button type="button" size="sm" onClick={() => setDeleteId(version.id)} aria-label={`Delete ${version.title}`}>Delete version</Button>
            {deleteId === version.id && <Button type="button" size="sm" variant="danger" onClick={() => act(() => {
              if (readLocal<LocalApplication>(careerKeys.applications).some((entry) => entry.versionId === version.id)) {
                throw new Error('This version is linked to an application. Unlink it in Saved & applied before deleting.');
              }
              setVersions(writeLocal<ResumeVersion>(careerKeys.resumes, (list) => list.filter((row) => row.id !== version.id)));
              if (selected?.id === version.id) { setSelected(null); setTitle(''); setText(''); }
              setDeleteId(null); setMessage('Local version deleted.');
            })}>Confirm delete version</Button>}
          </div>
        ))}
      </div>
      <Input label="Version name" maxLength={140} value={title} onChange={(e) => setTitle(e.target.value)} />
      <label className="block space-y-1 text-sm font-semibold">
        <span>Résumé text</span>
        <textarea rows={12} maxLength={50000} className="block w-full rounded-xl border border-black/15 bg-white/70 p-3"
          value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <Button type="button" variant="primary" disabled={!title.trim() || !text.trim() || (selected?.title === title && selected.text === text)}
        onClick={() => act(() => saveVersion(title, text))}>Save as new résumé version</Button>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
