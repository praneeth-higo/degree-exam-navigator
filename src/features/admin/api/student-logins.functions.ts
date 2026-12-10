import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { studentLoginsSchema } from './master-schema';
import type { LoginResult, LoginRunOutcome } from './student-login-types';

const maxPerCall = 200;
const batchSize = 5;

/** Gives every active student without a login one: links an existing student account or creates a new one. Admin only. */
export const createStudentLogins = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => studentLoginsSchema.parse(input))
  .handler(async ({ data, context }): Promise<LoginRunOutcome> => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc('is_admin');
    if (roleError || !isAdmin) throw new Error('Administrator access required.');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { provisionStudentLogin } = await import('./student-logins.server');
    const pending = await supabaseAdmin.from('students').select('id, roll_no, email').is('user_id', null).eq('is_active', true).order('roll_no').limit(maxPerCall);
    if (pending.error) throw new Error('Could not load students without a login. Please try again.');
    const results: LoginResult[] = [];
    for (let start = 0; start < pending.data.length; start += batchSize) {
      results.push(...await Promise.all(pending.data.slice(start, start + batchSize).map(student => provisionStudentLogin(supabaseAdmin, context.userId, student, data.password))));
    }
    const { count } = await supabaseAdmin.from('students').select('id', { count: 'exact', head: true }).is('user_id', null).eq('is_active', true);
    return { results, remaining: count ?? 0 };
  });
