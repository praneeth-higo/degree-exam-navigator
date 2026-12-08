import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { PasswordField } from '@/components/ui/PasswordField';
import { studentLoginsSchema } from '../../api/master-schema';
import { createStudentLogins } from '../../api/student-logins.functions';

export function CreateLoginsDialog({ open, onOpenChange, pending }: { open: boolean; onOpenChange: (open: boolean) => void; pending: number }) {
  const queryClient = useQueryClient();
  const [invalid, setInvalid] = useState('');
  const mutation = useMutation({ mutationFn: useServerFn(createStudentLogins), onSuccess: async () => {
    await Promise.all([queryClient.invalidateQueries({ queryKey: ['students'] }), queryClient.invalidateQueries({ queryKey: ['admin-users'] })]);
  } });
  function close(next: boolean) { if (!next) { mutation.reset(); setInvalid(''); } onOpenChange(next); }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = studentLoginsSchema.safeParse({ password: new FormData(event.currentTarget).get('password') });
    if (!parsed.success) { setInvalid(parsed.error.issues[0]?.message ?? 'Enter a temporary password.'); return; }
    setInvalid(''); mutation.mutate({ data: parsed.data });
  }
  const outcome = mutation.data;
  const failed = outcome?.results.filter(result => !result.ok) ?? [];
  return <Dialog open={open} onOpenChange={close}><DialogContent>
    <DialogTitle>Create student logins</DialogTitle>
    <DialogDescription>Creates a sign-in for every active student who has none, using their email and one temporary password. Each student must set their own password at first sign-in.</DialogDescription>
    {!outcome && <form onSubmit={submit}>
      <p className="text-xs text-muted-foreground">{pending} {pending === 1 ? 'student has' : 'students have'} no login yet. Up to 200 are created per run.</p>
      <PasswordField label="Temporary password" id="logins-password" name="password" autoComplete="new-password" />
      {invalid && <p className="-mt-3 text-xs text-danger">{invalid}</p>}
      {mutation.error && <p role="alert" className="my-4 text-sm text-danger">{mutation.error.message}</p>}
      <div className="mt-6 flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => close(false)}>Cancel</Button>
        <Button type="submit" disabled={mutation.isPending || pending === 0}>{mutation.isPending ? 'Creating…' : 'Create logins'}</Button></div>
    </form>}
    {outcome && <>
      <dl className="summary-grid" aria-label="Login creation summary">
        <div><dt>Created</dt><dd>{outcome.results.length - failed.length}</dd></div>
        <div><dt>Failed</dt><dd>{failed.length}</dd></div>
        <div><dt>Still without login</dt><dd>{outcome.remaining}</dd></div>
      </dl>
      {failed.length > 0 && <ul className="max-h-56 overflow-y-auto rounded-lg border p-3 text-xs leading-6">
        {failed.map(result => <li key={result.roll_no}><span className="font-medium">{result.roll_no}:</span> {result.message}</li>)}
      </ul>}
      {outcome.remaining > failed.length && <p className="text-xs text-muted-foreground">More students are waiting. Run this again to create the next 200.</p>}
      <div className="flex justify-end"><Button onClick={() => close(false)}>Done</Button></div>
    </>}
  </DialogContent></Dialog>;
}
