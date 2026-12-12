import { DataTable, type TableColumn } from '@/components/data/DataTable';
import { EmptyState } from '@/components/data/EmptyState';
import { StatusBadge } from '@/components/data/StatusBadge';
import { formatIst } from '@/lib/format';
import { formatRupees } from '@/lib/money';
import type { MyPayment, MyRegistration } from '../../api/registration';

export function HistoryTab({ payments, registrations }: { payments: readonly MyPayment[]; registrations: readonly MyRegistration[] }) {
  const exams = (payment: MyPayment) => registrations.filter(row => row.payment_id === payment.id).map(row => row.subject_code).join(', ') || '—';
  const columns: TableColumn<MyPayment>[] = [
    { key: 'reference', label: 'Reference', value: row => row.reference, render: row => <span className="font-medium tabular-nums">{row.reference}</span> },
    { key: 'date', label: 'Date', value: row => row.paid_at, render: row => formatIst(row.paid_at) },
    { key: 'amount', label: 'Amount', numeric: true, value: row => row.amount, render: row => formatRupees(row.amount) },
    { key: 'exams', label: 'Exams included', sortable: false, value: exams },
    { key: 'status', label: 'Status', sortable: false, value: () => 'Paid', render: () => <StatusBadge tone="success">Paid</StatusBadge> },
  ];
  if (payments.length === 0) return <EmptyState title="No payments yet" description="Payments you make appear here with their reference." />;
  return <DataTable rows={payments} columns={columns} rowKey={row => row.id} />;
}
