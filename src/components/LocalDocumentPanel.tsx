import { useId, useRef, useState } from 'react';

type Result = { pages: { page: number; method: string; text: string; links: string[] }[]; warnings: string[] };
type Props = {
  onExtract: (file: File) => Promise<Result>;
  onAdd: (input: { title: string; url: string }) => Promise<{ added: number; duplicates: number }>;
};

const box = { boxSizing: 'border-box', width: '100%', maxWidth: '100%', minWidth: 0 } as const;
const panel = { ...box, padding: 16, color: '#e8f0ff', background: 'rgba(12,28,60,0.88)', border: '1px solid rgba(147,180,255,0.3)', borderRadius: 16, backdropFilter: 'blur(14px)', overflowWrap: 'anywhere' } as const;
const field = { ...box, display: 'block', minHeight: 44, margin: '6px 0 12px', padding: 10, fontSize: 16, color: '#e8f0ff', background: '#0b1731', border: '1px solid #5473ad', borderRadius: 8 } as const;
const button = { minHeight: 44, maxWidth: '100%', padding: '8px 14px', fontSize: 16, color: '#fff', background: '#1d4f9f', border: '1px solid #8eb4ff', borderRadius: 8, overflowWrap: 'anywhere', textAlign: 'left' } as const;
const group = { border: 0, margin: 0, padding: 0, minWidth: 0 } as const;

function isWebUrl(value: string) {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

export function LocalDocumentPanel({ onExtract, onAdd }: Props) {
  const id = useId();
  const ticket = useRef({ version: 0, locked: false }).current;
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState<'' | 'read' | 'add'>('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const links = Array.from(new Set((result?.pages ?? []).flatMap(p => p.links.map(l => l.trim())).filter(Boolean)));

  function choose(next: File | null) {
    ticket.version += 1;
    setFile(null); setResult(null); setTitle(''); setUrl(''); setError(''); setStatus('');
    if (!next) return;
    const typeOk = !next.type || ['application/pdf', 'image/png', 'image/jpeg'].includes(next.type);
    if (!typeOk || !/\.(pdf|png|jpe?g)$/i.test(next.name)) return setError('Choose a PDF, PNG, or JPG file.');
    if (next.size > 8 * 1024 * 1024) return setError('The file is larger than 8 MB. Choose a smaller one.');
    setFile(next);
  }

  async function read() {
    if (!file || ticket.locked) return;
    const mine = ++ticket.version;
    ticket.locked = true;
    setBusy('read'); setResult(null); setError(''); setStatus('Reading the document...');
    try {
      const next = await onExtract(file);
      if (mine !== ticket.version) return;
      setResult(next);
      setStatus('Reading finished. Review the text and links below.');
    } catch (cause) {
      if (mine !== ticket.version) return;
      setStatus('');
      setError(cause instanceof Error ? cause.message : 'Could not read the file locally.');
    } finally {
      ticket.locked = false;
      setBusy('');
    }
  }

  async function add(event: { preventDefault(): void }) {
    event.preventDefault();
    if (ticket.locked) return;
    const input = { title: title.trim(), url: url.trim() };
    setError(''); setStatus('');
    if (!input.title || !isWebUrl(input.url)) return setError('Enter a job title and a full link starting with http:// or https://.');
    ticket.locked = true;
    setBusy('add');
    try {
      const outcome = await onAdd(input);
      if (outcome.added > 0) setStatus('Added as Preparing.');
      else if (outcome.duplicates > 0) setStatus('This link is already tracked. Nothing new was added.');
      else setStatus('Nothing was added.');
      if (outcome.added > 0 || outcome.duplicates > 0) { setTitle(''); setUrl(''); }
    } catch {
      setError('Could not add the link. Your entries are still here, so you can try again.');
    } finally {
      ticket.locked = false;
      setBusy('');
    }
  }

  return (
    <section style={panel} aria-labelledby={id + '-heading'} aria-busy={busy !== ''}>
      <h2 id={id + '-heading'}>Read a local document</h2>
      <p id={id + '-help'}>Nothing is read until you ask. Reading screenshots or scanned pages uses optional local OCR, which needs the local helper. Your file is never sent to recruitment sites.</p>
      <label htmlFor={id + '-file'}>Document or screenshot</label>
      <input id={id + '-file'} style={field} type='file' accept='.pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg' aria-describedby={id + '-help ' + id + '-limit'} disabled={busy !== ''} onChange={e => choose(e.target.files?.[0] ?? null)} />
      <p id={id + '-limit'}>PDF, PNG, or JPG, up to 8 MB.</p>
      <button type='button' style={button} disabled={!file || busy !== ''} onClick={read}>{busy === 'read' ? 'Reading...' : 'Read on this computer'}</button>
      <p role='status'>{status}</p>
      {error && <p role='alert' style={{ color: '#ffc2c2' }}>{error}</p>}
      {result && (
        <div>
          {result.warnings.length > 0 && (
            <ul aria-label='Warnings' style={{ color: '#ffe1a3' }}>{result.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
          )}
          {result.pages.length === 0 && <p>No pages were returned.</p>}
          {result.pages.map((p, i) => (
            <details key={i} style={{ marginBottom: 8 }}>
              <summary style={{ minHeight: 44, cursor: 'pointer' }}>Page {p.page} - method: {p.method}</summary>
              <pre style={{ ...box, whiteSpace: 'pre-wrap', maxHeight: 280, overflow: 'auto' }} tabIndex={0}>{p.text || 'No text found.'}</pre>
            </details>
          ))}
          <h3>Detected links (unverified)</h3>
          <p>These may be wrong or unsafe. Selecting one only copies it into the field below for you to check and edit.</p>
          {links.length === 0 && <p>No links detected. You can type one below.</p>}
          {links.map(link => (
            <button key={link} type='button' style={{ ...button, ...box, display: 'block', marginBottom: 8 }} disabled={busy !== ''} onClick={() => { setUrl(link); setError(''); setStatus('Link copied to the field. Review it before adding.'); }}>{link}</button>
          ))}
          <form onSubmit={add} noValidate>
            <fieldset style={group} disabled={busy !== ''}>
              <label htmlFor={id + '-title'}>Job title for document link</label>
              <input id={id + '-title'} style={field} maxLength={140} value={title} onChange={e => setTitle(e.target.value)} />
              <label htmlFor={id + '-url'}>Link to review</label>
              <input id={id + '-url'} style={field} type='url' maxLength={2000} value={url} onChange={e => setUrl(e.target.value)} />
              <button type='submit' style={button} disabled={!title.trim() || !url.trim()}>{busy === 'add' ? 'Adding...' : 'Add reviewed link'}</button>
            </fieldset>
          </form>
        </div>
      )}
    </section>
  );
}

export default LocalDocumentPanel;

