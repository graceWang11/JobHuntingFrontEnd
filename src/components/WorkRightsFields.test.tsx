import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { WorkRightsFields } from './WorkRightsFields';

afterEach(cleanup);
const dateInput = () => screen.queryByLabelText(/Visa expiry date/);

it.each(['unspecified', 'citizen', 'permanent'] as const)('%s is not asked for a date', (s) => {
  render(<WorkRightsFields value={{ workAuthorization: s }} onChange={vi.fn()} />);
  expect(dateInput()).toBeNull();
});

it.each(['graduate-485', 'student', 'visa-required'] as const)('%s is asked for a date', (s) => {
  render(<WorkRightsFields value={{ workAuthorization: s }} onChange={vi.fn()} />);
  expect(dateInput()).not.toBeNull();
});

it('reports the chosen visa', () => {
  const onChange = vi.fn();
  render(<WorkRightsFields value={{ workAuthorization: 'unspecified' }} onChange={onChange} />);
  fireEvent.click(screen.getByRole('button', { name: /485/ }));
  expect(onChange).toHaveBeenCalledWith({ workAuthorization: 'graduate-485', visaExpiry: undefined });
});

it('drops the expiry date when the visa changes but not when re-clicked', () => {
  const onChange = vi.fn();
  const value = { workAuthorization: 'graduate-485', visaExpiry: '2090-01-01' } as const;
  render(<WorkRightsFields value={value} onChange={onChange} />);
  fireEvent.click(screen.getByRole('button', { name: /485/ }));
  expect(onChange).toHaveBeenLastCalledWith(value);
  fireEvent.click(screen.getByRole('button', { name: /Student/ }));
  expect(onChange).toHaveBeenLastCalledWith({ workAuthorization: 'student', visaExpiry: undefined });
});

it('warns about an expired visa', () => {
  render(
    <WorkRightsFields
      value={{ workAuthorization: 'graduate-485', visaExpiry: '2001-01-01' }}
      onChange={vi.fn()}
    />,
  );
  expect(screen.getByText('This visa has already expired.')).toBeTruthy();
});
