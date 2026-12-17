import { useId } from 'react';

export type ResumePath = 'upload' | 'experience' | 'later';

export interface ResumePathPickerProps {
  value: ResumePath | null;
  onChange: (value: ResumePath) => void;
}

interface Choice {
  value: ResumePath;
  label: string;
  hint: string;
}

const CHOICES: readonly Choice[] = [
  {
    value: 'upload',
    label: 'Use a PDF resume',
    hint: 'We read skills from your PDF. You review them before anything is added.',
  },
  {
    value: 'experience',
    label: 'Start with work experience',
    hint: 'Write your own notes and optionally enter skills. You can draft a resume later from confirmed work entries.',
  },
  {
    value: 'later',
    label: 'Skip for now',
    hint: 'Continue with no resume or skills. You can add them later in Preferences.',
  },
];

export function ResumePathPicker({ value, onChange }: ResumePathPickerProps) {
  const groupId = useId();
  const name = `resume-path-${groupId}`;

  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-3 p-0 text-base font-semibold text-ink">
        Do you have a resume?
      </legend>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {CHOICES.map((choice) => {
          const inputId = `${groupId}-${choice.value}`;
          const hintId = `${inputId}-hint`;
          const checked = value === choice.value;

          return (
            <label
              key={choice.value}
              htmlFor={inputId}
              className={[
                'flex cursor-pointer items-start gap-3 rounded-xl p-4',
                'focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-current',
                checked ? 'neu-inset border-2 border-current text-ink' : 'glass border-2 border-transparent text-ink',
              ].join(' ')}
            >
              <input
                id={inputId}
                type="radio"
                name={name}
                value={choice.value}
                checked={checked}
                onChange={() => onChange(choice.value)}
                aria-labelledby={`${inputId}-label`}
                aria-describedby={hintId}
                className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-current"
              />
              <span className="flex min-w-0 flex-col gap-1">
                <span id={`${inputId}-label`} className="text-sm font-semibold text-ink">
                  {choice.label}
                  
                </span>
                <span id={hintId} className="text-sm text-ink-soft">
                  {choice.hint}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export default ResumePathPicker;