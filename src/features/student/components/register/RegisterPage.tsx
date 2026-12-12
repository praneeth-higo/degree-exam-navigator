import { useState } from 'react';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { PencilSimple } from '@phosphor-icons/react';
import { EmptyState } from '@/components/data/EmptyState';
import { StatusBadge } from '@/components/data/StatusBadge';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { myStudentOptions } from '@/features/shared/api/my-scope';
import { formatRupees } from '@/lib/money';
import { refreshRegistrations, registerableExamsOptions, registerForExams, type RegisterableExam, type RegistrationResult } from '../../api/registration';
import { availableIds, summarise, toggleId } from '../../api/registration-rules';
import { ExamOptionRow } from './ExamOptionRow';
import { RegistrationSuccessDialog } from './RegistrationSuccessDialog';

const clock = (value: string) => value.slice(0, 5);
export const examMeta = (exam: { assessment: string; exam_date: string; start_time: string; end_time: string; venue: string | null }) =>
  [exam.assessment, exam.exam_date ? format(parseISO(exam.exam_date), 'EEE, d MMM yyyy') : '', `${clock(exam.start_time)}–${clock(exam.end_time)}`, exam.venue ?? 'Venue to be announced'].filter(Boolean).join(' · ');
const meta = (exam: RegisterableExam) => examMeta({ ...exam, assessment: exam.assessment_name });

export function RegisterPage() {
  const { data: student } = useSuspenseQuery(myStudentOptions());
  const { data: exams } = useSuspenseQuery(registerableExamsOptions());
  const queryClient = useQueryClient();
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<RegistrationResult | null>(null);
  const rows = exams.map(exam => ({ id: exam.exam_id, fee: exam.fee_amount, locked: exam.registration_status !== null }));
  const open = availableIds(rows);
  const chosen = summarise(rows, ticked);
  const allTicked = open.length > 0 && chosen.count === open.length;
  async function register() {
    setBusy(true); setError('');
    try {
      const outcome = await registerForExams(chosen.ids);
      setTicked(new Set());
      await refreshRegistrations(queryClient);
      if (outcome.registrations.length === 0) setError('These exams were already registered. Nothing new was added.'); else setResult(outcome);
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not register the exams. Please try again.'); }
    finally { setBusy(false); }
  }
  const header = <PageHeader title="Register" description={student ? `Exams open for ${student.programme_code} semester ${student.semester}. Choose the exams, register, then pay the fee.` : 'Register for your exams.'} />;
  if (!student) return <>{header}<EmptyState title="No student record linked to this login" description="The examination office has not linked a student record to this account yet. Please contact the examination office." /></>;
  if (exams.length === 0) return <>{header}<EmptyState title="No exams open for registration" description={`No exams of an active cycle are scheduled for ${student.programme_code} semester ${student.semester} yet. Please check again later.`} /></>;
  return <>
    {header}
    {error && <p role="alert" className="mb-3 text-sm text-danger">{error}</p>}
    <section className="rounded-lg border bg-surface" aria-label="Exams open for registration">
      <label className={`flex items-center gap-3 border-b px-4 py-3 text-sm font-medium ${open.length === 0 ? 'text-muted-foreground' : 'cursor-pointer'}`}>
        <input type="checkbox" className="size-4 accent-primary" checked={allTicked} disabled={open.length === 0} onChange={event => setTicked(new Set(event.target.checked ? open : []))} />
        Select all available <span className="tabular-nums text-muted-foreground">({open.length})</span>
      </label>
      <ul>{exams.map(exam => {
        const status = exam.registration_status;
        return <ExamOptionRow key={exam.exam_id} id={`exam-${exam.exam_id}`} title={`${exam.subject_code} · ${exam.subject_name}`} meta={meta(exam)} fee={formatRupees(exam.fee_amount)}
          checked={status !== null || ticked.has(exam.exam_id)} disabled={status !== null} onChange={on => setTicked(current => toggleId(current, exam.exam_id, on))}
          chip={status === 'paid' ? <StatusBadge tone="success">Paid</StatusBadge> : status ? <StatusBadge tone="pending">Payment pending</StatusBadge> : undefined} />;
      })}</ul>
    </section>
    <div className="sticky bottom-0 z-10 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-surface px-4 py-3" role="region" aria-label="Registration summary">
      <p className="text-sm font-medium tabular-nums" aria-live="polite">{chosen.count} {chosen.count === 1 ? 'exam' : 'exams'} selected · Total {formatRupees(chosen.total)}</p>
      <Button disabled={chosen.count === 0 || busy} onClick={() => void register()}><PencilSimple weight="fill" />{busy ? 'Registering…' : 'Register'}</Button>
    </div>
    <RegistrationSuccessDialog result={result} onClose={() => setResult(null)} />
  </>;
}
