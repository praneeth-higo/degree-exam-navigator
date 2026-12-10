import { useState } from 'react';
import { useQueries, useSuspenseQuery } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { FilePdf } from '@phosphor-icons/react';
import { CappedTable } from '@/components/data/CappedTable';
import type { TableColumn } from '@/components/data/DataTable';
import { EmptyState } from '@/components/data/EmptyState';
import { StatusBadge } from '@/components/data/StatusBadge';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatIst } from '@/lib/format';
import type { StatusTone } from '@/lib/portal-types';
import { assignedExamsOptions, myScriptsOptions, openMyScript, type AssignedExam, type MyScript } from '../api/scripts';

type Row = MyScript & { exam: AssignedExam };
const tones: Record<string, StatusTone> = { uploaded: 'pending', in_evaluation: 'info', submitted: 'info', published: 'success' };
const labels: Record<string, string> = { uploaded: 'Uploaded', in_evaluation: 'In evaluation', submitted: 'Submitted', published: 'Published' };
const unique = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b));

// Temporary screen: Phase 4 replaces "Open" with a script viewer and marks panel.
export function TeacherScriptsPage() {
  const { data: exams } = useSuspenseQuery(assignedExamsOptions());
  const [assessment, setAssessment] = useState('all');
  const [subject, setSubject] = useState('all');
  const [error, setError] = useState('');
  const shown = exams.filter(exam => (assessment === 'all' || exam.assessment_name === assessment) && (subject === 'all' || exam.subject_code === subject));
  const lists = useQueries({ queries: shown.map(exam => myScriptsOptions(exam.exam_id)) });
  const rows: Row[] = shown.flatMap((exam, index) => (lists[index]?.data ?? []).map(script => ({ ...script, exam })));
  const failed = lists.find(list => list.error)?.error;
  async function open(row: Row) {
    setError('');
    try { await openMyScript(row.script_id); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not open the file.'); }
  }
  const columns: TableColumn<Row>[] = [
    { key: 'roll', label: 'Roll no', value: row => row.roll_no },
    { key: 'subject', label: 'Subject', value: row => row.exam.subject_code },
    { key: 'assessment', label: 'Assessment', value: row => row.exam.assessment_name },
    { key: 'status', label: 'Status', value: row => labels[row.status] ?? row.status, render: row => <StatusBadge tone={tones[row.status] ?? 'pending'}>{labels[row.status] ?? row.status}</StatusBadge> },
    { key: 'uploaded', label: 'Uploaded at', value: row => row.uploaded_at, render: row => formatIst(row.uploaded_at) },
    { key: 'open', label: 'File', sortable: false, value: () => '', render: row => <Button variant="outline" size="sm" aria-label={`Open script of ${row.roll_no} for ${row.exam.subject_code}`} onClick={() => void open(row)}><FilePdf weight="fill" />Open</Button> },
  ];
  if (exams.length === 0) return <>
    <PageHeader title="Scripts" description="Answer scripts of the subjects assigned to you." />
    <EmptyState title="No subjects assigned yet" description="The examination office assigns subjects to evaluators. Scripts appear here once a subject is assigned to you and its exam is scheduled." />
  </>;
  return <>
    <PageHeader title="Scripts" description="Answer scripts of the subjects assigned to you, by roll number." />
    <div className="table-toolbar">
      <Select value={assessment} onValueChange={setAssessment}><SelectTrigger className="w-48" aria-label="Filter by assessment"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="all">All assessments</SelectItem>{unique(exams.map(exam => exam.assessment_name)).map(name => <SelectItem key={name} value={name}>{name}</SelectItem>)}</SelectContent></Select>
      <Select value={subject} onValueChange={setSubject}><SelectTrigger className="w-56" aria-label="Filter by subject"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="all">All subjects</SelectItem>{unique(exams.map(exam => exam.subject_code)).map(code => <SelectItem key={code} value={code}>{code} · {exams.find(exam => exam.subject_code === code)?.subject_name}</SelectItem>)}</SelectContent></Select>
    </div>
    <ul className="mt-4 flex flex-wrap gap-2 text-xs text-muted-foreground" aria-label="Exams shown">
      {shown.map(exam => <li key={exam.exam_id} className="rounded-sm border bg-surface px-2 py-1">{exam.subject_code} · {exam.assessment_name} · {format(parseISO(exam.exam_date), 'd MMM yyyy')} · <span className="tabular-nums">{exam.scripts_uploaded} of {exam.students_expected}</span> scripts</li>)}
    </ul>
    {(error || failed) && <p role="alert" className="mt-4 text-sm text-danger">{error || failed?.message}</p>}
    <p className="mt-4 text-xs text-muted-foreground">Open uses a private link that expires after 5 minutes.</p>
    <CappedTable rows={rows} columns={columns} rowKey={row => row.script_id} numbered={false} />
  </>;
}
