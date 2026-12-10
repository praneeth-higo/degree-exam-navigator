import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import type { LoginResult } from './student-login-types';

export interface PendingStudent { id: string; roll_no: string; email: string }
const skipReasons: Record<string, string> = {
  non_student: 'Email belongs to a non-student account.',
  already_linked: 'The account with this email is already linked to another student.',
};

/** Links the student to an existing student account for their email, or creates a new login when none exists. */
export async function provisionStudentLogin(admin: SupabaseClient<Database>, actorId: string, student: PendingStudent, password: string): Promise<LoginResult> {
  const result = (status: LoginResult['status'], message: string): LoginResult => ({ roll_no: student.roll_no, status, message });
  const existing = await admin.rpc('link_existing_student_login', { _actor_id: actorId, _student_id: student.id });
  if (existing.error) return result('skipped', 'Could not check for an existing account. Please try again.');
  if (existing.data === 'linked') return result('linked', 'Linked to the existing student account. Password unchanged.');
  if (existing.data !== 'not_found') return result('skipped', skipReasons[existing.data] ?? 'Could not link the existing account.');

  const { data: created, error } = await admin.auth.admin.createUser({ email: student.email, password, email_confirm: true });
  if (error || !created.user) {
    if (error?.code === 'email_exists') return result('skipped', 'An account with this email already exists. Run this again to link it.');
    if (error?.code === 'weak_password') return result('skipped', 'The temporary password is too common or weak. Choose a different one.');
    return result('skipped', 'Could not create the login. Check the email and password.');
  }
  const { error: linkError } = await admin.rpc('link_student_login', { _actor_id: actorId, _student_id: student.id, _user_id: created.user.id });
  if (linkError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return result('skipped', 'Could not link the login to the student. No login was created.');
  }
  return result('created', 'Login created with the temporary password.');
}
