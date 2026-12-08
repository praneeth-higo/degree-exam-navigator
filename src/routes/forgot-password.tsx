import { useState, type FormEvent } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';
import { AuthFrame } from '@/features/auth/components/AuthFrame';
import { Button } from '@/components/ui/button';
import { pageHead } from '@/lib/page-head';
export const Route = createFileRoute('/forgot-password')({ head: () => pageHead('Forgot password', 'Request a secure password reset for your college examination account.'), component: ForgotPassword });
function ForgotPassword() {
  const [busy, setBusy] = useState(false); const [sent, setSent] = useState(false); const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    const email = String(new FormData(event.currentTarget).get('email')).trim();
    const { error: failure } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    if (failure) setError('Could not send a reset link. Please try again later.'); else setSent(true);
    setBusy(false);
  }
  return <AuthFrame><h2 className="page-title">Forgot password</h2><p className="page-description">Request a link to reset your password.</p>
    {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
    {sent ? <p role="status" className="mt-5 text-sm">If an account matches this email, you’ll receive a reset link.</p> : <form onSubmit={submit}><label className="form-field" htmlFor="email">Email address<input required id="email" name="email" type="email" autoComplete="email" /></label><Button className="w-full h-11" disabled={busy} type="submit">{busy ? 'Sending…' : 'Send reset link'}</Button></form>}
    <Button className="mt-4 px-0" variant="link" asChild><Link to="/login">Back to sign in</Link></Button>
  </AuthFrame>;
}
