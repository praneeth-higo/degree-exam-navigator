import { useState } from 'react';
import { useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { PencilSimple } from '@phosphor-icons/react';
import { DeleteRecordButton } from '../controls/DeleteRecordButton';
import { DataTable, type TableColumn } from '@/components/data/DataTable';
import { RecordFormDialog, type FieldDef } from '@/components/data/RecordFormDialog';
import { Button } from '@/components/ui/button';
import { formatRupees } from '@/lib/money';
import { examsOptions, updateExam, type Assessment, type Exam } from '../../api/cycles';
import { examSchema } from '../../api/cycle-schema';
import { subjectsOptions } from '../../api/master-data';

const fields: FieldDef[] = [
  { name: 'exam_date', label: 'Exam date', type: 'date' },
  { name: 'start_time', label: 'Start time', type: 'time' },
  { name: 'end_time', label: 'End time', type: 'time' },
  { name: 'venue', label: 'Venue' },
  { name: 'max_marks', label: 'Max marks', type: 'number' },
  { name: 'fee_amount', label: 'Fee (rupees)', type: 'number' },
  { name: 'type', label: 'Type', type: 'select', options: [{ value: 'theory', label: 'Theory' }, { value: 'lab', label: 'Lab' }, { value: 'online', label: 'Online' }] },
];
const clock = (value: string) => value.slice(0, 5);
export function ScheduleTable({ assessment }: { assessment: Assessment }) {
  const { data: subjects } = useSuspenseQuery(subjectsOptions());
  const exams = useQuery(examsOptions(assessment.id));
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Exam | null>(null);
  const subjectLabel = (id: string) => { const subject = subjects.find(entry => entry.id === id); return subject ? `${subject.code} · ${subject.name}` : '—'; };
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['exams', assessment.id] });
  const columns: TableColumn<Exam>[] = [
    { key: 'subject', label: 'Subject', value: row => subjectLabel(row.subject_id) },
    { key: 'date', label: 'Date', value: row => row.exam_date, render: row => format(parseISO(row.exam_date), 'd MMM yyyy') },
    { key: 'time', label: 'Time', value: row => row.start_time, render: row => `${clock(row.start_time)}–${clock(row.end_time)}` },
    { key: 'venue', label: 'Venue', value: row => row.venue ?? '—' },
    { key: 'marks', label: 'Max marks', numeric: true, value: row => row.max_marks },
    { key: 'fee', label: 'Fee (rupees)', numeric: true, value: row => row.fee_amount, render: row => formatRupees(row.fee_amount) },
    { key: 'actions', label: 'Actions', sortable: false, value: () => '', render: row => <span className="flex gap-1">
      <Button variant="ghost" size="icon" title="Edit exam" aria-label={`Edit ${subjectLabel(row.subject_id)}`} onClick={() => setEditing(row)}><PencilSimple weight="fill" /></Button>
      <DeleteRecordButton entity="exam" id={row.id} label={subjectLabel(row.subject_id)} />
    </span> },
  ];
  if (exams.error) return <p role="alert" className="mt-3 text-sm text-danger">{exams.error.message}</p>;
  return <>
    <DataTable rows={exams.data ?? []} columns={columns} rowKey={row => row.id} numbered />
    <RecordFormDialog open={editing !== null} onOpenChange={open => { if (!open) setEditing(null); }}
      title="Edit exam" description={editing ? subjectLabel(editing.subject_id) : ''} fields={fields} schema={examSchema}
      defaults={{ exam_date: editing?.exam_date ?? '', start_time: editing ? clock(editing.start_time) : '', end_time: editing ? clock(editing.end_time) : '', venue: editing?.venue ?? '', max_marks: editing ? String(editing.max_marks) : '', fee_amount: editing ? String(editing.fee_amount) : '', type: editing?.type ?? 'theory' }}
      onSubmit={async values => { if (editing) { await updateExam(editing.id, values); await refresh(); } }} />
  </>;
}
