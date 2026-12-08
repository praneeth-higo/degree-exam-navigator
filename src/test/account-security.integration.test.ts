// Runs against Cloud using temporary fake accounts; never logs credentials.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Database } from '@/integrations/supabase/types';
const url = process.env['SUPABASE_URL'];
const secret = process.env['SUPABASE_SERVICE_ROLE_KEY'];
const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
function client(credential: string) {
  if (!url) throw new Error('Cloud URL unavailable');
  return createClient<Database>(url, credential, { auth: { persistSession: false, autoRefreshToken: false, storageKey: `security-test-${crypto.randomUUID()}` }, global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers);
    if (headers.get('Authorization') === `Bearer ${credential}` && credential.startsWith('sb_')) headers.delete('Authorization');
    headers.set('apikey', credential); return fetch(input, { ...init, headers });
  } } });
}
const ids: string[] = [];
let admin: SupabaseClient<Database>;
let student: SupabaseClient<Database>;
let teacher: SupabaseClient<Database>;
let anonymous: SupabaseClient<Database>;
describe.skipIf(!url || !secret || !key)('Live Phase 1 account security', () => {
  beforeAll(async () => {
    if (!secret || !key) throw new Error('Cloud credentials unavailable');
    admin = client(secret); anonymous = client(key);
    for (const role of ['student', 'teacher'] as const) {
      const email = `security-${role}-${crypto.randomUUID()}@example.invalid`;
      const password = `Test-${crypto.randomUUID()}`;
      const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
      if (error || !data.user) throw new Error('Could not create test fixture');
      ids.push(data.user.id);
      if (role === 'teacher') await admin.from('user_roles').update({ role }).eq('user_id', data.user.id);
      const signedIn = client(key);
      const result = await signedIn.auth.signInWithPassword({ email, password });
      if (result.error) throw new Error('Could not sign in test fixture');
      if (role === 'student') student = signedIn; else teacher = signedIn;
    }
  }, 30000);
  afterAll(async () => { for (const id of ids) await admin.auth.admin.deleteUser(id); });
  it('creates a matching student profile and role on account creation', async () => {
    const profile = await student.from('profiles').select('*').single();
    const role = await student.from('user_roles').select('role').single();
    expect(profile.data?.is_active).toBe(true); expect(role.data?.role).toBe('student');
  });
  it('prevents students reading other profiles', async () => {
    const other = ids[1]; if (!other) throw new Error('Missing teacher fixture');
    const result = await student.from('profiles').select('*').eq('id', other);
    expect(result.error).toBeNull(); expect(result.data).toEqual([]);
  });
  it('prevents clients changing their own role', async () => {
    const id = ids[0]; if (!id) throw new Error('Missing student fixture');
    const result = await student.from('user_roles').update({ role: 'admin' }).eq('user_id', id);
    expect(result.error).not.toBeNull();
    expect((await student.from('user_roles').select('role').single()).data?.role).toBe('student');
  });
  it('allows only full-name edits from profile clients', async () => {
    const id = ids[0]; if (!id) throw new Error('Missing student fixture');
    expect((await student.from('profiles').update({ full_name: 'Updated test student' }).eq('id', id)).error).toBeNull();
    expect((await student.from('profiles').update({ is_active: false }).eq('id', id)).error).not.toBeNull();
    expect((await student.from('profiles').update({ email: 'changed@example.invalid' }).eq('id', id)).error).not.toBeNull();
    expect((await student.from('profiles').update({ must_change_password: false }).eq('id', id)).error).not.toBeNull();
  });
  it('denies teacher and student access to privileged account functions', async () => {
    for (const account of [teacher, student]) {
      const id = ids[0]; if (!id) throw new Error('Missing fixture');
      expect((await account.rpc('is_admin')).data).toBe(false);
      expect((await account.rpc('set_account_status', { _actor_id: id, _user_id: id, _active: false })).error).not.toBeNull();
      expect((await account.rpc('complete_password_change', { _user_id: id })).error).not.toBeNull();
    }
  });
  it('denies anonymous reads on all three tables', async () => {
    for (const table of ['profiles', 'user_roles', 'audit_log'] as const) expect((await anonymous.from(table).select('*')).error).not.toBeNull();
  });
  it('hides audit records from students and teachers', async () => {
    for (const account of [student, teacher]) expect((await account.from('audit_log').select('*')).data).toEqual([]);
  });
});
