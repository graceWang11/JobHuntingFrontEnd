import { describe, expect, it } from 'vitest';
import { DEFAULT_PREFERENCES, DEFAULT_STATE, ONBOARDING_VERSION, parseState } from './userState';

const profile = { fullName: 'Test User', email: 't@example.com', dob: '2000-01-01' };

describe('parseState', () => {
  it.each([null, '', '{not json', 'null'])('falls back to defaults for %j', (raw) => {
    expect(parseState(raw)).toEqual(DEFAULT_STATE);
  });

  it.each([undefined, 1, 99])('asks again when the version is %s, keeping the profile', (v) => {
    const s = parseState(JSON.stringify({
      profile, onboardingComplete: true, isAuthenticated: true, onboardingVersion: v,
      preferences: { jobTypes: ['remote'], keywords: ['Figma'] },
    }));
    expect(s.profile).toEqual(profile);
    expect(s.onboardingComplete).toBe(false);
    expect(s.preferences).toEqual(DEFAULT_PREFERENCES);
  });

  it('restores current answers and fills in missing ones', () => {
    const s = parseState(JSON.stringify({
      profile, onboardingComplete: true, onboardingVersion: ONBOARDING_VERSION,
      preferences: { workAuthorization: 'graduate-485', visaExpiry: '2028-01-01' },
    }));
    expect(s.onboardingComplete).toBe(true);
    expect(s.preferences).toEqual({
      ...DEFAULT_PREFERENCES, workAuthorization: 'graduate-485', visaExpiry: '2028-01-01',
    });
  });
});

it('defaults do not filter out jobs or assume citizenship', () => {
  expect(DEFAULT_PREFERENCES).toMatchObject({
    jobTypes: ['remote', 'hybrid', 'onsite'],
    locations: ['Adelaide', 'Melbourne', 'Sydney', 'Brisbane'],
    keywords: [], desiredRoles: [], minSalary: 0, remoteOnly: false,
    workAuthorization: 'unspecified', experienceLevel: 'entry',
  });
});
