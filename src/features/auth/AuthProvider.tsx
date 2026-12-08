import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useRouter } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';
import { identityOptions } from './api/identity';
import type { Identity } from './types';
interface AuthState {
  user: Identity['user'] | null; profile: Identity['profile'] | null;
  role: Identity['profile']['role'] | null; loading: boolean;
  signOut: () => Promise<void>; error: string | null; recovery: boolean; finishRecovery: () => void;
}
const AuthContext = createContext<AuthState | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [recovery, setRecovery] = useState(false);
  const queryClient = useQueryClient();
  const router = useRouter();
  const navigate = useNavigate();
  const query = useQuery(identityOptions());
  useEffect(() => {
    if (new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery') setRecovery(true);
    const { data: { subscription } } = supabase.auth.onAuthStateChange(event => {
      if (!['SIGNED_IN', 'SIGNED_OUT', 'USER_UPDATED', 'PASSWORD_RECOVERY'].includes(event)) return;
      // Keep auth callbacks synchronous; token refreshes do not refetch private data.
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      if (event === 'SIGNED_OUT') {
        setRecovery(false);
        queryClient.clear();
        // A sign-in form that rejects an account signs it out itself; keep it and its message in place.
        if (window.location.pathname !== '/login') void navigate({ to: '/login', replace: true });
      } else {
        void queryClient.invalidateQueries();
      }
      void router.invalidate();
    });
    return () => subscription.unsubscribe();
  }, [queryClient, router, navigate]);
  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error('Could not log out. Please try again.');
    await navigate({ to: '/login', replace: true });
  }
  const identity = query.data;
  return <AuthContext.Provider value={{ user: identity?.user ?? null, profile: identity?.profile ?? null,
    role: identity?.profile.role ?? null, loading: query.isPending, signOut,
    error: query.error?.message ?? null, recovery, finishRecovery: () => setRecovery(false) }}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
