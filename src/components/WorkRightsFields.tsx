import { Chip } from './ui/Chip';
import { Input } from './ui/Input';
import { isTemporary, localToday, WORK_RIGHTS, workRightsError } from '../lib/workRights';
import type { UserPreferences, WorkAuthorization } from '../lib/types';

type Answers = Pick<UserPreferences, 'workAuthorization' | 'visaExpiry'>;

export function WorkRightsFields({
  value,
  onChange,
}: {
  value: Answers;
  onChange: (next: Answers) => void;
}) {
  const choose = (status: WorkAuthorization) =>
    // An expiry date belongs to one visa; never carry it to another.
    onChange({
      workAuthorization: status,
      visaExpiry: status === value.workAuthorization ? value.visaExpiry : undefined,
    });
  const error = value.visaExpiry ? workRightsError(value) : null;

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {WORK_RIGHTS.map((o) => (
          <Chip
            key={o.value}
            active={value.workAuthorization === o.value}
            onClick={() => choose(o.value)}
            className="!text-sm !px-4 !py-2"
          >
            {o.label}
          </Chip>
        ))}
      </div>
      {isTemporary(value.workAuthorization) && (
        <div className="mt-5 max-w-xs">
          <Input
            label="Visa expiry date"
            type="date"
            min={localToday()}
            value={value.visaExpiry ?? ''}
            onChange={(e) =>
              onChange({ ...value, visaExpiry: e.target.value || undefined })
            }
            error={error ?? undefined}
          />
        </div>
      )}
    </div>
  );
}
