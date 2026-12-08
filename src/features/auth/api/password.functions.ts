import { getRequest } from '@tanstack/react-start/server';
import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { passwordSchema } from './password-schema';
export const changePassword = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => passwordSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: verified, error: verifyError } = await context.supabase.auth.getUser();
    if (verifyError || !verified.user) throw new Error('Please sign in again.');
    const { data: profile } = await context.supabase.from('profiles').select('is_active').eq('id', context.userId).single();
    if (!profile?.is_active) throw new Error('Your account is inactive. Contact the examination office.');
    const url = process.env['SUPABASE_URL'];
    const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
    const authorization = getRequest().headers.get('authorization');
    if (!url || !key || !authorization) throw new Error('Please sign in again.');
    // The server client has a verified bearer, not a stored refresh session.
    const response = await fetch(`${url}/auth/v1/user`, { method: 'PUT',
      headers: { apikey: key, Authorization: authorization, 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: data.password, ...(data.current_password ? { current_password: data.current_password } : {}) }),
    });
    if (!response.ok) {
      const failure = await response.json() as { msg?: string; message?: string };
      throw new Error(failure.msg ?? failure.message ?? 'Could not change your password.');
    }
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error: clearError } = await supabaseAdmin.rpc('complete_password_change', { _user_id: context.userId });
    if (clearError) throw new Error('Password changed, but account access could not be restored. Please try again.');
    return { success: true };
  });
