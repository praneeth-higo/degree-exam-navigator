import { useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { RecordFormDialog } from '@/components/data/RecordFormDialog';
import type { Profile } from '@/features/auth/types';
import { editAccount } from '../../api/account-control.functions';
import { z } from 'zod';
const schema = z.object({ full_name: z.string().trim().min(1, 'Enter a full name.').max(120, 'Name is too long.') });
export function EditAccountDialog({ account, onClose }: { account: Profile | null; onClose: () => void }) {
  const save = useServerFn(editAccount); const queryClient = useQueryClient();
  return <RecordFormDialog open={Boolean(account)} onOpenChange={open => { if (!open) onClose(); }} title="Edit account"
    description="Change the account name. Email and role stay unchanged; activate or deactivate the login from the table. Linked student names are updated too."
    fields={[{ name: 'full_name', label: 'Full name' }]} schema={schema} defaults={{ full_name: account?.full_name ?? '' }}
    onSubmit={async values => { if (!account) return; await save({ data: { targetId: account.id, ...values } }); await queryClient.invalidateQueries(); }} />;
}
