import { useState, type ReactNode } from 'react';
import './experienceStudio.css';

type Tilt = 'neutral' | 'left' | 'right';
const tilts: [Tilt, string][] = [['left', 'Left'], ['neutral', 'Neutral'], ['right', 'Right']];

export function ExperienceStudio({ editing, hasNotes, hasBullets, saved, children }: { editing: boolean; hasNotes: boolean; hasBullets: boolean; saved: boolean; children: ReactNode }) {
  const [tilt, setTilt] = useState<Tilt>('neutral');
  const current = saved ? 2 : hasBullets ? 1 : 0;
  const stages = [
    { name: 'Your notes', detail: hasNotes ? 'Added' : 'Not added yet', done: hasNotes },
    { name: 'Review wording', detail: !hasBullets ? 'Waiting for notes' : editing ? 'Open for editing' : 'Ready to review', done: saved },
    { name: 'Saved locally', detail: saved ? 'Saved' : 'Not saved yet', done: saved },
  ];

  return (
    <section className='jr-studio' aria-label='Work experience'>
      <header className='jr-studio-header'>
        <div className='jr-studio-intro'>
          <h2>Work experience</h2>
          <p>Start with what you did, in your own words. Small, specific details count.</p>
        </div>
        <div className='jr-studio-ornament'>
          <div className='jr-studio-zone' aria-hidden='true'>
            <div className='jr-studio-orb' data-tilt={tilt} />
          </div>
          <div className='jr-studio-tilts' role='group' aria-label='Tilt decorative orb'>
            {tilts.map(([value, label]) => (
              <button key={value} type='button' aria-pressed={tilt === value} onClick={() => setTilt(value)}>{label}</button>
            ))}
          </div>
        </div>
      </header>
      <ol className='jr-studio-progress' aria-label='Experience status'>
        {stages.map((stage, i) => (
          <li key={stage.name} data-done={stage.done} aria-current={current === i ? 'step' : undefined}>
            <strong>{stage.name}</strong>
            <span>{stage.detail}</span>
          </li>
        ))}
      </ol>
      {children}
    </section>
  );
}

export function BulletActions({ index, count, onMove, onRemove }: { index: number; count: number; onMove: (delta: -1 | 1) => void; onRemove: () => void }) {
  const name = `résumé bullet ${index + 1}`;
  return (
    <div className='jr-studio-bullet-actions'>
      <button type='button' aria-label={`Move ${name} up`} disabled={index <= 0} onClick={() => onMove(-1)}>Up</button>
      <button type='button' aria-label={`Move ${name} down`} disabled={index >= count - 1} onClick={() => onMove(1)}>Down</button>
      <button type='button' aria-label={`Remove ${name}`} onClick={onRemove}>Remove</button>
    </div>
  );
}

export function LiveResumePreview({ role, company, bullets }: { role: string; company: string; bullets: string[] }) {
  const filled = bullets.filter((bullet) => bullet.trim());
  const empty = !role.trim() && !company.trim() && filled.length === 0;
  return (
    <div className='jr-studio-preview'>
      <h3>Live résumé preview</h3>
      {empty ? (
        <p className='jr-studio-empty'>Nothing to preview yet. Add a role, company, or bullet.</p>
      ) : (
        <>
          <h4>{role.trim() || 'Role not added'}</h4>
          <p>{company.trim() || 'Company not added'}</p>
          {filled.length ? <ul>{filled.map((bullet, i) => <li key={i}>{bullet}</li>)}</ul> : <p className='jr-studio-empty'>No bullets yet.</p>}
        </>
      )}
    </div>
  );
}

