import { useId, useState } from 'react';

type Report = {
  hits: number;
  total: number;
  items: { requirement: string; evidence: string | null }[];
};

type Props = {
  jobTitle: string;
  onCompare: (requirements: string) => Report;
};

export function LocalMatchPanel({ jobTitle, onCompare }: Props) {
  const id = useId();
  const blank = { job: jobTitle, text: '', report: null as Report | null, error: '' };
  const [state, setState] = useState(blank);
  const current = state.job === jobTitle ? state : blank;
  const { text, report, error } = current;

  function compare() {
    try {
      setState({ ...current, report: onCompare(text), error: '' });
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Comparison failed. Try again.';
      setState({ ...current, report: null, error: message });
    }
  }

  return (
    <section
      aria-labelledby={id + '-title'}
      className='w-full min-w-0 rounded-xl border border-white/15 bg-slate-900/90 p-4 text-slate-100 backdrop-blur sm:p-5'
    >
      <h2 id={id + '-title'} className='break-words text-lg font-semibold'>
        Evidence comparison: {jobTitle}
      </h2>
      <p className='mt-1 text-sm text-slate-300'>
        Optional. Applicant count: Unknown - not provided by the source
      </p>

      <label htmlFor={id + '-input'} className='mt-4 block font-medium'>
        Job requirements
        <span className='block text-sm font-normal text-slate-300'>
          Paste short exact lines from the job ad, one per line. Up to 3000 characters.
          Your text stays in your browser.
        </span>
      </label>
      <textarea
        id={id + '-input'}
        rows={6}
        maxLength={3000}
        value={text}
        onChange={(event) =>
          setState({ job: jobTitle, text: event.target.value, report: null, error: '' })
        }
        className='mt-2 w-full resize-y rounded-lg border border-slate-500 bg-slate-950 p-3 text-base text-slate-100 focus:outline focus:outline-2 focus:outline-sky-300'
      />
      <p className='text-right text-xs text-slate-300'>{text.length} / 3000</p>

      <button
        type='button'
        onClick={compare}
        disabled={!text.trim()}
        className='mt-2 w-full rounded-lg bg-slate-100 px-4 py-2 font-semibold text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto'
      >
        Compare with saved experience
      </button>

      <p className='mt-3 text-sm text-slate-300'>
        This checks exact keyword coverage only. It is not a hiring probability and does not
        assess visa, eligibility or employer status.
      </p>

      {error && (
        <p role='alert' className='mt-3 rounded-lg border border-red-300/50 p-3 text-red-200'>
          {error}
        </p>
      )}

      <p role='status' className={report ? 'mt-4 font-semibold' : 'sr-only'}>
        {report ? `${report.hits} of ${report.total} requirements with evidence` : ''}
      </p>

      {report && (
        <ul className='mt-2 space-y-2'>
          {report.items.map((item, index) => (
            <li key={index} className='rounded-lg border border-white/10 bg-white/5 p-3'>
              <p className='break-words font-medium'>{item.requirement}</p>
              {item.evidence ? (
                <blockquote className='mt-1 break-words border-l-2 border-sky-300 pl-3 text-sm text-slate-200'>
                  {item.evidence}
                </blockquote>
              ) : (
                <p className='mt-1 text-sm text-slate-300'>No evidence in your saved bullets</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

