import { describe, expect, it } from 'vitest';
import { isTemporary, localToday, WORK_RIGHTS, workRightsError } from './workRights';

const TODAY = '2027-01-15';

describe('workRightsError', () => {
  it.each([
    ['unspecified', undefined, 'Choose your current work rights.'],
    ['citizen', undefined, null],
    ['permanent', undefined, null],
    ['graduate-485', undefined, 'Enter the date your visa expires.'],
    ['student', undefined, 'Enter the date your visa expires.'],
    ['visa-required', undefined, null],
    ['graduate-485', '2027-01-14', 'This visa has already expired.'],
    ['graduate-485', '2027-01-15', null],
    ['graduate-485', '2028-01-01', null],
    ['visa-required', '2020-01-01', 'This visa has already expired.'],
  ] as const)('%s expiring %s', (workAuthorization, visaExpiry, expected) => {
    expect(workRightsError({ workAuthorization, visaExpiry }, TODAY)).toBe(expected);
  });
});

describe('options', () => {
  it('offers the 485 visa and never "unspecified"', () => {
    const values = WORK_RIGHTS.map((w) => w.value);
    expect(values).toContain('graduate-485');
    expect(values).not.toContain('unspecified');
    expect(new Set(values).size).toBe(values.length);
  });

  it.each([
    ['citizen', false], ['permanent', false], ['unspecified', false],
    ['graduate-485', true], ['student', true], ['visa-required', true],
  ] as const)('%s temporary = %s', (s, expected) => expect(isTemporary(s)).toBe(expected));
});

it('localToday uses the local calendar date, zero padded', () => {
  expect(localToday(new Date(2027, 0, 5, 0, 30))).toBe('2027-01-05');
  expect(localToday(new Date(2027, 11, 31, 23, 59))).toBe('2027-12-31');
});
