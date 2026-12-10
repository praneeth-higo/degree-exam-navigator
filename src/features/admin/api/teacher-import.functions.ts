import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { teacherImportInput, type TeacherImportOutcome } from './teacher-import-schema';

/** Imports teachers with their subject assignments. The session is verified and must belong to an admin before the privileged client loads. */
export const importTeachers = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => teacherImportInput.parse(input))
  .handler(async ({ data, context }): Promise<TeacherImportOutcome> => {
    const { data: isAdmin, error } = await context.supabase.rpc('is_admin');
    if (error || !isAdmin) throw new Error('Administrator access required.');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { runTeacherImport } = await import('./teacher-import.server');
    return runTeacherImport(supabaseAdmin, context.userId, data);
  });
