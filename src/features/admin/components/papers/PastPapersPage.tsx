import { DeleteRecordButton } from '../controls/DeleteRecordButton';
import { EditPaperDialog } from './EditPaperDialog';
import { useState } from 'react';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { FilePdf, Files, UploadSimple, PencilSimple } from '@phosphor-icons/react';
import { CappedTable } from '@/components/data/CappedTable';
import type { TableColumn } from '@/components/data/DataTable';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { openStoredFile } from '../../api/files';
import { subjectsOptions } from '../../api/master-data';
import { papersOptions, type QuestionPaper } from '../../api/papers';
import { BulkPaperUpload } from './BulkPaperUpload';
import { PaperUploadDialog } from './PaperUploadDialog';

export function PastPapersPage() {
  const { data: papers } = useSuspenseQuery(papersOptions());
  const { data: subjects } = useSuspenseQuery(subjectsOptions());
  const queryClient = useQueryClient();
  const [subject, setSubject] = useState('all');
  const [year, setYear] = useState('all');
  const [dialog, setDialog] = useState<'single' | 'bulk' | null>(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<QuestionPaper | null>(null);
  const code = (id: string) => subjects.find(entry => entry.id === id)?.code ?? '—';
  const years = [...new Set(papers.map(paper => paper.year))].sort((a, b) => b - a);
  const usedSubjects = subjects.filter(entry => papers.some(paper => paper.subject_id === entry.id));
  const filtered = papers.filter(paper => (subject === 'all' || paper.subject_id === subject) && (year === 'all' || String(paper.year) === year));
  async function open(paper: QuestionPaper) {
    setError('');
    try { await openStoredFile('question-papers', paper.file_path); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not open the file.'); }
  }
  const columns: TableColumn<QuestionPaper>[] = [
    { key: 'title', label: 'Title', value: row => row.title },
    { key: 'subject', label: 'Subject', value: row => code(row.subject_id) },
    { key: 'year', label: 'Year', numeric: true, value: row => row.year },
    { key: 'assessment', label: 'Assessment', value: row => row.assessment_label ?? '—' },
    { key: 'added', label: 'Added', value: row => row.created_at, render: row => format(parseISO(row.created_at), 'd MMM yyyy') },
    { key: 'open', label: 'File', sortable: false, value: () => '', render: row => <Button variant="outline" size="sm" aria-label={`Open ${row.title}`} onClick={() => void open(row)}><FilePdf weight="fill" />Open</Button> },
    { key: 'actions', label: 'Actions', sortable: false, value: () => '', render: row => <span className="flex gap-1"><Button variant="ghost" size="icon" aria-label={`Edit ${row.title}`} onClick={() => setEditing(row)}><PencilSimple weight="fill" /></Button><DeleteRecordButton entity="paper" id={row.id} label={row.title} description="Permanently remove this past paper and its private PDF. This cannot be undone." /></span> },
  ];
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['question-papers'] });
  return <>
    <PageHeader title="Past papers" description="Question papers from earlier years. Do not upload current exam papers here."
      actions={<div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setDialog('bulk')}><Files weight="fill" />Bulk upload</Button>
        <Button onClick={() => setDialog('single')}><UploadSimple weight="fill" />Upload paper</Button>
      </div>} />
    <div className="table-toolbar">
      <Select value={subject} onValueChange={setSubject}><SelectTrigger className="w-56" aria-label="Filter by subject"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="all">All subjects</SelectItem>{usedSubjects.map(entry => <SelectItem key={entry.id} value={entry.id}>{entry.code} · {entry.name}</SelectItem>)}</SelectContent></Select>
      <Select value={year} onValueChange={setYear}><SelectTrigger className="w-36" aria-label="Filter by year"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="all">All years</SelectItem>{years.map(entry => <SelectItem key={entry} value={String(entry)}>{entry}</SelectItem>)}</SelectContent></Select>
    </div>
    {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    <CappedTable rows={filtered} columns={columns} rowKey={row => row.id} />
    <EditPaperDialog paper={editing} subjects={subjects} onClose={() => setEditing(null)} />
    <PaperUploadDialog open={dialog === 'single'} onOpenChange={next => setDialog(next ? 'single' : null)} subjects={subjects} onDone={() => void refresh()} />
    <BulkPaperUpload open={dialog === 'bulk'} onOpenChange={next => setDialog(next ? 'bulk' : null)} subjects={subjects} onDone={() => void refresh()} />
  </>;
}
