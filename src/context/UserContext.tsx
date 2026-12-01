import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  DEFAULT_STATE,
  ONBOARDING_VERSION,
  parseState,
  STORAGE_KEY,
  type PersistedState,
} from '../lib/userState';
import type { UserPreferences, UserProfile } from '../lib/types';

interface UserContextValue extends PersistedState {
  setProfile: (p: UserProfile) => void;
  setPreferences: (next: Partial<UserPreferences>) => void;
  setAuthenticated: (v: boolean) => void;
  completeOnboarding: () => void;
  signOut: () => void;
  resetAll: () => void;
}

const UserContext = createContext<UserContextValue | null>(null);

function loadState(): PersistedState {
  try {
    return parseState(localStorage.getItem(STORAGE_KEY));
  } catch {
    return DEFAULT_STATE; // storage blocked
  }
}

export function UserProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => loadState());

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const value: UserContextValue = useMemo(
    () => ({
      ...state,
      setProfile: (p) => setState((s) => ({ ...s, profile: p })),
      setPreferences: (next) =>
        setState((s) => ({ ...s, preferences: { ...s.preferences, ...next } })),
      setAuthenticated: (v) => setState((s) => ({ ...s, isAuthenticated: v })),
      completeOnboarding: () => setState((s) => ({ ...s, onboardingComplete: true, onboardingVersion: ONBOARDING_VERSION })),
      signOut: () => setState((s) => ({ ...s, isAuthenticated: false })),
      resetAll: () => setState(DEFAULT_STATE),
    }),
    [state]
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error('useUser must be used within UserProvider');
  return ctx;
}
