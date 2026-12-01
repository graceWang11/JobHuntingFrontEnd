import type { UserPreferences, UserProfile } from './types';

export const STORAGE_KEY = 'driftr.user.v1';

// Bump when the questionnaire gains answers that filtering depends on:
// everyone with an older version is asked again.
export const ONBOARDING_VERSION = 2;

export const SALARY_MAX = 250_000;

export interface PersistedState {
  profile: UserProfile | null;
  preferences: UserPreferences;
  isAuthenticated: boolean;
  onboardingComplete: boolean;
  onboardingVersion: number;
}

// Neutral defaults: an unanswered question must never hide a job.
export const DEFAULT_PREFERENCES: UserPreferences = {
  jobTypes: ['remote', 'hybrid', 'onsite'],
  locations: ['Adelaide', 'Melbourne', 'Sydney', 'Brisbane'],
  visaSponsorship: false,
  workAuthorization: 'unspecified',
  experienceLevel: 'entry',
  desiredRoles: [],
  keywords: [],
  resumeSkills: [],
  minSalary: 0,
  maxSalary: SALARY_MAX,
  willingToRelocate: false,
  remoteOnly: false,
  autoRefreshMinutes: 0,
};

export const DEFAULT_STATE: PersistedState = {
  profile: null,
  preferences: DEFAULT_PREFERENCES,
  isAuthenticated: false,
  onboardingComplete: false,
  onboardingVersion: ONBOARDING_VERSION,
};

export function parseState(raw: string | null): PersistedState {
  if (!raw) return DEFAULT_STATE;
  try {
    const saved = JSON.parse(raw) as Partial<PersistedState>;
    if (saved.onboardingVersion !== ONBOARDING_VERSION) {
      // Old defaults hid every on-site job, so they are not carried over.
      return { ...DEFAULT_STATE, profile: saved.profile ?? null };
    }
    return {
      ...DEFAULT_STATE,
      ...saved,
      preferences: { ...DEFAULT_PREFERENCES, ...(saved.preferences ?? {}) },
    };
  } catch {
    return DEFAULT_STATE;
  }
}
