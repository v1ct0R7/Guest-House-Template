import { expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import AuthModal from './AuthModal';
import { SiteSettingsProvider } from '../contexts/SiteSettingsContext';

const signIn = vi.hoisted(() => vi.fn(async () => ({ user: { id: '1', name: 'Ana', email: 'ana@example.com' } })));
vi.mock('../api', () => ({ signIn, register: vi.fn(), signInWithGoogle: vi.fn() }));

it('validates the email, reveals the password and signs the guest in', async () => {
  const onAuthenticated = vi.fn(async () => undefined);
  render(<SiteSettingsProvider><AuthModal open onClose={() => undefined} onAuthenticated={onAuthenticated} /></SiteSettingsProvider>);
  const email = screen.getByLabelText('Email address');
  const password = screen.getByLabelText('Password');
  const submit = screen.getByRole('button', { name: 'Sign in' });

  fireEvent.change(email, { target: { value: 'not-an-email' } });
  fireEvent.click(submit);
  expect(screen.getByText('Please enter a valid email address.')).toBeTruthy();
  expect(signIn).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
  expect(password.getAttribute('type')).toBe('text');

  fireEvent.change(email, { target: { value: 'ana@example.com' } });
  fireEvent.change(password, { target: { value: 'a-long-password' } });
  fireEvent.click(submit);
  expect(await screen.findByText('Signed in: Ana')).toBeTruthy();
  expect(signIn).toHaveBeenCalledWith({ email: 'ana@example.com', password: 'a-long-password' });
  expect(onAuthenticated).toHaveBeenCalled();
});
