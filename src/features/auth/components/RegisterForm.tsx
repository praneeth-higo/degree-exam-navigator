import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowRight } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { PasswordField } from '@/components/ui/PasswordField';
import { supabase } from '@/integrations/supabase/client';
import { collegeEmailExample } from '@/config/registration';
import { getIdentity, identityKey } from '../api/identity';
import { doorLabel } from '../api/login-doors';
import { registerAccount } from '../api/register.functions';
import { registerSchema } from '../api/register-schema';
export function RegisterForm({ door }: { door: 'student' | 'teacher' }) {
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const mutation = useMutation({ mutationFn: useServerFn(registerAccount) });
  const label = doorLabel(door);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('');
    const fields = new FormData(event.currentTarget);
    const password = String(fields.get('password'));
    if (password !== fields.get('confirm')) { setError('The passwords do not match.'); return; }
    const parsed = registerSchema.safeParse({ full_name: fields.get('full_name'), email: fields.get('email'), password, role: door });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Check your details.'); return; }
    try {
      const result = await mutation.mutateAsync({ data: parsed.data });
      if (!result.ok) { setError(result.message); return; }
      if (result.needsApproval) { setPending(true); return; }
      const { error: loginError } = await supabase.auth.signInWithPassword({ email: parsed.data.email, password });
      const identity = loginError ? null : await getIdentity();
      if (!identity) { await navigate({ to: '/login', search: { role: door }, replace: true }); return; }
      queryClient.setQueryData(identityKey, identity);
      await navigate({ to: '/$role/dashboard', params: { role: identity.profile.role }, replace: true });
    } catch { setError('Could not register this account. Please try again.'); }
  }
  if (pending) return <div>
    <h2 className="page-title">Registration received</h2>
    <p role="status" className="page-description">Your employee account is waiting for the examination office to activate it. You can sign in once it is active.</p>
    <Button asChild className="mt-6 h-11 w-full"><Link to="/login" search={{ role: door }}>Back to employee sign in</Link></Button>
  </div>;
  return <form onSubmit={submit} noValidate>
    <h2 className="page-title">{label} registration</h2><p className="page-description">Register with your college email and choose a password.</p>
    {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
    <label className="form-field" htmlFor="full_name">Full name<input required id="full_name" name="full_name" autoComplete="name" maxLength={120} /></label>
    <label className="form-field" htmlFor="email">College email<input required id="email" type="email" name="email" autoComplete="username" placeholder={collegeEmailExample} /></label>
    <PasswordField label="Password" required minLength={8} maxLength={72} id="password" name="password" autoComplete="new-password" placeholder="At least 8 characters" />
    <PasswordField label="Confirm password" required id="confirm" name="confirm" autoComplete="new-password" />
    <Button disabled={mutation.isPending} type="submit" className="mt-2 h-11 w-full">{mutation.isPending ? 'Registering…' : 'Register'}<ArrowRight weight="fill" /></Button>
    <p className="mt-4 text-center text-xs text-muted-foreground">Already registered? <Link className="font-medium text-gold-text underline" to="/login" search={{ role: door }}>Sign in</Link></p>
  </form>;
}
