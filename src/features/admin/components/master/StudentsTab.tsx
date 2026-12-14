import { DeleteRecordButton } from '../controls/DeleteRecordButton';
import { useState } from 'react';
import { useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { Key, PencilSimple, Plus, UploadSimple } from '@phosphor-icons/react';
import { CappedTable } from '@/components/data/CappedTable';
import type { TableColumn } from '@/components/data/DataTable';
import { ImportWizard } from '@/components/data/ImportWizard';
import { RecordFormDialog, type FieldDef } from '@/components/data/RecordFormDialog';
import { StatusBadge } from '@/components/data/StatusBadge';
import { SummaryStrip } from '@/components/data/SummaryStrip';
import { TableToolbar } from '@/components/data/TableToolbar';
import { Button } from '@/components/ui/button';
import { studentCountsOptions } from '../../api/counts';
import { importStudents, programsOptions, saveStudent, studentsOptions, type Student } from '../../api/master-data';
import { studentCsvColumns, studentCsvSchema, studentSchema } from '../../api/master-schema';
import { CreateLoginsDialog } from './CreateLoginsDialog';

export function StudentsTab() {
  const { data: programs } = useSuspenseQuery(programsOptions());
  const { data: students } = useSuspenseQuery(studentsOptions());
  const counts = useQuery(studentCountsOptions(programs.map(program => program.id)));
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Student | 'new' | null>(null);
  const [importing, setImporting] = useState(false);
  const [logins, setLogins] = useState(false);
  const current = editing && editing !== 'new' ? editing : null;
  const programCode = (id: string) => programs.find(program => program.id === id)?.code ?? '—';
  const term = search.trim().toLowerCase();
  const filtered = students.filter(student => `${student.roll_no} ${student.full_name} ${student.email} ${programCode(student.program_id)}`.toLowerCase().includes(term));
  const withoutLogin = students.filter(student => !student.user_id && student.is_active).length;
  const fields: FieldDef[] = [
    { name: 'roll_no', label: 'Roll number', placeholder: '24CS001' },
    { name: 'full_name', label: 'Full name' },
    { name: 'email', label: 'Email address', type: 'email', disabled: Boolean(current?.user_id) },
    { name: 'program_id', label: 'Programme', type: 'select', options: programs.map(program => ({ value: program.id, label: `${program.code} · ${program.name}` })) },
    { name: 'semester', label: 'Semester', type: 'number' },
  ];
  const columns: TableColumn<Student>[] = [
    { key: 'roll', label: 'Roll no', value: row => row.roll_no },
    { key: 'name', label: 'Name', value: row => row.full_name },
    { key: 'email', label: 'Email', value: row => row.email },
    { key: 'program', label: 'Programme', value: row => programCode(row.program_id) },
    { key: 'semester', label: 'Semester', numeric: true, value: row => row.semester },
    { key: 'login', label: 'Login', sortable: false, value: row => row.user_id ? 'Has login' : 'No login', render: row => <StatusBadge tone={row.user_id ? 'success' : 'pending'}>{row.user_id ? 'Has login' : 'No login'}</StatusBadge> },
    { key: 'actions', label: 'Actions', sortable: false, value: () => '', render: row => <span className="flex gap-1"><Button variant="ghost" size="icon" title="Edit student" aria-label={`Edit ${row.roll_no}`} onClick={() => setEditing(row)}><PencilSimple weight="fill" /></Button><DeleteRecordButton entity="student" id={row.id} label={row.roll_no} description="Delete only the student record. Its login is kept; delete that separately in Users & roles. Linked scripts, registrations and payments block deletion." /></span> },
  ];
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['students'] });
  return <>
    <SummaryStrip label="Student totals" failed={counts.isError}
      items={[{ label: 'Total', value: counts.data?.total }, { label: 'With login', value: counts.data?.withLogin }, { label: 'No login', value: counts.data?.noLogin }]}
      group={{ label: 'Students by programme', items: programs.map(program => ({ label: program.code, value: counts.data?.byProgram[program.id] })) }} />
    <TableToolbar search={search} onSearch={setSearch} placeholder="Search roll number, name, email or programme">
      <Button variant="outline" onClick={() => setLogins(true)}><Key weight="fill" />Create logins</Button>
      <Button variant="outline" onClick={() => setImporting(true)}><UploadSimple weight="fill" />Import students</Button>
      <Button onClick={() => setEditing('new')}><Plus weight="fill" />Add student</Button>
    </TableToolbar>
    <CappedTable rows={filtered} columns={columns} rowKey={row => row.id} total={counts.data?.total} />
    <RecordFormDialog open={editing !== null} onOpenChange={open => { if (!open) setEditing(null); }}
      title={current ? 'Edit student' : 'Add student'} description={current?.user_id ? 'The email is fixed because this student already has a login.' : 'Student records use fake data only in this demo.'}
      fields={fields} schema={studentSchema}
      defaults={{ roll_no: current?.roll_no ?? '', full_name: current?.full_name ?? '', email: current?.email ?? '', program_id: current?.program_id ?? '', semester: current ? String(current.semester) : '' }}
      onSubmit={async values => { await saveStudent(current?.user_id ? { ...values, email: current.email } : values, current?.id); await refresh(); }} />
    <ImportWizard open={importing} onOpenChange={setImporting} title="Import students" templateUrl="/templates/students.csv"
      columns={studentCsvColumns} schema={studentCsvSchema} run={importStudents} onDone={() => void refresh()} />
    <CreateLoginsDialog open={logins} onOpenChange={setLogins} pending={withoutLogin} />
  </>;
}
