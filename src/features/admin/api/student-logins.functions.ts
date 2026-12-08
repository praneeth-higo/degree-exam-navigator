import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { studentLoginsSchema } from './master-schema';

const maxPerCall = 200;
const batchSize = 5;
export interface LoginResult { roll_no: string; ok: boolean; message: string }

/** Creates sign-in accounts for active students that have none; the caller must be an admin. */
export const createStudentLogins = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => studentLoginsSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc('is_admin');
    if (roleError || !isAdmin) throw new Error('Administrator access required.');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const pending = await supabaseAdmin.from('students').select('id, roll_no, email').is('user_id', null).eq('is_active', true).order('roll_no').limit(maxPerCall);
    if (pending.error) throw new Error('Could not load students without a login. Please try again.');
    const results: LoginResult[] = [];
    for (let start = 0; start < pending.data.length; start += batchSize) {
      results.push(...await Promise.all(pending.data.slice(start, start + batchSize).map(async (student): Promise<LoginResult> => {
        const { data: created, error } = await supabaseAdmin.auth.admin.createUser({ email: student.email, password: data.password, email_confirm: true });
        if (error || !created.user) return { roll_no: student.roll_no, ok: false, message: error?.code === 'email_exists' ? 'An account with this email already exists.' : 'Could not create the login. Check the email and password.' };
        const { error: linkError } = await supabaseAdmin.rpc('link_student_login', { _actor_id: context.userId, _student_id: student.id, _user_id: created.user.id });
        if (linkError) {
          await supabaseAdmin.auth.admin.deleteUser(created.user.id);
          return { roll_no: student.roll_no, ok: false, message: 'Could not link the login to the student. No login was created.' };
        }
        return { roll_no: student.roll_no, ok: true, message: 'Login created.' };
      })));
    }
    const { count } = await supabaseAdmin.from('students').select('id', { count: 'exact', head: true }).is('user_id', null).eq('is_active', true);
    return { results, remaining: count ?? 0 };
  });
