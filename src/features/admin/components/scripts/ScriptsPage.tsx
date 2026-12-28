import { useMemo, useState } from 'react';
import { useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { EmptyState } from '@/components/data/EmptyState';
import { SummaryStrip } from '@/components/data/SummaryStrip';
import { PageHeader } from '@/components/layout/PageHeader';
import { scriptCountsOptions } from '../../api/counts';
import { assessmentsOptions, cyclesOptions, examsOptions } from '../../api/cycles';
import { studentsOptions, subjectsOptions } from '../../api/master-data';
import type { MatchContext } from '../../api/script-match';
import { scriptsOptions } from '../../api/scripts';
import { CoverageCard } from './CoverageCard';
import { ExamPicker } from './ExamPicker';
import { ScriptsTable } from './ScriptsTable';
import { ScriptUploadPanel } from './ScriptUploadPanel';

export function ScriptsPage() {
  const { data: cycles } = useSuspenseQuery(cyclesOptions());
  const { data: subjects } = useSuspenseQuery(subjectsOptions());
  const { data: students } = useSuspenseQuery(studentsOptions());
  const queryClient = useQueryClient();
  const [picked, setPicked] = useState({ cycle: '', assessment: '', exam: '' });
  const cycle = cycles.find(entry => entry.id === picked.cycle) ?? cycles.find(entry => entry.status === 'active') ?? cycles[0];
  const assessments = useQuery({ ...assessmentsOptions(cycle?.id ?? ''), enabled: Boolean(cycle) });
  const assessment = assessments.data?.find(entry => entry.id === picked.assessment) ?? assessments.data?.[0];
  const exams = useQuery({ ...examsOptions(assessment?.id ?? ''), enabled: Boolean(assessment) });
  const subjectOf = (id: string) => subjects.find(entry => entry.id === id);
  const exam = exams.data?.find(entry => entry.id === picked.exam) ?? exams.data?.[0];
  const subject = exam ? subjectOf(exam.subject_id) : undefined;
  const scripts = useQuery({ ...scriptsOptions(exam?.id ?? ''), enabled: Boolean(exam) });
  const counts = useQuery({ ...scriptCountsOptions(exam?.id ?? '', subject?.program_id ?? '', subject?.semester ?? 0), enabled: Boolean(exam && subject) });
  const expected = useMemo(() => subject ? students.filter(student => student.is_active && student.program_id === subject.program_id && student.semester === subject.semester) : [], [students, subject]);
  const context = useMemo((): MatchContext => ({
    subjectCode: subject?.code ?? '',
    classRolls: new Set(expected.map(student => student.roll_no)),
    allRolls: new Set(students.map(student => student.roll_no)),
    uploaded: new Map((scripts.data ?? []).map(script => [script.roll_no, script.status])),
  }), [subject, expected, students, scripts.data]);
  const uploadedIds = useMemo(() => new Set((scripts.data ?? []).map(script => script.student_id)), [scripts.data]);
  const loading = assessments.isLoading || exams.isLoading;
  return <>
    <PageHeader title="Answer scripts" description="Upload one PDF per student for an exam. Teachers assigned to the subject can then open them." />
    <ExamPicker cycleId={cycle?.id ?? ''} assessmentId={assessment?.id ?? ''} examId={exam?.id ?? ''}
      cycles={cycles.map(entry => ({ value: entry.id, label: `${entry.name}${entry.status === 'active' ? ' (active)' : ''}` }))}
      assessments={(assessments.data ?? []).map(entry => ({ value: entry.id, label: entry.name }))}
      exams={(exams.data ?? []).map(entry => { const item = subjectOf(entry.subject_id); return { value: entry.id, label: item ? `${item.code} · ${item.name}` : 'Unknown subject' }; })}
      onCycle={id => setPicked({ cycle: id, assessment: '', exam: '' })} onAssessment={id => setPicked(current => ({ ...current, assessment: id, exam: '' }))} onExam={id => setPicked(current => ({ ...current, exam: id }))} />
    {(assessments.error ?? exams.error ?? scripts.error) && <p role="alert" className="mb-4 text-sm text-danger">{(assessments.error ?? exams.error ?? scripts.error)?.message}</p>}
    {!loading && (!exam || !subject) && <EmptyState title="No exam to upload scripts for" description="Create a cycle and an assessment, then import its schedule in Cycles & schedule. Each scheduled subject appears here." />}
    {exam && subject && assessment && <>
      <p className="mb-2 text-xs text-muted-foreground">Exam date: {format(parseISO(exam.exam_date), 'd MMM yyyy')}</p>
      <SummaryStrip label="Script totals for this exam" failed={counts.isError}
        items={[{ label: 'Expected', value: counts.data?.expected }, { label: 'Uploaded', value: counts.data?.uploaded }, { label: 'Missing', value: counts.data?.missing }]} />
      <ScriptUploadPanel key={exam.id} examId={exam.id} subjectCode={subject.code} context={context} onUploaded={() => void queryClient.invalidateQueries({ queryKey: ['answer-scripts', exam.id] })} />
      <CoverageCard expected={expected} uploadedStudentIds={uploadedIds} fileLabel={`${subject.code}-${assessment.name.replace(/[^A-Za-z0-9]+/g, '-')}`} />
      <ScriptsTable key={`scripts-${exam.id}`} scripts={scripts.data ?? []} examId={exam.id} />
    </>}
  </>;
}
