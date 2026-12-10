// TODO remove before launch: development-only access self-check.
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ShieldCheck } from '@phosphor-icons/react';
import { StatusBadge } from '@/components/data/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RoleLink } from '@/components/layout/RoleLink';
import { roleLabels } from '@/config/nav';
import { useAuth } from '@/features/auth/AuthProvider';
import type { StatusTone } from '@/lib/portal-types';
import { runSecurityChecks, type CheckResult } from './security-checks';

const tones: Record<CheckResult['outcome'], StatusTone> = { PASS: 'success', FAIL: 'danger', SKIPPED: 'pending' };
export function SecurityCheckPage() {
  const { user, role } = useAuth();
  const [path, setPath] = useState('');
  const checks = useMutation({ mutationFn: () => { if (!user || !role) throw new Error('Sign in to run the checks.'); return runSecurityChecks(role, user.id, path); } });
  if (!user || !role) return null;
  const failed = checks.data?.filter(check => check.outcome === 'FAIL').length ?? 0;
  return <main className="mx-auto max-w-3xl px-4 py-10">
    <h1 className="page-title">Security self-check</h1>
    <p className="page-description">Development only. Runs fixed checks against the live access rules for the account you are signed in with.</p>
    <section className="panel mt-6">
      <p className="text-sm">Signed in as <span className="font-medium">{user.email}</span> · role <span className="font-medium">{roleLabels[role]}</span></p>
      <label htmlFor="check-path" className="mt-4 block text-xs text-muted-foreground">Answer-script file path to test (for example an exam id, a slash, then ROLLNO_SUBJECTCODE.pdf)</label>
      <Input id="check-path" className="mt-1" value={path} onChange={event => setPath(event.target.value)} placeholder="exam-id/24CS001_CS101.pdf" />
      <p className="mt-2 text-xs text-muted-foreground">{role === 'teacher' ? 'Paste the path of a script from a subject that is not assigned to you.' : role === 'student' ? 'Paste any script path; you should not be able to open it.' : 'Paste any stored script path; you should be able to open it.'}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button disabled={checks.isPending} onClick={() => checks.mutate()}><ShieldCheck weight="fill" />{checks.isPending ? 'Running…' : 'Run checks'}</Button>
        <Button variant="outline" asChild><RoleLink portalRole={role} page="dashboard">Back to dashboard</RoleLink></Button>
      </div>
    </section>
    {checks.error && <p role="alert" className="text-sm text-danger">{checks.error.message}</p>}
    {checks.data && <section aria-labelledby="check-results">
      <h2 id="check-results" className="section-heading">{failed === 0 ? 'No check failed' : `${failed} ${failed === 1 ? 'check' : 'checks'} failed`}</h2>
      <ul className="mt-3 rounded-lg border bg-surface text-xs" aria-label="Check results">
        {checks.data.map(check => <li key={check.label} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 border-b px-4 py-3 last:border-b-0">
          <StatusBadge tone={tones[check.outcome]}>{check.outcome}</StatusBadge>
          <span className="min-w-0"><span className="font-medium">{check.label}</span><span className="block text-muted-foreground">{check.detail}</span></span>
        </li>)}
      </ul>
    </section>}
  </main>;
}
