import { useId, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

import type { JobAdDraft, JobAdReview } from '../lib/jobAdReview';

export type ReviewJobAdProps = {
  onReview: (draft: JobAdDraft) => JobAdReview;
  onTrack: (review: Pick<JobAdReview, 'title' | 'url'>) => 'added' | 'duplicate';
};

const TITLE_MAX = 140;
const URL_MAX = 2000;
const DESCRIPTION_MAX = 18000;
const SKILL_DISPLAY_MAX = 80;
const EVIDENCE_DISPLAY_MAX = 300;
const LIST_DISPLAY_MAX = 50;

function clip(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed;
}

function cleanList(values: unknown, itemMax: number): string[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of values) {
    const text = clip(v, itemMax);
    if (text && !seen.has(text)) {
      seen.add(text);
      out.push(text);
    }
    if (out.length >= LIST_DISPLAY_MAX) break;
  }
  return out;
}

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function ReviewJobAd({ onReview, onTrack }: ReviewJobAdProps) {
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const urlId = `${baseId}-url`;
  const descriptionId = `${baseId}-description`;
  const privacyId = `${baseId}-privacy`;
  const urlHintId = `${baseId}-url-hint`;
  const descriptionCountId = `${baseId}-description-count`;

  const [draft, setDraft] = useState<JobAdDraft>({ title: '', url: '', description: '' });
  const [review, setReview] = useState<JobAdReview | null>(null);
  const [trackResult, setTrackResult] = useState<'added' | 'duplicate' | null>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const resetOutcome = () => {
    setReview(null);
    setTrackResult(null);
    setStatus('');
    setError('');
  };

  const handleChange =
    (field: keyof JobAdDraft, max: number) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value.slice(0, max);
      setDraft((prev) => ({ ...prev, [field]: value }));
      resetOutcome();
    };

  const handleReview = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    resetOutcome();

    const title = draft.title.trim().slice(0, TITLE_MAX);
    const url = draft.url.trim().slice(0, URL_MAX);
    const description = draft.description.trim().slice(0, DESCRIPTION_MAX);

    if (!title) {
      setError('Enter a job title.');
      return;
    }
    if (!url || !isHttpUrl(url)) {
      setError('Enter a job link that starts with http:// or https://.');
      return;
    }
    if (!description) {
      setError('Paste the job description to review it.');
      return;
    }

    try {
      const result = onReview({ title, url, description });
      const safe: JobAdReview = {
        title: clip(result?.title, TITLE_MAX) || title,
        url: clip(result?.url, URL_MAX) || url,
        matchedSkills: cleanList(result?.matchedSkills, SKILL_DISPLAY_MAX),
        evidence: cleanList(result?.evidence, EVIDENCE_DISPLAY_MAX),
        workRightsText: result.workRightsText,
      };
      setReview(safe);
      setStatus(
        `Review complete on this device: ${safe.matchedSkills.length} confirmed skill${
          safe.matchedSkills.length === 1 ? '' : 's'
        } matched.`,
      );
    } catch {
      setError('Review failed. Check the fields and use a public job link without credentials.');
    }
  };

  const handleTrack = () => {
    if (!review || trackResult) return;
    setError('');
    try {
      const result = onTrack({
        title: review.title,
        url: review.url,
      });
      if (result === 'added') {
        setTrackResult('added');
        setStatus('Added to your application log. Only the job title and link were saved.');
      } else if (result === 'duplicate') {
        setTrackResult('duplicate');
        setStatus(
          'This job is already in your application log. Its existing application status was kept.',
        );
      } else {
        setError('The job could not be added to your application log.');
      }
    } catch {
      setError('The job could not be added to your application log. Try again.');
    }
  };

  const handleClear = () => {
    setDraft({ title: '', url: '', description: '' });
    setReview(null);
    setTrackResult(null);
    setError('');
    setStatus('Form cleared.');
  };

  const hasInput = Boolean(draft.title || draft.url || draft.description || review);

  return (
    <section
      aria-labelledby={`${baseId}-heading`}
      className="glass w-full max-w-3xl mx-auto rounded-2xl p-4 sm:p-6 text-ink"
    >
      <h2 id={`${baseId}-heading`} className="text-xl sm:text-2xl font-semibold text-ink">
        Review a job ad
      </h2>

      <p id={privacyId} className="mt-2 text-sm text-ink-soft">
        This review runs only on this device. No job page will be opened, and the pasted
        description is not saved or sent anywhere. Only the job title and link are saved, and only
        if you choose &ldquo;Add to application log&rdquo;.
      </p>

      <form noValidate onSubmit={handleReview} aria-describedby={privacyId} className="mt-4 space-y-4">
        <div className="flex flex-col gap-1">
          <label htmlFor={titleId} className="text-sm font-medium text-ink">
            Job title
          </label>
          <input
            id={titleId}
            name="title"
            type="text"
            required
            autoComplete="off"
            maxLength={TITLE_MAX}
            value={draft.title}
            onChange={handleChange('title', TITLE_MAX)}
            className="input-neu w-full rounded-xl px-3 py-2 text-ink"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor={urlId} className="text-sm font-medium text-ink">
            Job link
          </label>
          <input
            id={urlId}
            name="url"
            type="url"
            inputMode="url"
            required
            autoComplete="off"
            spellCheck={false}
            maxLength={URL_MAX}
            value={draft.url}
            onChange={handleChange('url', URL_MAX)}
            aria-describedby={urlHintId}
            className="input-neu w-full rounded-xl px-3 py-2 text-ink break-all"
          />
          <p id={urlHintId} className="text-xs text-ink-soft">
            Stored as text only. This link is never opened or visited.
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor={descriptionId} className="text-sm font-medium text-ink">
            Job description
          </label>
          <textarea
            id={descriptionId}
            name="description"
            required
            rows={8}
            maxLength={DESCRIPTION_MAX}
            value={draft.description}
            onChange={handleChange('description', DESCRIPTION_MAX)}
            aria-describedby={descriptionCountId}
            className="input-neu w-full rounded-xl px-3 py-2 text-ink resize-y min-h-40"
          />
          <p id={descriptionCountId} className="text-xs text-ink-soft">
            {draft.description.length.toLocaleString()} / {DESCRIPTION_MAX.toLocaleString()}{' '}
            characters. Plain text only.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button type="submit" className="btn-primary w-full sm:w-auto rounded-xl px-4 py-2">
            Review on this device
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={!hasInput}
            className="neu-inset w-full sm:w-auto rounded-xl px-4 py-2 text-ink disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Clear form
          </button>
        </div>
      </form>

      <div className="mt-4 space-y-2">
        <p role="status" aria-live="polite" className="text-sm text-ink">
          {status}
        </p>
        {error ? (
          <p role="alert" className="text-sm font-medium text-red-700">
            {error}
          </p>
        ) : null}
      </div>

      {review ? (
        <section
          aria-labelledby={`${baseId}-results`}
          className="neu-inset mt-4 rounded-xl p-4 space-y-4"
        >
          <h3 id={`${baseId}-results`} className="text-lg font-semibold text-ink">
            Review results
          </h3>
          <p className="text-sm text-ink-soft break-words">
            <span className="font-medium text-ink">{review.title}</span>
            <span className="block break-all">{review.url}</span>
          </p>

          <div>
            <h4 className="text-sm font-semibold text-ink">Matched confirmed skills</h4>
            {review.matchedSkills.length > 0 ? (
              <ul className="mt-2 flex flex-wrap gap-2">
                {review.matchedSkills.map((skill) => (
                  <li
                    key={skill}
                    className="glass rounded-full px-3 py-1 text-sm text-ink break-words"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-ink-soft">
                No exact mentions of your confirmed skills were found. You can add skills in Preferences.
              </p>
            )}
          </div>

          <div>
            <h4 className="text-sm font-semibold text-ink">Work evidence</h4>
            {review.evidence.length > 0 ? (
              <ul className="mt-2 list-disc pl-5 space-y-1">
                {review.evidence.map((snippet) => (
                  <li key={snippet} className="text-sm text-ink-soft break-words">
                    {snippet}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-ink-soft">No confirmed résumé bullet mentions the skills listed above.</p>
            )}
          </div>

          <div>
            <h4 className="text-sm font-semibold text-ink">Work rights wording</h4>
            {review.workRightsText ? (
              <blockquote className="mt-1 break-words text-sm text-ink-soft">{review.workRightsText}</blockquote>
            ) : (
              <p className="mt-1 text-sm text-ink-soft">No explicit wording was found in the pasted text. Work rights remain unverified.</p>
            )}
          </div>
          <p className="text-xs text-ink-soft">
            This lists matching skills and evidence only. It is not a score and does not judge
            eligibility.
          </p>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <button
              type="button"
              onClick={handleTrack}
              disabled={trackResult !== null}
              className="btn-primary w-full sm:w-auto rounded-xl px-4 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Add to application log
            </button>
            {trackResult ? (
              <Link
                to="/tracked#local-application-log"
                className="text-sm font-medium text-ink underline underline-offset-2"
              >
                View application log
              </Link>
            ) : null}
          </div>
        </section>
      ) : (
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="btn-primary mt-4 w-full sm:w-auto rounded-xl px-4 py-2 opacity-50 cursor-not-allowed"
        >
          Add to application log
        </button>
      )}
    </section>
  );
}