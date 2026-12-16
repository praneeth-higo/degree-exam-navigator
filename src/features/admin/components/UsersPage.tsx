import { DeleteRecordButton } from './controls/DeleteRecordButton';
import { EditAccountDialog } from './controls/EditAccountDialog';
import { deleteAccount } from '../api/account-control.functions';
import { useState } from 'react';
import { useQuery, useSuspenseQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Plus, UploadSimple, UserCheck, UserMinus, PencilSimple } from '@phosphor-icons/react';
import { CappedTable } from '@/components/data/CappedTable';
import type { TableColumn } from '@/components/data/DataTable';
import { SummaryStrip } from '@/components/data/SummaryStrip';
import { StatusBadge } from '@/components/data/StatusBadge';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/features/auth/AuthProvider';
import type { Profile } from '@/features/auth/types';
import { roleLabels } from '@/config/nav';
import { userCountsOptions } from '../api/counts';
import { usersOptions } from '../api/users-options';
import { setUserStatus } from '../api/users.functions';
import { AddUserForm } from './AddUserForm';
import { TeacherImport } from './TeacherImport';
export function UsersPage() {
  const { data: users } = useSuspenseQuery(usersOptions());
  const counts = useQuery(userCountsOptions());
  const { user } = useAuth(); const queryClient = useQueryClient();
  const [search, setSearch] = useState(''); const [role, setRole] = useState('all'); const [open, setOpen] = useState(false); const [importing, setImporting] = useState(false);
  const [editing, setEditing] = useState<Profile | null>(null);
  const removeLogin = useServerFn(deleteAccount);
  const mutation = useMutation({ mutationFn: useServerFn(setUserStatus), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }) });
  const filtered = users.filter(account => (role === 'all' || account.role === role) && `${account.full_name ?? ''} ${account.email}`.toLowerCase().includes(search.toLowerCase()));
  const columns: TableColumn<Profile>[] = [
    { key: 'name', label: 'Name', value: row => row.full_name ?? '—' },
    { key: 'email', label: 'Email', value: row => row.email },
    { key: 'role', label: 'Role', value: row => roleLabels[row.role] },
    { key: 'status', label: 'Status', value: row => row.is_active ? 'Active' : 'Inactive', render: row => <StatusBadge tone={row.is_active ? 'success' : 'pending'}>{row.is_active ? 'Active' : 'Inactive'}</StatusBadge> },
    { key: 'actions', label: 'Actions', sortable: false, value: () => '', render: row => <span className="flex gap-1"><Button variant="ghost" size="icon" aria-label={`Edit ${row.email}`} onClick={() => setEditing(row)}><PencilSimple weight="fill" /></Button><Button variant="ghost" size="icon" title={row.is_active ? 'Deactivate account' : 'Activate account'} aria-label={`${row.is_active ? 'Deactivate' : 'Activate'} ${row.email}`} disabled={mutation.isPending || row.id === user?.id} onClick={() => mutation.mutate({ data: { targetId: row.id, active: !row.is_active } })}>{row.is_active ? <UserMinus weight="fill" /> : <UserCheck weight="fill" />}</Button><DeleteRecordButton entity="student" id={row.id} refreshKey={['admin-users']} label={row.email} disabled={row.id === user?.id} description="Permanently remove this login and its access. Student records and academic history are kept; a linked student will show No login. Remove teacher assignments first. Logins linked to marks history must be deactivated instead. You cannot delete your own login or the last active admin." action={async () => (await removeLogin({ data: { targetId: row.id } })).warning} /></span> },
  ];
  return <><PageHeader title="Users & roles" description="College accounts" />
    <SummaryStrip label="Account totals" failed={counts.isError} items={[{ label: 'Total', value: counts.data?.total }, { label: 'Admin', value: counts.data?.admin },
      { label: 'Teacher', value: counts.data?.teacher }, { label: 'Student', value: counts.data?.student }, { label: 'Inactive', value: counts.data?.inactive }]} />
    <div className="mb-6 flex flex-wrap items-center gap-3"><Input className="w-full max-w-sm" value={search} onChange={event => setSearch(event.target.value)} aria-label="Search accounts" placeholder="Search name or email" />
      <Select value={role} onValueChange={setRole}><SelectTrigger className="w-40" aria-label="Filter by role"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All roles</SelectItem><SelectItem value="student">Student</SelectItem><SelectItem value="teacher">Teacher</SelectItem><SelectItem value="admin">Admin</SelectItem></SelectContent></Select>
      <div className="ml-auto flex flex-wrap gap-2"><Button variant="outline" onClick={() => setImporting(true)}><UploadSimple weight="fill" />Import teachers</Button>
        <Button onClick={() => setOpen(true)}><Plus weight="fill" />Add user</Button></div></div>
    {mutation.error && <p role="alert" className="mb-4 text-sm text-danger">{mutation.error.message}</p>}
    <EditAccountDialog account={editing} onClose={() => setEditing(null)} />
    <CappedTable rows={filtered} columns={columns} rowKey={row => row.id} total={counts.data?.total} /><AddUserForm open={open} onOpenChange={setOpen} /><TeacherImport open={importing} onOpenChange={setImporting} />
  </>;
}
