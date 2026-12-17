import { useEffect, useState } from 'react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { apiFetch, ApiError } from '../lib/apiFetch';

type Entry = {
  role: string;
  company: string;
  start_month: string | null;
  end_month: string | null;
  notes: string;
  bullets: string[];
};
type Saved = Entry & { id: string };
const base = '/api/experience';
const empty = (): Entry => ({
  role: '', company: '', start_month: null, end_month: null, notes: '', bullets: [],
});
const areaClass = 'w-full rounded-xl border border-black/15 bg-white/70 px-3 py-2 text-ink';

function errorText(error: unknown) {
  if (error instanceof ApiError) {
    const body = error.body as { detail?: unknown } | null;
    if (typeof body?.detail === 'string') return body.detail;
    if (error.status === 422) return 'Check the dates and make sure all required fields are filled.';
  }
  return 'Could not reach JobRadar. Please try again.';
}

export function WorkExperience() {
  const [entries, setEntries] = useState<Saved[]>([]);
  const [form, setForm] = useState<Entry>(empty);
  const [id, setId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);
  const [password, setPassword] = useState('');
  const [access, setAccess] = useState<'loading' | 'ready' | 'locked' | 'disabled' | 'error'>('loading');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [mode, setMode] = useState('');
  const set = <K extends keyof Entry>(key: K, value: Entry[K]) => {
    setNotice('');
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  async function read(signal?: AbortSignal) {
    try {
      const stored = await apiFetch<Saved[]>(base, { signal });
      if (signal?.aborted) return;
      setEntries(stored);
      setAccess('ready');
      setError('');
    } catch (e) {
      if (signal?.aborted) return;
      if (e instanceof ApiError && e.status === 401) setAccess('locked');
      else if (e instanceof ApiError && e.status === 503) setAccess('disabled');
      else { setAccess('error'); setError(errorText(e)); }
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => { if (!controller.signal.aborted) void read(controller.signal); });
    return () => controller.abort();
  }, []);

  async function act(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    setNotice('');
    try { await action(); }
    catch (e) {
      if (e instanceof ApiError && e.status === 401 && access === 'ready') {
        setAccess('locked');
        setEntries([]);
      }
      setError(errorText(e));
    } finally { setBusy(false); }
  }

  function open(item?: Saved) {
    setId(item?.id ?? null);
    setForm(item ? {
      role: item.role, company: item.company, start_month: item.start_month,
      end_month: item.end_month, notes: item.notes, bullets: [...item.bullets],
    } : empty());
    setEditing(true);
    setConfirmDelete(false);
    setConfirmRegenerate(false);
    setNotice('');
    setError('');
    setMode('');
  }

  function generate() {
    setConfirmRegenerate(false);
    void act(async () => {
      const draft = await apiFetch<{ bullets: string[]; mode: string }>(base + '/draft', {
        method: 'POST', json: { notes: form.notes },
      });
      set('bullets', draft.bullets);
      setMode(draft.mode);
    });
  }

  function save() {
    void act(async () => {
      const payload = { ...form, bullets: form.bullets.map((x) => x.trim()).filter(Boolean) };
      const result = await apiFetch<Saved>(id ? `${base}/${id}` : base, {
        method: id ? 'PUT' : 'POST', json: payload,
      });
      setEntries((previous) => [result, ...previous.filter((item) => item.id !== result.id)]);
      open(result);
      setNotice('Confirmed and saved. Reopen it any time in Settings → Work experience.');
    });
  }

  const invalidDates = !!form.end_month && (!form.start_month || form.start_month > form.end_month);
  const canSave = form.role.trim() && form.company.trim() && form.notes.trim().length >= 5 &&
    form.bullets.some((x) => x.trim()) && !invalidDates;

  return (
    <section aria-label="Work experience" className="mt-6 space-y-4">
      <div>
        <h2 className="font-display text-xl font-extrabold text-ink">Work experience</h2>
        <p className="text-sm text-ink-soft">Optional. Turn your own notes into English résumé bullets, then review and edit them before saving. Use only facts you can verify.</p>
      </div>
      {access === 'loading' && <p role="status">Checking experience storage…</p>}
      {access === 'disabled' && <p className="text-sm text-ink-soft">Private storage is off. Configure a JobRadar server password to use this feature, or skip it and continue.</p>}
      {access === 'error' && <Button type="button" onClick={() => { setAccess('loading'); void read(); }}>Retry</Button>}
      {access === 'locked' && (
        <div className="space-y-2">
          <Input label="JobRadar server password" type="password" value={password}
            autoComplete="current-password" onChange={(e) => setPassword(e.target.value)} />
          <Button type="button" disabled={busy || !password} onClick={() => void act(async () => {
            await apiFetch('/api/auth/login', { method: 'POST', json: { password } });
            setPassword('');
            await read();
          })}>Unlock work experience</Button>
        </div>
      )}
      {access === 'ready' && (
        <>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" disabled={busy || editing} onClick={() => open()}>Add work experience</Button>
            {entries.map((item) => (
              <Button key={item.id} type="button" size="sm" disabled={busy || editing}
                onClick={() => open(item)}>Edit {item.role} at {item.company}</Button>
            ))}
            <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => void act(async () => {
              await apiFetch('/api/auth/logout', { method: 'POST' });
              setEntries([]); setForm(empty()); setEditing(false); setId(null); setAccess('locked');
            })}>Lock work experience</Button>
          </div>
          {editing && (
            <fieldset disabled={busy} className="space-y-4 rounded-2xl border border-black/10 p-4">
              <legend className="px-2 font-semibold">{id ? 'Edit saved experience' : 'New experience'}</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Job title" value={form.role} maxLength={140} onChange={(e) => set('role', e.target.value)} />
                <Input label="Company or organisation" value={form.company} maxLength={140} onChange={(e) => set('company', e.target.value)} />
                <Input label="Start month (optional)" type="month" value={form.start_month ?? ''} onChange={(e) => set('start_month', e.target.value || null)} />
                <Input label="End month (blank if current or unknown)" type="month" value={form.end_month ?? ''} onChange={(e) => set('end_month', e.target.value || null)} />
              </div>
              {invalidDates && <p role="alert">Enter a start month on or before the end month.</p>}
              <div className="grid gap-4 md:grid-cols-2">
                <label className="block space-y-1 text-sm font-semibold">
                  <span>Your original notes</span>
                  <textarea className={areaClass} rows={6} maxLength={4000} value={form.notes}
                    placeholder="Describe what you did, the tools you used, and any results you can verify."
                    onChange={(e) => { set('notes', e.target.value); setConfirmRegenerate(false); }} />
                </label>
                <div className="space-y-2">
                  <p className="text-sm font-semibold">Editable résumé bullets</p>
                  {mode === 'basic' && <p className="text-xs text-ink-soft">Basic English formatting, not an AI rewrite. Edit the wording as needed.</p>}
                  {form.bullets.map((bullet, i) => (
                    <div className="flex items-start gap-2" key={i}>
                      <textarea className={areaClass} rows={2} aria-label={`Résumé bullet ${i + 1}`}
                        maxLength={600} value={bullet}
                        onChange={(e) => set('bullets', form.bullets.map((b, j) => j === i ? e.target.value : b))} />
                      <Button type="button" size="sm" aria-label={`Remove résumé bullet ${i + 1}`}
                        onClick={() => set('bullets', form.bullets.filter((_, j) => j !== i))}>Remove</Button>
                    </div>
                  ))}
                  {form.bullets.length < 8 && <Button type="button" size="sm" onClick={() => set('bullets', [...form.bullets, ''])}>Add bullet manually</Button>}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" disabled={form.notes.trim().length < 5 || busy}
                  onClick={() => form.bullets.some((x) => x.trim()) ? setConfirmRegenerate(true) : generate()}>Generate English bullets</Button>
                <Button type="button" variant="primary" size="sm" disabled={!canSave || busy} onClick={save}>Confirm &amp; save experience</Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => { setEditing(false); setNotice(''); setError(''); }}>Close editor</Button>
                {id && <Button type="button" size="sm" variant="ghost" onClick={() => setConfirmDelete(true)}>Delete saved experience</Button>}
              </div>
              {confirmRegenerate && (
                <p className="text-sm">Replace the current draft bullets? This won’t change the saved version until you save again.{' '}
                  <Button type="button" size="sm" onClick={generate}>Replace draft</Button>{' '}
                  <Button type="button" size="sm" onClick={() => setConfirmRegenerate(false)}>Keep draft</Button>
                </p>
              )}
              {confirmDelete && id && (
                <p className="text-sm">Delete this experience and its saved notes?{' '}
                  <Button type="button" size="sm" variant="danger" onClick={() => void act(async () => {
                    await apiFetch(`${base}/${id}`, { method: 'DELETE' });
                    setEntries((previous) => previous.filter((item) => item.id !== id));
                    setEditing(false);
                    setNotice('Saved experience deleted.');
                  })}>Yes, delete experience</Button>{' '}
                  <Button type="button" size="sm" onClick={() => setConfirmDelete(false)}>Keep experience</Button>
                </p>
              )}
            </fieldset>
          )}
        </>
      )}
      {busy && <p role="status">Working…</p>}
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert" className="text-sm">{error}</p>}
    </section>
  );
}
