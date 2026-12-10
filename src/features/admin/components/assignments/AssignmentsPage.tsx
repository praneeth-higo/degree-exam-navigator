import { useState } from 'react';
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { WarningCircle } from '@phosphor-icons/react';
import { CappedTable } from '@/components/data/CappedTable';
import type { TableColumn } from '@/components/data/DataTable';
import { SummaryStrip } from '@/components/data/SummaryStrip';
import { TableToolbar } from '@/components/data/TableToolbar';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { assignmentsOptions, assignTeacher, removeAssignment } from '../../api/assignments';
import { assignedSubjectCountOptions, subjectCountsOptions } from '../../api/counts';
import { programsOptions, subjectsOptions, type Subject } from '../../api/master-data';
import { usersOptions } from '../../api/users-options';
import { SubjectTeachers } from './SubjectTeachers';

export function AssignmentsPage() {
  const { data: subjects } = useSuspenseQuery(subjectsOptions());
  const { data: programs } = useSuspenseQuery(programsOptions());
  const { data: assignments } = useSuspenseQuery(assignmentsOptions());
  const { data: users } = useSuspenseQuery(usersOptions());
  const subjectCounts = useQuery(subjectCountsOptions(programs.map(program => program.id)));
  const assigned = useQuery(assignedSubjectCountOptions());
  const total = subjectCounts.data?.total;
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [onlyMissing, setOnlyMissing] = useState(false);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['teacher-subjects'] });
  const add = useMutation({ mutationFn: (input: { subjectId: string; teacherId: string }) => assignTeacher(input.subjectId, input.teacherId), onSettled: refresh });
  const remove = useMutation({ mutationFn: removeAssignment, onSettled: refresh });
  const teachers = users.filter(account => account.role === 'teacher');
  const assignedTo = (subjectId: string) => assignments.filter(entry => entry.subject_id === subjectId);
  const programCode = (id: string) => programs.find(program => program.id === id)?.code ?? '—';
  const missing = subjects.filter(subject => assignedTo(subject.id).length === 0);
  const term = search.trim().toLowerCase();
  const rows = (onlyMissing ? missing : subjects).filter(subject => `${subject.code} ${subject.name} ${programCode(subject.program_id)}`.toLowerCase().includes(term));
  const busy = add.isPending || remove.isPending;
  const error = add.error ?? remove.error;
  const columns: TableColumn<Subject>[] = [
    { key: 'code', label: 'Code', value: row => row.code },
    { key: 'name', label: 'Subject', value: row => row.name },
    { key: 'program', label: 'Programme', value: row => programCode(row.program_id) },
    { key: 'semester', label: 'Semester', numeric: true, value: row => row.semester },
    { key: 'teachers', label: 'Teachers', sortable: false, value: row => assignedTo(row.id).length, render: row => <SubjectTeachers subject={row} assigned={assignedTo(row.id)} teachers={teachers} busy={busy}
      onAdd={(subjectId, teacherId) => add.mutate({ subjectId, teacherId })} onRemove={id => remove.mutate(id)} /> },
  ];
  return <>
    <PageHeader title="Evaluator assignment" description="Choose which teachers evaluate each subject. A teacher can open answer scripts only for subjects assigned here." />
    <SummaryStrip label="Assignment totals" failed={subjectCounts.isError || assigned.isError} items={[{ label: 'Subjects', value: total },
      { label: 'With teacher', value: assigned.data }, { label: 'Without teacher', value: total === undefined || assigned.data === undefined ? undefined : Math.max(total - assigned.data, 0) }]} />
    {missing.length > 0 && <p role="status" className="mb-4 flex items-center gap-2 rounded-lg border bg-surface px-4 py-3 text-xs">
      <WarningCircle weight="fill" className="shrink-0 text-danger" size={16} />
      <span className="min-w-0">{missing.length} {missing.length === 1 ? 'subject has' : 'subjects have'} no teacher. Their scripts cannot be evaluated until one is assigned.</span>
    </p>}
    <TableToolbar search={search} onSearch={setSearch} placeholder="Search subject code, name or programme">
      <Button variant={onlyMissing ? 'default' : 'outline'} aria-pressed={onlyMissing} onClick={() => setOnlyMissing(current => !current)}>Without a teacher ({missing.length})</Button>
    </TableToolbar>
    {error && <p role="alert" className="mt-4 text-sm text-danger">{error.message}</p>}
    {teachers.filter(teacher => teacher.is_active).length === 0 && <p className="mt-4 text-xs text-muted-foreground">There are no active teacher accounts yet. Add them in Users &amp; roles.</p>}
    <CappedTable rows={rows} columns={columns} rowKey={row => row.id} total={total} />
  </>;
}
