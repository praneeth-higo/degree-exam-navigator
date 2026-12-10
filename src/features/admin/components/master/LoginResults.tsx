import { StatusBadge } from '@/components/data/StatusBadge';
import type { StatusTone } from '@/lib/portal-types';
import type { LoginRunOutcome, LoginStatus } from '../../api/student-login-types';

const labels: Record<LoginStatus, { label: string; tone: StatusTone }> = {
  created: { label: 'Created', tone: 'success' },
  linked: { label: 'Linked', tone: 'info' },
  skipped: { label: 'Skipped', tone: 'pending' },
};
const order: LoginStatus[] = ['created', 'linked', 'skipped'];

/** Summary counts and one result line per student for a "Create logins" run. */
export function LoginResults({ outcome }: { outcome: LoginRunOutcome }) {
  const count = (status: LoginStatus) => outcome.results.filter(result => result.status === status).length;
  return <>
    <dl className="summary-grid" aria-label="Login creation summary">
      {order.map(status => <div key={status}><dt>{labels[status].label}</dt><dd className="tabular-nums">{count(status)}</dd></div>)}
    </dl>
    {outcome.results.length === 0
      ? <p className="text-xs text-muted-foreground">Every active student already has a login.</p>
      : <ul aria-label="Result for each student" className="max-h-64 overflow-y-auto rounded-lg border text-xs">
        {outcome.results.map(result => <li key={result.roll_no} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-1 border-b px-3 py-2 last:border-b-0">
          <StatusBadge tone={labels[result.status].tone}>{labels[result.status].label}</StatusBadge>
          <span className="min-w-0 leading-5"><span className="font-medium tabular-nums">{result.roll_no}</span> · {result.message}</span>
        </li>)}
      </ul>}
    <p className="text-xs text-muted-foreground">
      {outcome.remaining} active {outcome.remaining === 1 ? 'student is' : 'students are'} still without a login.
      {outcome.remaining > count('skipped') && ' Run this again for the next 200.'}
    </p>
  </>;
}
