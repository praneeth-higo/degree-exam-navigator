import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useNavigate } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { changePassword } from '../api/password.functions';
import { getIdentity, identityKey } from '../api/identity';
import { useAuth } from '../AuthProvider';
import { passwordSchema } from '../api/password-schema';
export function PasswordForm({ recovery = false }: { recovery?: boolean }) {
  const [error, setError] = useState('');
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const auth = useAuth();
  const mutation = useMutation({ mutationFn: useServerFn(changePassword) });
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('');
    const fields = new FormData(event.currentTarget);
    const password = String(fields.get('password'));
    if (password !== fields.get('confirm')) { setError('The passwords do not match.'); return; }
    const result = passwordSchema.safeParse({ password, ...(!recovery ? { current_password: String(fields.get('current')) } : {}) });
    if (!result.success) { setError(result.error.issues[0]?.message ?? 'Check your password.'); return; }
    try {
      await mutation.mutateAsync({ data: result.data });
      auth.finishRecovery();
      const identity = await getIdentity();
      queryClient.setQueryData(identityKey, identity);
      if (identity) await navigate({ to: '/$role/dashboard', params: { role: identity.profile.role }, replace: true });
      else await navigate({ to: '/login', replace: true });
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not change your password.'); }
  }
  return <form onSubmit={submit}><h2 className="page-title">{recovery ? 'Reset password' : 'Change password'}</h2>
    <p className="page-description">{recovery ? 'Choose a new password for your account.' : 'Set a new password to continue to your account.'}</p>
    {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
    {!recovery && <label className="form-field" htmlFor="current">Current password<input required id="current" name="current" type="password" autoComplete="current-password" /></label>}
    <label className="form-field" htmlFor="password">New password<input required minLength={8} maxLength={72} id="password" name="password" type="password" autoComplete="new-password" /></label>
    <label className="form-field" htmlFor="confirm">Confirm new password<input required id="confirm" name="confirm" type="password" autoComplete="new-password" /></label>
    <Button className="w-full h-11" disabled={mutation.isPending} type="submit">{mutation.isPending ? 'Saving…' : 'Save password'}</Button>
    <Button className="mt-4 w-full" variant="ghost" type="button" onClick={() => void auth.signOut()}>Log out</Button>
  </form>;
}
