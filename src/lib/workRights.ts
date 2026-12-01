import type { UserPreferences, WorkAuthorization } from './types';

export const WORK_RIGHTS: { value: WorkAuthorization; label: string }[] = [
  { value: 'citizen', label: 'Australian / NZ citizen' },
  { value: 'permanent', label: 'Permanent resident' },
  { value: 'graduate-485', label: 'Temporary Graduate (485)' },
  { value: 'student', label: 'Student (500)' },
  { value: 'visa-required', label: 'Other visa / need sponsorship' },
];

export function isTemporary(status: WorkAuthorization): boolean {
  return status === 'graduate-485' || status === 'student' || status === 'visa-required';
}

// Local calendar date: toISOString() would give yesterday in an Australian morning.
export function localToday(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Why the work-rights answers are not usable yet; null when they are. */
export function workRightsError(
  p: Pick<UserPreferences, 'workAuthorization' | 'visaExpiry'>,
  today = localToday(),
): string | null {
  if (p.workAuthorization === 'unspecified') return 'Choose your current work rights.';
  if (p.workAuthorization === 'visa-required' || !isTemporary(p.workAuthorization)) {
    return p.visaExpiry && p.visaExpiry < today ? 'This visa has already expired.' : null;
  }
  if (!p.visaExpiry) return 'Enter the date your visa expires.';
  return p.visaExpiry < today ? 'This visa has already expired.' : null;
}
