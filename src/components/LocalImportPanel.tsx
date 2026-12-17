import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';

import type { ImportPreview, ImportRow as Row } from '../lib/localApplicationImport';
type Props = {
  onRead: (file: File) => Promise<ImportPreview>;
  onCommit: (rows: Row[]) => Promise<{ added: number; duplicates: number }>;
};
type Preview = { name: string; rows: Row[]; issues: string[] };

const reason = (e: unknown) => (e instanceof Error ? e.message : 'Unknown error.');

export function LocalImportPanel({ onRead, onCommit }: Props) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [skipped, setSkipped] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState<'' | 'read' | 'commit'>('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const lock = useRef(false);
  const selected = preview ? preview.rows.filter((_, i) => !skipped.has(i)) : [];

  async function read(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file || lock.current) return;
    lock.current = true;
    setBusy('read');
    setPreview(null);
    setSkipped(new Set());
    setError('');
    setMessage('Reading ' + file.name + '...');
    try {
      const result = await onRead(file);
      setPreview({ name: file.name, rows: result.rows, issues: result.issues });
      setSkipped(new Set());
      setMessage('Read ' + file.name + '. Rows found: ' + result.rows.length + '. Warnings: ' + result.issues.length + '. Nothing imported yet.');
    } catch (e) {
      setMessage('');
      setError('Could not read ' + file.name + '. ' + reason(e));
    } finally {
      lock.current = false;
      setBusy('');
    }
  }

  async function commit() {
    if (lock.current || selected.length === 0) return;
    lock.current = true;
    setBusy('commit');
    setError('');
    setMessage('Importing selected rows...');
    try {
      const result = await onCommit(selected);
      setPreview(null);
      setSkipped(new Set());
      setMessage('Import complete. Added: ' + result.added + '. Duplicates: ' + result.duplicates + '.');
    } catch (e) {
      setMessage('');
      setError('Import failed. Your preview is still here. ' + reason(e));
    } finally {
      lock.current = false;
      setBusy('');
    }
  }

  function toggle(index: number) {
    const next = new Set(skipped);
    if (!next.delete(index)) next.add(index);
    setSkipped(next);
  }

  return (
    <section aria-labelledby='local-import-title' aria-busy={busy !== ''} className='w-full min-w-0 space-y-3 rounded-2xl border border-white/20 bg-slate-900/95 p-4 text-sm text-slate-100 backdrop-blur-xl'>
      <h2 id='local-import-title' className='text-lg font-semibold'>Import from spreadsheet</h2>
      <p id='local-import-help'>Columns: Job title, URL, and optional Status. Review imported statuses before you save; they are not verified with employers. For XLSX, only the first sheet is read, and links must be plain text. Preview holds up to 100 rows. No worksheet data is uploaded.</p>
      <label className='block space-y-1'>
        <span className='font-medium'>Import application spreadsheet</span>
        <input type='file' accept='.csv,.xlsx' onChange={read} disabled={busy !== ''} aria-describedby='local-import-help' className='block w-full min-w-0 text-sm disabled:opacity-50' />
      </label>
      <p role='status' className='break-words'>{message}</p>
      {error && <p role='alert' className='break-words rounded-lg border border-red-300/50 bg-red-500/20 p-2'>{error}</p>}
      {preview && (
        <div className='min-w-0 space-y-3'>
          <p className='break-all font-medium'>Preview of {preview.name}: {selected.length} of {preview.rows.length} rows selected</p>
          {preview.issues.length > 0 && (
            <div className='rounded-lg border border-amber-300/50 bg-amber-500/10 p-2'>
              <h3 className='font-medium'>Warnings ({preview.issues.length})</h3>
              <ul tabIndex={0} aria-label='Import warnings' className='max-h-32 list-disc overflow-y-auto break-words pl-5'>
                {preview.issues.map((issue, i) => <li key={i}>{issue}</li>)}
              </ul>
            </div>
          )}
          {preview.rows.length === 0 ? <p>No rows to import.</p> : (
            <ol className='max-h-80 divide-y divide-white/10 overflow-y-auto rounded-lg border border-white/20'>
              {preview.rows.map((row, i) => (
                <li key={i} className='flex min-w-0 items-start gap-3 p-2'>
                  <input type='checkbox' aria-label={'Import row ' + row.row} checked={!skipped.has(i)} onChange={() => toggle(i)} disabled={busy !== ''} className='mt-1 h-4 w-4 shrink-0' />
                  <div className='min-w-0 flex-1 break-all'>
                    <p className='font-medium'>Row {row.row}: {row.title}</p>
                    <p className='text-slate-300'>{row.url}</p>
                    <p>{row.status ? 'Status: ' + row.status : 'No status'}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
          <button type='button' onClick={commit} disabled={busy !== '' || selected.length === 0} className='w-full rounded-lg border border-white/30 bg-white/20 px-4 py-2 font-medium focus-visible:outline focus-visible:outline-2 disabled:opacity-50 sm:w-auto'>
            {busy === 'commit' ? 'Importing...' : 'Import selected (' + selected.length + ')'}
          </button>
        </div>
      )}
    </section>
  );
}

