import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database } from '@/integrations/supabase/types';
import { teacherRowSchema, type TeacherImportInput, type TeacherImportOutcome, type TeacherRowResult } from './teacher-import-schema';

type Admin = SupabaseClient<Database>;
type RawRow = TeacherImportInput['rows'][number];
const batchSize = 5;
const checkSchema = z.object({ status: z.enum(['unknown_codes', 'not_found', 'non_teacher', 'teacher']), unknown: z.array(z.string()).optional(), user_id: z.uuid().optional() });
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** One row: re-validate, let the database judge the codes and the account, create the teacher if new, then add assignments. */
export async function importTeacherRow(admin: Admin, actorId: string, raw: RawRow, password: string): Promise<TeacherRowResult> {
  const parsed = teacherRowSchema.safeParse(raw);
  const email = parsed.success ? parsed.data.email : raw.email.trim().toLowerCase();
  const result = (status: TeacherRowResult['status'], message: string, added = 0): TeacherRowResult => ({ row: raw.row, email, status, message, added });
  if (!parsed.success) return result('rejected', parsed.error.issues.map(issue => issue.message).join(' '));
  const row = parsed.data;

  const check = await admin.rpc('check_teacher_import_row', { _actor_id: actorId, _email: row.email, _subject_codes: row.subject_codes });
  const state = checkSchema.safeParse(check.data);
  if (check.error || !state.success) return result('rejected', 'Could not check this row. Please try again.');
  if (state.data.status === 'unknown_codes') return result('rejected', `Unknown subject code: ${(state.data.unknown ?? []).join(', ')}. Nothing was created for this row.`);
  if (state.data.status === 'non_teacher') return result('rejected', 'Email belongs to a non-teacher account.');

  let teacherId = state.data.user_id;
  const isNew = state.data.status === 'not_found';
  if (isNew) {
    const { data: created, error } = await admin.auth.admin.createUser({ email: row.email, password, email_confirm: true });
    if (error || !created.user) {
      if (error?.code === 'email_exists') return result('rejected', 'An account with this email already exists. Import the file again.');
      if (error?.code === 'weak_password') return result('rejected', 'The temporary password is too common or weak. Choose a different one.');
      return result('rejected', 'Could not create the account. Check the email and password.');
    }
    teacherId = created.user.id;
    const configured = await admin.rpc('configure_created_account', { _actor_id: actorId, _user_id: teacherId, _full_name: row.full_name, _role: 'teacher' });
    if (configured.error) {
      await admin.auth.admin.deleteUser(teacherId);
      return result('rejected', 'Could not finish account setup. No account was created.');
    }
  }
  if (!teacherId) return result('rejected', 'Could not check this row. Please try again.');
  const assigned = await admin.rpc('assign_imported_teacher', { _actor_id: actorId, _teacher_id: teacherId, _full_name: row.full_name, _subject_codes: row.subject_codes });
  if (assigned.error) return isNew ? result('created', 'Account created, but the subjects could not be assigned. Import the file again.') : result('rejected', 'Could not add the assignments. Please try again.');
  const added = assigned.data;
  if (isNew) return result('created', `Account created with the temporary password; ${plural(added, 'subject')} assigned.`, added);
  if (added > 0) return result('assigned', `Existing teacher kept; ${plural(added, 'assignment')} added.`, added);
  return result('skipped', 'Existing teacher already has these subjects. Nothing changed.');
}

/** Runs the whole import for a verified admin and writes one audit entry for it. */
export async function runTeacherImport(admin: Admin, actorId: string, input: TeacherImportInput): Promise<TeacherImportOutcome> {
  const seen = new Set<string>();
  const results: TeacherRowResult[] = [];
  const unique: RawRow[] = [];
  for (const row of input.rows) {
    const email = row.email.trim().toLowerCase();
    if (email && seen.has(email)) results.push({ row: row.row, email, status: 'rejected', message: 'This email appears more than once in the file. Only its first row was used.', added: 0 });
    else { seen.add(email); unique.push(row); }
  }
  for (let start = 0; start < unique.length; start += batchSize) {
    results.push(...await Promise.all(unique.slice(start, start + batchSize).map(row => importTeacherRow(admin, actorId, row, input.password))));
  }
  results.sort((a, b) => a.row - b.row);
  const count = (...statuses: TeacherRowResult['status'][]) => results.filter(entry => statuses.includes(entry.status)).length;
  const outcome: TeacherImportOutcome = { results, created: count('created'), matched: count('assigned', 'skipped'), assignments: results.reduce((sum, entry) => sum + entry.added, 0), rejected: count('rejected') };
  const logged = await admin.rpc('log_action', { _actor_id: actorId, _action: 'teachers_imported', _entity: 'profiles', _entity_id: 'import',
    _details: { rows: input.rows.length, created: outcome.created, matched: outcome.matched, assignments_added: outcome.assignments, rejected: outcome.rejected } });
  if (logged.error) console.error('Teacher import audit entry failed');
  return outcome;
}
