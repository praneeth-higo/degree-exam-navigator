// Runs against Cloud using temporary fake accounts and records; never logs credentials.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Database } from '@/integrations/supabase/types';
import { provisionStudentLogin, type PendingStudent } from '@/features/admin/api/student-logins.server';

const url = process.env['SUPABASE_URL'];
const secret = process.env['SUPABASE_SERVICE_ROLE_KEY'];
const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
type Client = SupabaseClient<Database>;
function client(credential: string): Client {
  if (!url) throw new Error('Cloud URL unavailable');
  return createClient<Database>(url, credential, { auth: { persistSession: false, autoRefreshToken: false, storageKey: `login-link-test-${crypto.randomUUID()}` }, global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers);
    if (headers.get('Authorization') === `Bearer ${credential}` && credential.startsWith('sb_')) headers.delete('Authorization');
    headers.set('apikey', credential); return fetch(input, { ...init, headers });
  } } });
}
const tag = crypto.randomUUID().slice(0, 8).toUpperCase();
const program = `LP${tag}`; const low = tag.toLowerCase();
const emails = { admin: `link-admin-${low}@example.invalid`, teacher: `link-teacher-${low}@example.invalid`, existing: `link-student-${low}@example.invalid`, fresh: `link-fresh-${low}@example.invalid` };
const passwords = { admin: `Test-${crypto.randomUUID()}`, teacher: `Test-${crypto.randomUUID()}`, existing: `Test-${crypto.randomUUID()}`, temporary: `Temp-${crypto.randomUUID()}` };
const ids: Record<'admin' | 'teacher' | 'existing', string> = { admin: '', teacher: '', existing: '' };
const students: Record<'existing' | 'teacher' | 'fresh', PendingStudent> = {} as never;
let service: Client; let createdUserId: string | null = null;
const userIdOf = async (student: PendingStudent) => (await service.from('students').select('user_id').eq('id', student.id).single()).data?.user_id ?? null;

describe.skipIf(!url || !secret || !key)('Live student login linking', () => {
  beforeAll(async () => {
    if (!secret) throw new Error('Cloud credentials unavailable');
    service = client(secret);
    for (const who of ['admin', 'teacher', 'existing'] as const) {
      // Mixed case on purpose: the match with the student record must ignore case.
      const { data, error } = await service.auth.admin.createUser({ email: emails[who].toUpperCase(), password: passwords[who], email_confirm: true });
      if (error || !data.user) throw new Error('Could not create test fixture');
      ids[who] = data.user.id;
      if (who !== 'existing') await service.from('user_roles').update({ role: who }).eq('user_id', data.user.id);
    }
    const { data: programRow } = await service.from('programs').insert({ code: program, name: 'Link test programme' }).select('id').single();
    if (!programRow) throw new Error('Could not create test programme');
    for (const [index, who] of (['existing', 'teacher', 'fresh'] as const).entries()) {
      const { data } = await service.from('students').insert({ roll_no: `L${index}${tag}`, full_name: `Link test ${who}`, email: emails[who], program_id: programRow.id, semester: 1 }).select('id, roll_no, email').single();
      if (!data) throw new Error('Could not create test student');
      students[who] = data;
    }
  }, 60000);
  afterAll(async () => {
    await service.from('students').delete().like('roll_no', `L_${tag}`);
    await service.from('programs').delete().eq('code', program);
    for (const id of [...Object.values(ids), createdUserId]) if (id) await service.auth.admin.deleteUser(id);
  }, 60000);

  it('refuses callers who are not administrators', async () => {
    const asTeacher = await provisionStudentLogin(service, ids.teacher, students.existing, passwords.temporary);
    expect(asTeacher.status).toBe('skipped');
    expect(await userIdOf(students.existing)).toBeNull();
    const signedIn = client(key ?? '');
    expect((await signedIn.auth.signInWithPassword({ email: emails.admin, password: passwords.admin })).error).toBeNull();
    expect((await signedIn.rpc('link_existing_student_login', { _actor_id: ids.admin, _student_id: students.existing.id })).error).not.toBeNull();
    expect(await userIdOf(students.existing)).toBeNull();
  }, 30000);

  it('links an existing student account without creating a user or changing its password', async () => {
    const result = await provisionStudentLogin(service, ids.admin, students.existing, passwords.temporary);
    expect(result).toMatchObject({ roll_no: students.existing.roll_no, status: 'linked' });
    expect(await userIdOf(students.existing)).toBe(ids.existing);
    const profile = await service.from('profiles').select('must_change_password').eq('id', ids.existing).single();
    expect(profile.data?.must_change_password).toBe(false);
    const api = client(key ?? '');
    expect((await api.auth.signInWithPassword({ email: emails.existing, password: passwords.existing })).error).toBeNull();
    expect((await client(key ?? '').auth.signInWithPassword({ email: emails.existing, password: passwords.temporary })).error).not.toBeNull();
    const audit = await service.from('audit_log').select('actor_id').eq('action', 'student_login_linked').eq('entity_id', students.existing.id);
    expect(audit.data).toEqual([{ actor_id: ids.admin }]);
  }, 30000);

  it('skips an email that belongs to a teacher or admin account', async () => {
    const result = await provisionStudentLogin(service, ids.admin, students.teacher, passwords.temporary);
    expect(result).toEqual({ roll_no: students.teacher.roll_no, status: 'skipped', message: 'Email belongs to a non-student account.' });
    expect(await userIdOf(students.teacher)).toBeNull();
    expect((await service.from('user_roles').select('role').eq('user_id', ids.teacher).single()).data?.role).toBe('teacher');
  }, 30000);

  it('creates a login as before when no account exists for the email', async () => {
    const result = await provisionStudentLogin(service, ids.admin, students.fresh, passwords.temporary);
    expect(result).toMatchObject({ roll_no: students.fresh.roll_no, status: 'created' });
    createdUserId = await userIdOf(students.fresh);
    expect(createdUserId).not.toBeNull();
    const profile = await service.from('profiles').select('must_change_password, email').eq('id', createdUserId ?? '').single();
    expect(profile.data).toEqual({ must_change_password: true, email: emails.fresh });
    const audit = await service.from('audit_log').select('id').eq('action', 'student_login_created').eq('entity_id', students.fresh.id);
    expect(audit.data).toHaveLength(1);
  }, 30000);
});
