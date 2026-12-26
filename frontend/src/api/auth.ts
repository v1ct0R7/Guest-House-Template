import { json, request } from './client';
import type { Guest } from './types';

export type AuthUser = Guest & { id: string };
export function signIn(payload: Pick<Guest, 'email'> & { password: string }) {
  return request<{ user: AuthUser }>('/auth/login', json(payload));
}
export function register(payload: Guest & { password: string }) {
  return request<{ user: AuthUser }>('/auth/register', json(payload));
}
export const signInWithGoogle = (credential: string) => request<{ user: AuthUser }>('/auth/google', json({ credential }));
export const currentUser = () => request<{ user: AuthUser }>('/auth/me');
export const signOut = () => request<void>('/auth/logout', json({}));
