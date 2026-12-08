import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { PasswordField } from './PasswordField';

afterEach(cleanup);
it('shows and hides the typed password without submitting the form or changing its value', () => {
  const submit = vi.fn();
  render(<form onSubmit={submit}><PasswordField id="password" label="Password" name="password" /></form>);
  const input = screen.getByLabelText('Password');
  fireEvent.change(input, { target: { value: 'VisibilityTest123' } });
  expect(input).toHaveAttribute('type', 'password');
  fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
  expect(input).toHaveAttribute('type', 'text');
  expect(input).toHaveValue('VisibilityTest123');
  fireEvent.click(screen.getByRole('button', { name: 'Hide password' }));
  expect(input).toHaveAttribute('type', 'password');
  expect(input).toHaveValue('VisibilityTest123');
  expect(submit).not.toHaveBeenCalled();
});