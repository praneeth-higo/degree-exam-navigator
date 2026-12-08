import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { roleLabels } from '@/config/nav';
import { useAuth } from '../AuthProvider';
import { identityKey } from '../api/identity';
const nameSchema = z.string().trim().min(1, 'Enter your full name.').max(120);
export function ProfilePage() {
  const { profile } = useAuth(); const queryClient = useQueryClient(); const [message, setMessage] = useState('');
  const mutation = useMutation({ mutationFn: async (full_name: string) => {
    const { data: verified } = await supabase.auth.getUser();
    if (!verified.user) throw new Error('Please sign in again.');
    const { error } = await supabase.from('profiles').update({ full_name }).eq('id', verified.user.id);
    if (error) throw new Error('Could not save your name.');
  }, onSuccess: () => queryClient.invalidateQueries({ queryKey: identityKey }) });
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage('');
    const name = nameSchema.safeParse(new FormData(event.currentTarget).get('full_name'));
    if (!name.success) { setMessage(name.error.issues[0]?.message ?? 'Check your name.'); return; }
    try { await mutation.mutateAsync(name.data); setMessage('Profile saved.'); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Could not save your name.'); }
  }
  if (!profile) return null;
  return <><PageHeader title="Profile" description={`${roleLabels[profile.role]} account`} />
    <form className="max-w-lg" onSubmit={submit}><label className="form-field" htmlFor="full_name">Full name<input id="full_name" name="full_name" defaultValue={profile.full_name ?? ''} required maxLength={120} autoComplete="name" /></label>
      <label className="form-field" htmlFor="profile_email">Email address<input readOnly id="profile_email" value={profile.email} /></label>
      <p className="my-5 text-sm text-muted-foreground">Role: {roleLabels[profile.role]} · Status: {profile.is_active ? 'Active' : 'Inactive'}</p>
      <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Saving…' : 'Save name'}</Button>
      {message && <p role="status" className="mt-4 text-sm">{message}</p>}
    </form></>;
}
