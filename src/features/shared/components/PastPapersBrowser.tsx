import { useMemo, useState } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { FilePdf } from '@phosphor-icons/react';
import { CappedTable } from '@/components/data/CappedTable';
import type { TableColumn } from '@/components/data/DataTable';
import { TableToolbar } from '@/components/data/TableToolbar';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { anyValue, filterPapers, noFilter, scopePapers, type PaperFilter, type PaperRow, type SubjectRow } from '../api/paper-filters';
import { browsePapersOptions, openPaper, subjectLookupOptions } from '../api/papers';
import { ScopeToggle } from './ScopeToggle';

interface Props {
  description: string;
  /** Which subjects are shown by default (own programme, or assigned subjects). */
  inScope: (subject: SubjectRow) => boolean;
  /** Label of the toggle that lifts the default; leave out to keep the list to the default subjects. */
  showAllLabel?: string;
  /** Shown when the default subjects have no papers. */
  emptyHint: string;
}
/** Read-only past papers list shared by the student and teacher portals. */
export function PastPapersBrowser({ description, inScope, showAllLabel, emptyHint }: Props) {
  const { data: papers } = useSuspenseQuery(browsePapersOptions());
  const { data: subjectList } = useSuspenseQuery(subjectLookupOptions());
  const [showAll, setShowAll] = useState(false);
  const [filter, setFilter] = useState<PaperFilter>(noFilter);
  const [error, setError] = useState('');
  const subjects = useMemo(() => new Map(subjectList.map(subject => [subject.id, subject])), [subjectList]);
  const scoped = useMemo(() => scopePapers(papers, subjects, showAll ? null : inScope), [papers, subjects, showAll, inScope]);
  const shown = filterPapers(scoped, subjects, filter);
  const subjectChoices = subjectList.filter(subject => scoped.some(paper => paper.subject_id === subject.id));
  const years = [...new Set(scoped.map(paper => paper.year))].sort((a, b) => b - a);
  const labels = [...new Set(scoped.flatMap(paper => paper.assessment_label ? [paper.assessment_label] : []))].sort((a, b) => a.localeCompare(b));
  const set = (change: Partial<PaperFilter>) => setFilter(current => ({ ...current, ...change }));
  async function open(paper: PaperRow) {
    setError('');
    try { await openPaper(paper.file_path); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not open the file.'); }
  }
  const columns: TableColumn<PaperRow>[] = [
    { key: 'title', label: 'Title', value: row => row.title },
    { key: 'subject', label: 'Subject', value: row => subjects.get(row.subject_id)?.code ?? '—', render: row => { const subject = subjects.get(row.subject_id); return subject ? `${subject.code} · ${subject.name}` : '—'; } },
    { key: 'year', label: 'Year', numeric: true, value: row => row.year },
    { key: 'assessment', label: 'Assessment', value: row => row.assessment_label ?? '—' },
    { key: 'open', label: 'File', sortable: false, value: () => '', render: row => <Button variant="outline" size="sm" aria-label={`Open ${row.title}`} onClick={() => void open(row)}><FilePdf weight="fill" />Open</Button> },
  ];
  return <>
    <PageHeader title="Past papers" description={description} />
    <TableToolbar search={filter.search} onSearch={search => set({ search })} placeholder="Search title or subject">
      <Select value={filter.subject} onValueChange={subject => set({ subject })}><SelectTrigger className="w-56" aria-label="Filter by subject"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value={anyValue}>All subjects</SelectItem>{subjectChoices.map(subject => <SelectItem key={subject.id} value={subject.id}>{subject.code} · {subject.name}</SelectItem>)}</SelectContent></Select>
      <Select value={filter.year} onValueChange={year => set({ year })}><SelectTrigger className="w-32" aria-label="Filter by year"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value={anyValue}>All years</SelectItem>{years.map(year => <SelectItem key={year} value={String(year)}>{year}</SelectItem>)}</SelectContent></Select>
      <Select value={filter.label} onValueChange={label => set({ label })}><SelectTrigger className="w-44" aria-label="Filter by assessment"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value={anyValue}>All assessments</SelectItem>{labels.map(label => <SelectItem key={label} value={label}>{label}</SelectItem>)}</SelectContent></Select>
      {showAllLabel && <ScopeToggle label={showAllLabel} on={showAll} onChange={next => { setShowAll(next); setFilter(current => ({ ...noFilter, search: current.search })); }} />}
    </TableToolbar>
    {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    {scoped.length === 0 && <p className="mt-3 text-xs text-muted-foreground">{emptyHint}</p>}
    <CappedTable rows={shown} columns={columns} rowKey={row => row.id} total={scoped.length} />
    <p className="mt-2 text-xs text-muted-foreground">Open uses a private link that expires after 5 minutes.</p>
  </>;
}
