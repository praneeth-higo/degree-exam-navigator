import { Ticket } from '@phosphor-icons/react';
import { RoleLink } from '@/components/layout/RoleLink';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { formatRupees } from '@/lib/money';
import type { PaymentResult } from '../../api/registration';

export function PaymentSuccessDialog({ result, onClose, onViewStatus }: { result: PaymentResult | null; onClose: () => void; onViewStatus: () => void }) {
  return <Dialog open={result !== null} onOpenChange={open => { if (!open) onClose(); }}><DialogContent className="sm:max-w-md">
    <DialogTitle>Payment successful</DialogTitle>
    <DialogDescription>Your exam fee is paid. Keep the reference for your records.</DialogDescription>
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-lg border px-3 py-3 text-sm">
      <dt className="text-muted-foreground">Reference</dt><dd className="text-right font-medium tabular-nums">{result?.reference}</dd>
      <dt className="text-muted-foreground">Amount</dt><dd className="text-right font-medium tabular-nums">{formatRupees(result?.amount ?? 0)}</dd>
      <dt className="text-muted-foreground">Exams</dt><dd className="text-right">{result?.exams.map(row => row.subject_code).join(', ')}</dd>
    </dl>
    <div className="flex justify-end gap-2">
      <Button variant="outline" onClick={onViewStatus}>View status</Button>
      <Button asChild><RoleLink portalRole="student" page="hall-ticket"><Ticket weight="fill" />View hall ticket</RoleLink></Button>
    </div>
  </DialogContent></Dialog>;
}
