import { useState } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';
import { ClockCounterClockwise, Wallet } from '@phosphor-icons/react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { myPaymentsOptions, myRegistrationsOptions, type PaymentResult } from '../../api/registration';
import { HistoryTab } from './HistoryTab';
import { PaymentSuccessDialog } from './PaymentSuccessDialog';
import { PendingTab } from './PendingTab';

const tabs = [{ id: 'pending', label: 'Pending', icon: Wallet }, { id: 'history', label: 'History', icon: ClockCounterClockwise }] as const;
const route = getRouteApi('/_authenticated/$role/$page');
export function PaymentsPage() {
  const { data: registrations } = useSuspenseQuery(myRegistrationsOptions());
  const { data: payments } = useSuspenseQuery(myPaymentsOptions());
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const [paid, setPaid] = useState<PaymentResult | null>(null);
  const active = search.tab === 'history' ? 'history' : 'pending';
  const show = (tab: string) => void navigate({ search: { tab }, replace: true });
  return <>
    <PageHeader title="Payments" description="Pay your exam fees and see past payments." />
    <div className="page-tabs" role="tablist" aria-label="Payments">
      {tabs.map(tab => <Button key={tab.id} variant="tab" role="tab" aria-selected={active === tab.id} aria-controls="payments-panel" data-active={active === tab.id} onClick={() => show(tab.id)}><tab.icon weight="fill" />{tab.label}</Button>)}
    </div>
    <div id="payments-panel" role="tabpanel" aria-label={active}>
      {active === 'pending' ? <PendingTab pending={registrations.filter(row => row.status === 'pending_payment')} onPaid={setPaid} /> : <HistoryTab payments={payments} registrations={registrations} />}
    </div>
    <PaymentSuccessDialog result={paid} onClose={() => setPaid(null)} onViewStatus={() => { setPaid(null); show('history'); }} />
  </>;
}
