import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { deleteRecord } from '../../api/admin-control';
import type { RecordEntity } from '../../api/admin-control-schema';

/** Every delete stays in its confirmation dialog on refusal; no silent success or cascade deletion. */
export function DeleteRecordButton({ entity, id, label, description, disabled = false, text = false, action, refreshKey }: {
  entity: RecordEntity; id: string; label: string; description?: string; disabled?: boolean; text?: boolean; action?: () => Promise<string>; refreshKey?: readonly string[];
}) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const mutation = useMutation({ mutationFn: action ?? (() => deleteRecord(entity, id)), onSuccess: async warning => {
    const keys: Record<RecordEntity, string> = { programme: 'programs', subject: 'subjects', student: 'students', cycle: 'exam-cycles', assessment: 'assessments', exam: 'exams', script: 'answer-scripts', paper: 'question-papers' };
    await queryClient.invalidateQueries({ refetchType: 'none' });
    await queryClient.refetchQueries({ queryKey: refreshKey ?? [keys[entity]], type: 'active' });
    setOpen(false);
    if (warning) toast.warning(warning); else toast.success(`${label} deleted.`);
  } });
  return <>
    <Button variant="ghost" size={text ? 'sm' : 'icon'} disabled={disabled} aria-label={`Delete ${label}`} title={`Delete ${label}`} onClick={() => { mutation.reset(); setOpen(true); }}>
      <Trash weight="fill" />{text && 'Delete'}
    </Button>
    <AlertDialog open={open} onOpenChange={next => { if (!mutation.isPending) setOpen(next); }}><AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>Delete {label}?</AlertDialogTitle>
        <AlertDialogDescription>{description ?? 'This permanently removes this record. Deletion is blocked while linked records remain. This cannot be undone.'}</AlertDialogDescription></AlertDialogHeader>
      {mutation.error && <p role="alert" className="text-sm text-danger">{mutation.error.message}</p>}
      <AlertDialogFooter><AlertDialogCancel disabled={mutation.isPending}>Cancel</AlertDialogCancel>
        <AlertDialogAction disabled={mutation.isPending} onClick={event => { event.preventDefault(); mutation.mutate(); }}>{mutation.isPending ? 'Deleting…' : 'Delete'}</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent></AlertDialog>
  </>;
}
