import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ImportWizard } from '@/components/data/ImportWizard';
import type { ImportSummary } from '@/components/data/import-types';
import { PasswordField } from '@/components/ui/PasswordField';
import { subjectsOptions } from '../api/master-data';
import { importTeachers } from '../api/teacher-import.functions';
import { maxTeacherRows, teacherCsvColumns, teacherCsvSchema, temporaryPasswordSchema, type TeacherCsvRow, type TeacherRowStatus } from '../api/teacher-import-schema';

const labels: Record<TeacherRowStatus, string> = { created: 'Created', assigned: 'Assigned', skipped: 'Skipped', rejected: 'Rejected' };

/** Import teachers with subject assignments. The temporary password is typed here and never read from the file. */
export function TeacherImport({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const queryClient = useQueryClient();
  const send = useServerFn(importTeachers);
  const subjects = useQuery({ ...subjectsOptions(), enabled: open });
  const [password, setPassword] = useState('');
  const schema = useMemo(() => teacherCsvSchema(subjects.data ? new Set(subjects.data.map(subject => subject.code)) : undefined), [subjects.data]);
  const checked = temporaryPasswordSchema.safeParse(password);
  async function run(rows: TeacherCsvRow[]): Promise<ImportSummary> {
    const outcome = await send({ data: { password, rows: rows.map(({ row, full_name, email, subject_codes }) => ({ row, full_name, email, subject_codes })) } });
    setPassword('');
    return {
      inserted: outcome.created, updated: outcome.matched,
      rejected: outcome.results.filter(entry => entry.status === 'rejected').map(entry => ({ row: entry.row, reason: `${entry.email} · ${entry.message}` })),
      counts: [{ label: 'Accounts created', value: outcome.created }, { label: 'Existing teachers matched', value: outcome.matched }, { label: 'Assignments added', value: outcome.assignments }],
      notes: outcome.results.filter(entry => entry.status !== 'rejected').map(entry => ({ row: entry.row, text: `${labels[entry.status]} · ${entry.email} · ${entry.message}` })),
    };
  }
  // Opens once the subject list has loaded, so the preview can flag unknown codes; if it fails to load, the server check still applies.
  return <ImportWizard open={open && !subjects.isPending} onOpenChange={next => { if (!next) setPassword(''); onOpenChange(next); }} title="Import teachers" templateUrl="/templates/teachers.csv"
    columns={teacherCsvColumns} schema={schema} run={run} maxRows={maxTeacherRows} ready={checked.success} rejectedLabel="Rows rejected"
    hint="subject_codes holds one or more subject codes separated by semicolons. Existing teachers are kept and only gain assignments; none are removed."
    onDone={() => { void queryClient.invalidateQueries({ queryKey: ['admin-users'] }); void queryClient.invalidateQueries({ queryKey: ['teacher-subjects'] }); }}
    fields={<div>
      <PasswordField label="Temporary password" id="teacher-import-password" name="password" autoComplete="new-password" required minLength={10} maxLength={72}
        value={password} onChange={event => setPassword(event.target.value)} aria-describedby="teacher-import-password-help" />
      <p id="teacher-import-password-help" className={`-mt-3 text-xs ${password && !checked.success ? 'text-danger' : 'text-muted-foreground'}`}>
        {password && !checked.success ? checked.error.issues[0]?.message : 'Required, at least 10 characters. Given to new accounts only; each teacher must change it at first sign-in.'}
      </p>
    </div>} />;
}
