import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { PasswordField } from '@/components/ui/PasswordField';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '../AuthProvider';
import { getIdentity, identityKey } from '../api/identity';
import { canEnterDoor, doorLabel } from '../api/login-doors';
import type { PortalRole } from '@/lib/portal-types';
export function LoginForm({ notice = '', door }: { notice?: string; door?: PortalRole }) {
  const checking = useRef(false);
  const [error, setError] = useState(notice);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { profile } = useAuth();
  useEffect(() => {
    if (profile?.is_active && !checking.current) void navigate(profile.must_change_password
      ? { to: '/change-password', replace: true }
      : { to: '/$role/dashboard', params: { role: profile.role }, replace: true });
  }, [profile, navigate]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); checking.current = true;
    const fields = new FormData(event.currentTarget);
    try {
      const { error: loginError } = await supabase.auth.signInWithPassword({ email: String(fields.get('email')).trim(), password: String(fields.get('password')) });
      if (loginError) throw new Error(loginError.code === 'invalid_credentials' ? 'Email or password is incorrect.' : 'Unable to sign in. Please try again.');
      const identity = await getIdentity();
      if (!identity) throw new Error('Unable to verify your account. Please try again.');
      if (!identity.profile.is_active) {
        await supabase.auth.signOut();
        throw new Error('Your account is inactive. Contact the examination office.');
      }
      if (!canEnterDoor(identity.profile.role, door)) {
        await supabase.auth.signOut();
        throw new Error(`This is not ${door === 'student' ? 'a' : 'an'} ${doorLabel(door ?? identity.profile.role).toLowerCase()} account. Go back and choose the right sign in.`);
      }
      queryClient.setQueryData(identityKey, identity);
      if (identity.profile.must_change_password) await navigate({ to: '/change-password', replace: true });
      else await navigate({ to: '/$role/dashboard', params: { role: identity.profile.role }, replace: true });
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Unable to sign in. Please try again.'); }
    finally { setBusy(false); checking.current = false; }
  }
  return <form onSubmit={submit}>
    <h2 className="page-title">{door ? `${doorLabel(door)} sign in` : 'Welcome back'}</h2><p className="page-description">Sign in to your college account.</p>
    {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
    <label className="form-field" htmlFor="email">Email address<input required id="email" type="email" name="email" autoComplete="username" placeholder="you@college.edu" /></label>
    <PasswordField label="Password" required id="password" name="password" autoComplete="current-password" placeholder="Enter your password" />
    <div className="flex items-center justify-between gap-3"><Button variant="link" asChild className="h-auto px-0"><Link to="/forgot-password">Forgot password?</Link></Button><Button variant="link" asChild className="h-auto px-0"><Link to="/">Choose another sign in</Link></Button></div>
    <Button disabled={busy} type="submit" className="mt-4 h-11 w-full">{busy ? 'Signing in…' : 'Sign in'}<ArrowRight weight="fill" /></Button>
    {door && door !== 'admin' && <p className="mt-4 text-center text-xs text-muted-foreground">First time here? <Link className="font-medium text-gold-text underline" to="/register" search={door === 'teacher' ? { role: 'teacher' } : {}}>Register with your college email</Link></p>}
    <p className="mt-6 text-center text-[11px] text-muted-foreground">Examination office · Degree college</p>
  </form>;
}
