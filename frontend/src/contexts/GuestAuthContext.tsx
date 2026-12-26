import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ApiRequestError } from '../api/client';
import { currentUser, signOut as signOutRequest, type AuthUser } from '../api/auth';

type GuestAuthValue = {
  user: AuthUser | null;
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const GuestAuthContext = createContext<GuestAuthValue | null>(null);

export function GuestAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      const result = await currentUser();
      setUser(result.user);
      setError('');
    } catch (reason) {
      if (reason instanceof ApiRequestError && reason.status === 401) {
        setUser(null);
        setError('');
      } else {
        const message = reason instanceof Error ? reason.message : 'Account status could not be checked.';
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    await signOutRequest();
    setUser(null);
    setError('');
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const value = useMemo(() => ({ user, loading, error, refresh, signOut }), [user, loading, error, refresh, signOut]);
  return <GuestAuthContext.Provider value={value}>{children}</GuestAuthContext.Provider>;
}

export function useGuestAuth() {
  const value = useContext(GuestAuthContext);
  if (!value) throw new Error('useGuestAuth must be used inside GuestAuthProvider.');
  return value;
}
