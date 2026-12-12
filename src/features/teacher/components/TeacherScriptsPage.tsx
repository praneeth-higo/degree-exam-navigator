import { useState } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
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
import { marksLocked, publishBlocker, summariseMarks } from '../api/marks-rules';
import { assignedExamsOptions, myScriptsOptions, openMyScript, type AssignedExam, type MyScript } from '../api/scripts';
import { BatchBanner } from './scripts/BatchBanner';
import { MarksCell } from './scripts/MarksCell';
import { PublishResults } from './scripts/PublishResults';

type Row = MyScript & { exam: AssignedExam };
const tones: Record<string, StatusTone> = { uploaded: 'pending', in_evaluation: 'info', submitted: 'info', published: 'success' };
const labels: Record<string, string> = { uploaded: 'Uploaded', in_evaluation: 'In evaluation', submitted: 'Submitted', published: 'Published' };
const unique = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b));

export function TeacherScriptsPage() {
  const { data: exams } = useSuspenseQuery(assignedExamsOptions());
  const { data: scripts } = useSuspenseQuery(myScriptsOptions());
  const [assessment, setAssessment] = useState('all');
  const [subject, setSubject] = useState('all');
  const [error, setError] = useState('');
  const shown = exams.filter(exam => (assessment === 'all' || exam.assessment_name === assessment) && (subject === 'all' || exam.subject_code === subject));
  const rows: Row[] = shown.flatMap(exam => scripts.filter(script => script.exam_id === exam.exam_id).map(script => ({ ...script, exam })));
  const single = shown.length === 1 ? shown[0] ?? null : null; // a teacher with one exam has it selected automatically
  const summary = summariseMarks(rows);
  const blocker = publishBlocker({ examCount: shown.length, batchStatus: rows[0]?.batch_status ?? 'draft', scripts: summary.scripts, marked: summary.marked });
  const batches = shown.flatMap(exam => {
    const first = scripts.find(script => script.exam_id === exam.exam_id);
    return first ? [{ exam, batch: { status: first.batch_status, remark: first.return_remark, submittedAt: first.batch_submitted_at, publishedAt: first.batch_published_at } }] : [];
  });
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
    { key: 'marks', label: 'Marks', value: row => row.marks ?? -1, render: row => <MarksCell row={row} locked={marksLocked(row.batch_status)} label={`Marks for ${row.roll_no} in ${row.exam.subject_code}`} /> },
    { key: 'uploaded', label: 'Uploaded at', value: row => row.uploaded_at, render: row => formatIst(row.uploaded_at) },
    { key: 'open', label: 'File', sortable: false, value: () => '', render: row => <Button variant="outline" size="sm" aria-label={`Open script of ${row.roll_no} for ${row.exam.subject_code}`} onClick={() => void open(row)}><FilePdf weight="fill" />Open</Button> },
  ];
  if (exams.length === 0) return <>
    <PageHeader title="Scripts" description="Answer scripts of the subjects assigned to you." />
    <EmptyState title="No subjects assigned yet" description="The examination office assigns subjects to evaluators. Scripts appear here once a subject is assigned to you and its exam is scheduled." />
  </>;
  return <>
    <PageHeader title="Scripts" description="Enter the total marks for each script, by roll number, then publish the results for approval." />
    <div className="table-toolbar">
      <Select value={assessment} onValueChange={setAssessment}><SelectTrigger className="w-48" aria-label="Filter by assessment"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="all">All assessments</SelectItem>{unique(exams.map(exam => exam.assessment_name)).map(name => <SelectItem key={name} value={name}>{name}</SelectItem>)}</SelectContent></Select>
      <Select value={subject} onValueChange={setSubject}><SelectTrigger className="w-56" aria-label="Filter by subject"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="all">All subjects</SelectItem>{unique(exams.map(exam => exam.subject_code)).map(code => <SelectItem key={code} value={code}>{code} · {exams.find(exam => exam.subject_code === code)?.subject_name}</SelectItem>)}</SelectContent></Select>
    </div>
    {batches.map(({ exam, batch }) => <BatchBanner key={exam.exam_id} batch={batch} {...(single ? {} : { exam: `${exam.subject_code} · ${exam.assessment_name}` })} />)}
    {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
    <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <p className="text-sm font-medium tabular-nums" aria-live="polite">{summary.marked} of {summary.scripts} scripts marked</p>
      <PublishResults exam={single} summary={summary} blocker={blocker} />
    </div>
    <CappedTable rows={rows} columns={columns} rowKey={row => row.script_id} numbered={false} />
    <p className="mt-2 text-xs text-muted-foreground">Marks save when you press Enter or leave the box. Open uses a private link that expires after 5 minutes.</p>
  </>;
}
