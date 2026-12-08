import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { PasswordField } from '@/components/ui/PasswordField';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { addUserSchema, type AddUserInput } from '../api/user-schema';
import { createUser } from '../api/users.functions';
export function AddUserForm({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const queryClient = useQueryClient();
  const form = useForm<AddUserInput>({ resolver: zodResolver(addUserSchema), defaultValues: { role: 'student' } });
  const mutation = useMutation({ mutationFn: useServerFn(createUser), onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin-users'] }); form.reset(); onOpenChange(false);
  } });
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent>
    <DialogTitle>Add user</DialogTitle><DialogDescription>Create a college account with a temporary password.</DialogDescription>
    <form onSubmit={form.handleSubmit(data => mutation.mutate({ data }))}>
      <label className="form-field" htmlFor="new-name">Full name<input id="new-name" autoComplete="name" {...form.register('full_name')} /></label>
      {form.formState.errors.full_name && <p className="text-xs text-danger">{form.formState.errors.full_name.message}</p>}
      <label className="form-field" htmlFor="new-email">Email address<input id="new-email" type="email" autoComplete="email" {...form.register('email')} /></label>
      {form.formState.errors.email && <p className="text-xs text-danger">{form.formState.errors.email.message}</p>}
      <label className="form-field" htmlFor="new-role">Role</label><Select defaultValue="student" onValueChange={role => { if (role === 'admin' || role === 'teacher' || role === 'student') form.setValue('role', role); }}><SelectTrigger id="new-role"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="student">Student</SelectItem><SelectItem value="teacher">Teacher</SelectItem><SelectItem value="admin">Admin</SelectItem></SelectContent></Select>
      <PasswordField label="Temporary password" id="new-password" autoComplete="new-password" {...form.register('password')} />
      {form.formState.errors.password && <p className="text-xs text-danger">{form.formState.errors.password.message}</p>}
      {mutation.error && <p role="alert" className="my-4 text-sm text-danger">{mutation.error.message}</p>}
      <div className="mt-6 flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button><Button disabled={mutation.isPending} type="submit">{mutation.isPending ? 'Adding…' : 'Add user'}</Button></div>
    </form></DialogContent></Dialog>;
}
