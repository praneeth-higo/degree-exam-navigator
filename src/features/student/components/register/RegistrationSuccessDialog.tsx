import { Wallet } from '@phosphor-icons/react';
import { RoleLink } from '@/components/layout/RoleLink';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { formatRupees } from '@/lib/money';
import type { RegistrationResult } from '../../api/registration';

export function RegistrationSuccessDialog({ result, onClose }: { result: RegistrationResult | null; onClose: () => void }) {
  return <Dialog open={result !== null} onOpenChange={open => { if (!open) onClose(); }}><DialogContent className="sm:max-w-md">
    <DialogTitle>Registration successful</DialogTitle>
    <DialogDescription>You are registered for these exams. Pay the fee to complete the registration.</DialogDescription>
    <ul className="rounded-lg border text-sm" aria-label="Registered exams">
      {result?.registrations.map(row => <li key={row.registration_id} className="flex justify-between gap-3 border-b px-3 py-2 last:border-b-0">
        <span className="min-w-0 truncate">{row.subject_code} · {row.subject_name}</span><span className="tabular-nums">{formatRupees(row.fee_amount)}</span></li>)}
    </ul>
    <p className="flex justify-between text-sm font-bold"><span>Total</span><span className="tabular-nums">{formatRupees(result?.total ?? 0)}</span></p>
    <div className="flex justify-end gap-2">
      <Button variant="outline" onClick={onClose}>Close</Button>
      <Button asChild><RoleLink portalRole="student" page="payments"><Wallet weight="fill" />Go to payments</RoleLink></Button>
    </div>
  </DialogContent></Dialog>;
}
