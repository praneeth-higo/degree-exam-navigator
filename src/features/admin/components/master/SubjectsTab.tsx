import { DeleteRecordButton } from '../controls/DeleteRecordButton';
import { useState } from 'react';
import { useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { PencilSimple, Plus, UploadSimple } from '@phosphor-icons/react';
import { CappedTable } from '@/components/data/CappedTable';
import type { TableColumn } from '@/components/data/DataTable';
import { ImportWizard } from '@/components/data/ImportWizard';
import { RecordFormDialog, type FieldDef } from '@/components/data/RecordFormDialog';
import { SummaryStrip } from '@/components/data/SummaryStrip';
import { TableToolbar } from '@/components/data/TableToolbar';
import { Button } from '@/components/ui/button';
import { subjectCountsOptions } from '../../api/counts';
import { importSubjects, programsOptions, saveSubject, subjectsOptions, type Subject } from '../../api/master-data';
import { subjectCsvColumns, subjectCsvSchema, subjectSchema } from '../../api/master-schema';

export function SubjectsTab() {
  const { data: programs } = useSuspenseQuery(programsOptions());
  const { data: subjects } = useSuspenseQuery(subjectsOptions());
  const counts = useQuery(subjectCountsOptions(programs.map(program => program.id)));
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Subject | 'new' | null>(null);
  const [importing, setImporting] = useState(false);
  const current = editing && editing !== 'new' ? editing : null;
  const programCode = (id: string) => programs.find(program => program.id === id)?.code ?? '—';
  const term = search.trim().toLowerCase();
  const filtered = subjects.filter(subject => `${subject.code} ${subject.name} ${programCode(subject.program_id)}`.toLowerCase().includes(term));
  const fields: FieldDef[] = [
    { name: 'code', label: 'Subject code', placeholder: 'CS101' },
    { name: 'name', label: 'Subject name' },
    { name: 'program_id', label: 'Programme', type: 'select', options: programs.map(program => ({ value: program.id, label: `${program.code} · ${program.name}` })) },
    { name: 'semester', label: 'Semester', type: 'number' },
  ];
  const columns: TableColumn<Subject>[] = [
    { key: 'code', label: 'Code', value: row => row.code },
    { key: 'name', label: 'Name', value: row => row.name },
    { key: 'program', label: 'Programme', value: row => programCode(row.program_id) },
    { key: 'semester', label: 'Semester', numeric: true, value: row => row.semester },
    { key: 'actions', label: 'Actions', sortable: false, value: () => '', render: row => <span className="flex gap-1"><Button variant="ghost" size="icon" title="Edit subject" aria-label={`Edit ${row.code}`} onClick={() => setEditing(row)}><PencilSimple weight="fill" /></Button><DeleteRecordButton entity="subject" id={row.id} label={row.code} /></span> },
  ];
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['subjects'] });
  return <>
    <SummaryStrip label="Subject totals" failed={counts.isError} items={[{ label: 'Total', value: counts.data?.total }]}
      group={{ label: 'Subjects by programme', items: programs.map(program => ({ label: program.code, value: counts.data?.byProgram[program.id] })) }} />
    <TableToolbar search={search} onSearch={setSearch} placeholder="Search subject code, name or programme">
      <Button variant="outline" onClick={() => setImporting(true)}><UploadSimple weight="fill" />Import subjects</Button>
      <Button onClick={() => setEditing('new')}><Plus weight="fill" />Add subject</Button>
    </TableToolbar>
    <CappedTable rows={filtered} columns={columns} rowKey={row => row.id} total={counts.data?.total} />
    <RecordFormDialog open={editing !== null} onOpenChange={open => { if (!open) setEditing(null); }}
      title={current ? 'Edit subject' : 'Add subject'} description="Each subject belongs to one programme and semester."
      fields={fields} schema={subjectSchema}
      defaults={{ code: current?.code ?? '', name: current?.name ?? '', program_id: current?.program_id ?? '', semester: current ? String(current.semester) : '' }}
      onSubmit={async values => { await saveSubject(values, current?.id); await refresh(); }} />
    <ImportWizard open={importing} onOpenChange={setImporting} title="Import subjects" templateUrl="/templates/subjects.csv"
      columns={subjectCsvColumns} schema={subjectCsvSchema} run={importSubjects} onDone={() => void refresh()} />
  </>;
}
