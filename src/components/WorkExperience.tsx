import { useRef, useState } from 'react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { ExperienceStudio, BulletActions, LiveResumePreview } from './ExperienceStudio';
import { careerKeys, draftExperience, readLocal, readableError, writeLocal,
  type ExperienceInput as Entry, type LocalExperience as Saved } from '../lib/localCareer';

const empty = (): Entry => ({
  role: '', company: '', start_month: null, end_month: null, notes: '', bullets: [],
});
const areaClass = 'w-full rounded-xl border border-black/15 bg-white/70 px-3 py-2 text-ink';

export function WorkExperience() {
  const [initial] = useState(() => {
    try { return { entries: readLocal<Saved>(careerKeys.experiences), error: '' }; }
    catch (error) { return { entries: [], error: readableError(error) }; }
  });
  const [entries, setEntries] = useState(initial.entries);
  const [form, setForm] = useState<Entry>(empty);
  const [id, setId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);
  const [error, setError] = useState(initial.error);
  const [notice, setNotice] = useState('');
  const [formatted, setFormatted] = useState(false);
  const bulletFields = useRef<(HTMLTextAreaElement | null)[]>([]);
  const set = <K extends keyof Entry>(key: K, value: Entry[K]) => {
    setNotice('');
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  function act(action: () => void) {
    setError('');
    setNotice('');
    try { action(); }
    catch (error) { setError(readableError(error)); }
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
    setFormatted(false);
  }

  function generate() {
    setConfirmRegenerate(false);
    act(() => {
      set('bullets', draftExperience(form.notes));
      setFormatted(true);
    });
  }

  function save() {
    act(() => {
      const result = { ...form, id: id ?? crypto.randomUUID(),
        role: form.role.trim(), company: form.company.trim(), notes: form.notes.trim(),
        bullets: form.bullets.map((x) => x.trim()).filter(Boolean) };
      setEntries(writeLocal<Saved>(careerKeys.experiences, (previous) =>
        [result, ...previous.filter((item) => item.id !== result.id)]));
      open(result);
      setNotice('Confirmed and saved in this browser. Reopen it in Settings → Work experience.');
    });
  }

  function moveBullet(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= form.bullets.length) return;
    const next = [...form.bullets];
    [next[target], next[index]] = [next[index], next[target]];
    set('bullets', next);
    bulletFields.current[target]?.focus();
  }

  const savedEntry = entries.find((entry) => entry.id === id);
  const isSaved = !!savedEntry && savedEntry.notes === form.notes && savedEntry.role === form.role &&
    savedEntry.company === form.company && savedEntry.start_month === form.start_month &&
    savedEntry.end_month === form.end_month && JSON.stringify(savedEntry.bullets) === JSON.stringify(form.bullets);

  const invalidDates = !!form.end_month && (!form.start_month || form.start_month > form.end_month);
  const canSave = form.role.trim() && form.company.trim() && form.notes.trim().length >= 5 &&
    form.bullets.some((x) => x.trim()) && !invalidDates;

  return (
    <ExperienceStudio editing={editing} hasNotes={!!form.notes.trim()} hasBullets={form.bullets.some((x) => x.trim())} saved={editing && isSaved}>
      <p className="jr-studio-local">Optional · stays in this browser. Clearing site data removes saved entries.</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" disabled={editing} onClick={() => open()}>Add work experience</Button>
            {entries.map((item) => (
              <Button key={item.id} type="button" size="sm" disabled={editing}
                onClick={() => open(item)}>Edit {item.role} at {item.company}</Button>
            ))}
          </div>
          {editing && (
            <fieldset className="jr-studio-edit space-y-4">
              <legend className="px-2 font-semibold">{id ? 'Edit saved experience' : 'New experience'}</legend>
              <div className="jr-studio-source grid gap-3 sm:grid-cols-2">
                <Input label="Job title" value={form.role} maxLength={140} onChange={(e) => set('role', e.target.value)} />
                <Input label="Company or organisation" value={form.company} maxLength={140} onChange={(e) => set('company', e.target.value)} />
                <Input label="Start month (optional)" type="month" value={form.start_month ?? ''} onChange={(e) => set('start_month', e.target.value || null)} />
                <Input label="End month (blank if current or unknown)" type="month" value={form.end_month ?? ''} onChange={(e) => set('end_month', e.target.value || null)} />
              </div>
              {invalidDates && <p role="alert">Enter a start month on or before the end month.</p>}
              <div className="jr-studio-panels">
                <label className="jr-studio-source block space-y-1 text-sm font-semibold">
                  <span>Your original notes</span>
                  <textarea className={areaClass} rows={6} maxLength={4000} value={form.notes}
                    placeholder="Describe what you did, the tools you used, and any results you can verify."
                    onChange={(e) => { set('notes', e.target.value); setConfirmRegenerate(false); }} />
                </label>
                <div className="jr-studio-review space-y-2">
                  <p className="text-sm font-semibold">Editable résumé bullets</p>
                  {formatted && <p className="text-xs text-ink-soft">Basic English formatting, not an AI rewrite. Edit the wording as needed.</p>}
                  {form.bullets.map((bullet, i) => (
                    <div className="jr-studio-bullet" key={i}>
                      <textarea className={areaClass} rows={2} aria-label={`Résumé bullet ${i + 1}`}
                        ref={(el) => { bulletFields.current[i] = el; }} maxLength={600} value={bullet}
                        onChange={(e) => set('bullets', form.bullets.map((b, j) => j === i ? e.target.value : b))} />

                      <BulletActions index={i} count={form.bullets.length} onMove={(delta) => moveBullet(i, delta)}
                        onRemove={() => set('bullets', form.bullets.filter((_, j) => j !== i))} />
                    </div>
                  ))}
                  {form.bullets.length < 8 && <Button type="button" size="sm" onClick={() => set('bullets', [...form.bullets, ''])}>Add bullet manually</Button>}
                  <LiveResumePreview role={form.role} company={form.company} bullets={form.bullets} />
                </div>
              </div>
              <div className="jr-studio-actions">
                <Button type="button" size="sm" disabled={form.notes.trim().length < 5}
                  onClick={() => form.bullets.some((x) => x.trim()) ? setConfirmRegenerate(true) : generate()}>Generate English bullets</Button>
                <Button type="button" variant="primary" data-primary size="sm" disabled={!canSave} onClick={save}>Confirm &amp; save experience</Button>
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
                  <Button type="button" size="sm" variant="danger" onClick={() => act(() => {
                    setEntries(writeLocal<Saved>(careerKeys.experiences, (previous) => previous.filter((item) => item.id !== id)));
                    setEditing(false);
                    setNotice('Saved experience deleted.');
                  })}>Yes, delete experience</Button>{' '}
                  <Button type="button" size="sm" onClick={() => setConfirmDelete(false)}>Keep experience</Button>
                </p>
              )}
            </fieldset>
          )}
      {notice && <p role="status" className="jr-studio-feedback">{notice}</p>}
      {error && <p role="alert" className="jr-studio-feedback">{error}</p>}
    </ExperienceStudio>
  );
}
