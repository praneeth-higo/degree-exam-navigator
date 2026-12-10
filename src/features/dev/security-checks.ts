// TODO remove before launch: development-only access self-check.
import { supabase } from '@/integrations/supabase/client';
import type { PortalRole } from '@/lib/portal-types';

export interface CheckResult { label: string; outcome: 'PASS' | 'FAIL' | 'SKIPPED'; detail: string }
const nobody = '00000000-0000-0000-0000-000000000000';
const result = (label: string, pass: boolean, detail: string): CheckResult => ({ label, outcome: pass ? 'PASS' : 'FAIL', detail });
const skipped = (label: string): CheckResult => ({ label, outcome: 'SKIPPED', detail: 'Paste a file path above to run this check.' });

async function signedUrlWorks(path: string) {
  const { data, error } = await supabase.storage.from('answer-scripts').createSignedUrl(path, 300);
  return !error && Boolean(data?.signedUrl);
}
async function registerRefused(label: string) {
  const { error } = await supabase.rpc('register_script', { _exam_id: nobody, _roll_no: 'X', _file_path: 'x', _file_size: 1 });
  return result(label, error?.message === 'Administrator access required', error ? `Refused: ${error.message}` : 'The call was accepted.');
}
async function roleChangeRefused(userId: string, role: PortalRole) {
  const attempt = await supabase.from('user_roles').update({ role: 'admin' }).eq('user_id', userId).select('role');
  const after = await supabase.from('user_roles').select('role').eq('user_id', userId).single();
  const unchanged = after.data?.role === role && (attempt.data ?? []).length === 0;
  return result('Changing my own role fails', unchanged, unchanged ? `Refused; role is still ${role}.` : `Role is now ${after.data?.role ?? 'unknown'}.`);
}
async function studentsVisible(userId: string, expectOwnOnly: boolean) {
  const { data, error } = await supabase.from('students').select('user_id');
  const rows = data ?? [];
  if (expectOwnOnly) return result('Students table shows only my own record', !error && rows.length <= 1 && rows.every(row => row.user_id === userId), `${rows.length} row(s) visible.`);
  return result('Students table shows no records', !error && rows.length === 0, `${rows.length} row(s) visible.`);
}
async function teacherScripts(userId: string) {
  const [scripts, mine] = await Promise.all([supabase.from('answer_scripts').select('exam_id'), supabase.from('teacher_subjects').select('subject_id').eq('teacher_id', userId)]);
  const examIds = [...new Set((scripts.data ?? []).map(row => row.exam_id))];
  const exams = examIds.length ? await supabase.from('exams').select('id, subject_id').in('id', examIds) : { data: [] };
  const assigned = new Set((mine.data ?? []).map(row => row.subject_id));
  const outside = (exams.data ?? []).filter(exam => !assigned.has(exam.subject_id)).length;
  return result('Answer scripts show only my assigned subjects', !scripts.error && outside === 0 && (exams.data ?? []).length === examIds.length,
    `${scripts.data?.length ?? 0} script(s) visible across ${examIds.length} exam(s); ${outside} outside my subjects.`);
}
async function canRead(label: string, table: 'answer_scripts' | 'students' | 'teacher_subjects') {
  const { count, error } = await supabase.from(table).select('id', { count: 'exact', head: true });
  return result(label, !error, error ? 'Refused.' : `${count ?? 0} row(s) readable.`);
}

/** Runs the fixed checks for the signed-in role against the live access rules. */
export async function runSecurityChecks(role: PortalRole, userId: string, pastedPath: string): Promise<CheckResult[]> {
  const path = pastedPath.trim();
  if (role === 'admin') {
    const register = await supabase.rpc('register_script', { _exam_id: nobody, _roll_no: 'X', _file_path: 'x', _file_size: 1 });
    return [
      await canRead('Can read answer scripts', 'answer_scripts'), await canRead('Can read students', 'students'), await canRead('Can read evaluator assignments', 'teacher_subjects'),
      path ? result('Can create a link for the pasted file', await signedUrlWorks(path), 'A link is expected for any stored script.') : skipped('Can create a link for the pasted file'),
      result('Can call register_script', register.error?.message === 'Exam not found', `Reached the routine: ${register.error?.message ?? 'accepted'}.`),
    ];
  }
  const link = role === 'student' ? 'A link for the pasted file is refused' : 'A link for a pasted file of a subject not assigned to me is refused';
  const linkCheck = path ? result(link, !(await signedUrlWorks(path)), 'No link is expected.') : skipped(link);
  if (role === 'student') {
    const scripts = await supabase.from('answer_scripts').select('id');
    return [
      result('Answer scripts show no records', !scripts.error && (scripts.data ?? []).length === 0, `${scripts.data?.length ?? 0} row(s) visible.`),
      await studentsVisible(userId, true), linkCheck, await registerRefused('Calling register_script fails'), await roleChangeRefused(userId, role),
    ];
  }
  return [await teacherScripts(userId), linkCheck, await registerRefused('Calling register_script fails'), await studentsVisible(userId, false), await roleChangeRefused(userId, role)];
}
