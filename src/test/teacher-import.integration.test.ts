// Runs against Cloud using temporary fake accounts and records; never logs credentials.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Database } from '@/integrations/supabase/types';
import { runTeacherImport } from '@/features/admin/api/teacher-import.server';

const url = process.env['SUPABASE_URL'];
const secret = process.env['SUPABASE_SERVICE_ROLE_KEY'];
const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
type Client = SupabaseClient<Database>;
function client(credential: string): Client {
  if (!url) throw new Error('Cloud URL unavailable');
  return createClient<Database>(url, credential, { auth: { persistSession: false, autoRefreshToken: false, storageKey: `teacher-import-test-${crypto.randomUUID()}` }, global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers);
    if (headers.get('Authorization') === `Bearer ${credential}` && credential.startsWith('sb_')) headers.delete('Authorization');
    headers.set('apikey', credential); return fetch(input, { ...init, headers });
  } } });
}
const tag = crypto.randomUUID().slice(0, 8).toUpperCase(); const low = tag.toLowerCase();
const codes = { a: `TA${tag}`, b: `TB${tag}`, c: `TC${tag}` };
const emails = { admin: `ti-admin-${low}@example.invalid`, existing: `ti-teacher-${low}@example.invalid`, student: `ti-student-${low}@example.invalid`, fresh: `ti-fresh-${low}@example.invalid`, ghost: `ti-ghost-${low}@example.invalid` };
const password = `Temp-${crypto.randomUUID()}`;
const ids: Record<'admin' | 'existing' | 'student', string> = { admin: '', existing: '', student: '' };
let service: Client; let freshId = '';
const userByEmail = async (email: string) => (await service.from('profiles').select('id, full_name, must_change_password').eq('email', email).maybeSingle()).data;
const assignmentsOf = async (teacherId: string) => (await service.from('teacher_subjects').select('subjects(code)').eq('teacher_id', teacherId)).data?.map(entry => entry.subjects?.code).sort() ?? [];
const rows = () => [
  { row: 2, full_name: 'Import fresh', email: emails.fresh.toUpperCase(), subject_codes: [codes.a, codes.b.toLowerCase()] },
  { row: 3, full_name: 'Import existing', email: emails.existing, subject_codes: [codes.c] },
  { row: 4, full_name: 'Import student', email: emails.student, subject_codes: [codes.a] },
  { row: 5, full_name: 'Import ghost', email: emails.ghost, subject_codes: [codes.a, `ZZ${tag}`] },
  { row: 6, full_name: '', email: 'not-an-email', subject_codes: [codes.a] },
  { row: 7, full_name: 'Import fresh again', email: emails.fresh, subject_codes: [codes.c] },
];

describe.skipIf(!url || !secret || !key)('Live teacher import', () => {
  beforeAll(async () => {
    if (!secret) throw new Error('Cloud credentials unavailable');
    service = client(secret);
    for (const who of ['admin', 'existing', 'student'] as const) {
      const { data, error } = await service.auth.admin.createUser({ email: emails[who], password: `Test-${crypto.randomUUID()}`, email_confirm: true });
      if (error || !data.user) throw new Error('Could not create test fixture');
      ids[who] = data.user.id;
      if (who !== 'student') await service.from('user_roles').update({ role: who === 'admin' ? 'admin' : 'teacher' }).eq('user_id', data.user.id);
    }
    const { data: program } = await service.from('programs').insert({ code: `TP${tag}`, name: `Teacher import test ${tag}` }).select('id').single();
    if (!program) throw new Error('Could not create test programme');
    const subjects = await service.from('subjects').insert(Object.values(codes).map(code => ({ code, name: `Import test ${code}`, program_id: program.id, semester: 1 })));
    if (subjects.error) throw new Error('Could not create test subjects');
  }, 60000);
  afterAll(async () => {
    for (const id of [ids.existing, freshId]) if (id) await service.from('teacher_subjects').delete().eq('teacher_id', id);
    await service.from('subjects').delete().like('code', `T_${tag}`);
    await service.from('programs').delete().eq('code', `TP${tag}`);
    for (const id of [...Object.values(ids), freshId]) if (id) await service.auth.admin.deleteUser(id);
  }, 60000);

  it('creates nothing when the caller is not an administrator', async () => {
    const outcome = await runTeacherImport(service, ids.existing, { password, rows: rows() });
    expect(outcome).toMatchObject({ created: 0, matched: 0, assignments: 0, rejected: 6 });
    expect(await userByEmail(emails.fresh)).toBeNull();
    const signedOut = await client(key ?? '').rpc('check_teacher_import_row', { _actor_id: ids.admin, _email: emails.fresh, _subject_codes: [codes.a] });
    expect(signedOut.error).not.toBeNull();
  }, 60000);

  it('creates, matches and rejects rows, and records the import', async () => {
    const outcome = await runTeacherImport(service, ids.admin, { password, rows: rows() });
    expect(outcome.results.map(entry => [entry.row, entry.status])).toEqual([[2, 'created'], [3, 'assigned'], [4, 'rejected'], [5, 'rejected'], [6, 'rejected'], [7, 'rejected']]);
    expect(outcome).toMatchObject({ created: 1, matched: 1, assignments: 3, rejected: 4 });
    expect(outcome.results[2]?.message).toBe('Email belongs to a non-teacher account.');
    expect(outcome.results[3]?.message).toContain(`ZZ${tag}`);
    const fresh = await userByEmail(emails.fresh);
    freshId = fresh?.id ?? '';
    expect(fresh).toMatchObject({ full_name: 'Import fresh', must_change_password: true });
    expect((await service.from('user_roles').select('role').eq('user_id', freshId).single()).data?.role).toBe('teacher');
    expect(await assignmentsOf(freshId)).toEqual([codes.a, codes.b]);
    // Existing teacher: kept, empty name filled, assignment added. Student and unknown-code rows: nothing created or assigned.
    expect(await userByEmail(emails.existing)).toMatchObject({ full_name: 'Import existing', must_change_password: false });
    expect(await assignmentsOf(ids.existing)).toEqual([codes.c]);
    expect(await assignmentsOf(ids.student)).toEqual([]);
    expect((await service.from('user_roles').select('role').eq('user_id', ids.student).single()).data?.role).toBe('student');
    expect(await userByEmail(emails.ghost)).toBeNull();
    const audit = async (action: string, column: 'entity_id' | 'actor_id', value: string) => (await service.from('audit_log').select('actor_id').eq('action', action).eq(column, value)).data;
    expect(await audit('user_created', 'entity_id', freshId)).toEqual([{ actor_id: ids.admin }]);
    expect(await audit('teachers_imported', 'actor_id', ids.admin)).toHaveLength(1);
    expect(await audit('evaluator_assigned', 'actor_id', ids.admin)).toHaveLength(3);
  }, 90000);

  it('adds nothing and removes nothing when the same file is imported again', async () => {
    await service.from('profiles').update({ full_name: 'Renamed by hand' }).eq('id', ids.existing);
    const outcome = await runTeacherImport(service, ids.admin, { password, rows: rows().slice(0, 2) });
    expect(outcome.results.map(entry => entry.status)).toEqual(['skipped', 'skipped']);
    expect(outcome).toMatchObject({ created: 0, matched: 2, assignments: 0, rejected: 0 });
    expect(await assignmentsOf(freshId)).toEqual([codes.a, codes.b]);
    expect((await userByEmail(emails.existing))?.full_name).toBe('Renamed by hand');
  }, 60000);
});
