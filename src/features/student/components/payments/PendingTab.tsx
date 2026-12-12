import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Wallet } from '@phosphor-icons/react';
import { EmptyState } from '@/components/data/EmptyState';
import { RoleLink } from '@/components/layout/RoleLink';
import { Button } from '@/components/ui/button';
import { formatRupees } from '@/lib/money';
import { refreshRegistrations, type MyRegistration, type PaymentResult } from '../../api/registration';
import { summarise, toggleId } from '../../api/registration-rules';
import { ExamOptionRow } from '../register/ExamOptionRow';
import { examMeta } from '../register/RegisterPage';
import { CheckoutDialog } from './CheckoutDialog';

/** Registrations awaiting payment as a checklist; everything is ticked unless the student unticks it. */
export function PendingTab({ pending, onPaid }: { pending: readonly MyRegistration[]; onPaid: (result: PaymentResult) => void }) {
  const queryClient = useQueryClient();
  const [unticked, setUnticked] = useState<ReadonlySet<string>>(new Set());
  const [checkout, setCheckout] = useState<readonly MyRegistration[] | null>(null);
  const ticked = new Set(pending.filter(row => !unticked.has(row.id)).map(row => row.id));
  const chosen = summarise(pending.map(row => ({ id: row.id, fee: row.fee, locked: false })), ticked);
  if (pending.length === 0 && !checkout) return <EmptyState title="Nothing to pay" description="You have no registrations awaiting payment. Register for exams first."
    action={<Button asChild><RoleLink portalRole="student" page="register">Go to Register</RoleLink></Button>} />;
  return <>
    <section className="rounded-lg border bg-surface" aria-label="Registrations awaiting payment">
      <ul>{pending.map(row => <ExamOptionRow key={row.id} id={`pending-${row.id}`} title={`${row.subject_code} · ${row.subject_name}`} meta={examMeta(row)} fee={formatRupees(row.fee)}
        checked={ticked.has(row.id)} onChange={on => setUnticked(current => toggleId(current, row.id, !on))} />)}</ul>
    </section>
    <div className="sticky bottom-0 z-10 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-surface px-4 py-3" role="region" aria-label="Payment summary">
      <p className="text-sm font-medium tabular-nums" aria-live="polite">{chosen.count} {chosen.count === 1 ? 'exam' : 'exams'} selected · Total {formatRupees(chosen.total)}</p>
      <Button disabled={chosen.count === 0} onClick={() => setCheckout(pending.filter(row => ticked.has(row.id)))}><Wallet weight="fill" />Pay now</Button>
    </div>
    <CheckoutDialog open={checkout !== null} lines={checkout ?? []} onClose={() => setCheckout(null)} onFailed={async () => { await refreshRegistrations(queryClient); }}
      onPaid={async result => { await refreshRegistrations(queryClient); setCheckout(null); onPaid(result); }} />
  </>;
}
