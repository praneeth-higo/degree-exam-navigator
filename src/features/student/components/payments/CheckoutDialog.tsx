import { useState } from 'react';
import { Info } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { formatRupees } from '@/lib/money';
import { mockPay, type MyRegistration, type PaymentResult } from '../../api/registration';

const processingMs = 1200;
interface Props { open: boolean; lines: readonly MyRegistration[]; onClose: () => void; onPaid: (result: PaymentResult) => void | Promise<void>; onFailed: () => void | Promise<void> }
/** Demo checkout: shows what will be paid, then asks the database to record the payment. Only registration ids are sent. */
export function CheckoutDialog({ open, lines, onClose, onPaid, onFailed }: Props) {
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const total = lines.reduce((sum, row) => sum + row.fee, 0);
  async function pay() {
    if (processing) return;
    setProcessing(true); setError('');
    try {
      await new Promise(resolve => setTimeout(resolve, processingMs));
      await onPaid(await mockPay(lines.map(row => row.id)));
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'The payment could not be completed. Nothing was charged.'); await onFailed(); }
    finally { setProcessing(false); }
  }
  const close = () => { if (!processing) { setError(''); onClose(); } };
  return <Dialog open={open} onOpenChange={next => { if (!next) close(); }}><DialogContent className="sm:max-w-md">
    <DialogTitle>Checkout</DialogTitle>
    <DialogDescription>Check the exams and the total before you pay.</DialogDescription>
    <ul className="rounded-lg border text-sm" aria-label="Exams to pay for">
      {lines.map(row => <li key={row.id} className="flex justify-between gap-3 border-b px-3 py-2 last:border-b-0">
        <span className="min-w-0 truncate">{row.subject_code} · {row.subject_name}</span><span className="tabular-nums">{formatRupees(row.fee)}</span></li>)}
    </ul>
    <p className="flex justify-between text-sm font-bold"><span>Total</span><span className="tabular-nums">{formatRupees(total)}</span></p>
    <p className="status-badge status-info w-fit text-xs"><Info weight="fill" size={12} />Demo payment. No real money is charged.</p>
    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    <div className="flex justify-end gap-2">
      <Button variant="outline" disabled={processing} onClick={close}>Cancel</Button>
      <Button disabled={processing || lines.length === 0} onClick={() => void pay()}>{processing ? 'Processing…' : `Pay ${formatRupees(total)}`}</Button>
    </div>
  </DialogContent></Dialog>;
}
