// Runs against Cloud using temporary fake accounts and records; never logs credentials.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Database } from '@/integrations/supabase/types';

const url = process.env['SUPABASE_URL'];
const secret = process.env['SUPABASE_SERVICE_ROLE_KEY'];
const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
type Client = SupabaseClient<Database>;
function client(credential: string): Client {
  if (!url) throw new Error('Cloud URL unavailable');
  return createClient<Database>(url, credential, { auth: { persistSession: false, autoRefreshToken: false, storageKey: `phase43-test-${crypto.randomUUID()}` }, global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers);
    if (headers.get('Authorization') === `Bearer ${credential}` && credential.startsWith('sb_')) headers.delete('Authorization');
    headers.set('apikey', credential); return fetch(input, { ...init, headers });
  } } });
}
const tag = crypto.randomUUID().slice(0, 8).toUpperCase();
const program = `GP${tag}`; const codes = [`GA${tag}`, `GB${tag}`, `GC${tag}`] as const; const rolls = [`G1${tag}`, `G2${tag}`];
type Who = 'admin' | 'teacher' | 'studentA' | 'studentB';
const users: Record<Who, { id: string; api: Client }> = {} as never;
let service: Client; let cycleId = ''; let draftId = ''; let assessmentId = ''; let e1 = ''; let e2 = ''; let e3 = ''; let e4 = ''; let r1 = ''; let r2 = '';
type Json = Record<string, unknown>;
const rows = (data: unknown) => ((data as Json)['registrations'] as Json[]);

describe.skipIf(!url || !secret || !key)('Live Phase 4.3 registration and demo payment', () => {
  beforeAll(async () => {
    if (!secret || !key) throw new Error('Cloud credentials unavailable');
    service = client(secret);
    for (const who of ['admin', 'teacher', 'studentA', 'studentB'] as const) {
      const email = `phase43-${who.toLowerCase()}-${crypto.randomUUID()}@example.invalid`; const password = `Test-${crypto.randomUUID()}`;
      const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
      if (error || !data.user) throw new Error('Could not create test fixture');
      if (who === 'admin' || who === 'teacher') await service.from('user_roles').update({ role: who }).eq('user_id', data.user.id);
      const api = client(key);
      if ((await api.auth.signInWithPassword({ email, password })).error) throw new Error('Could not sign in test fixture');
      users[who] = { id: data.user.id, api };
    }
    const admin = users.admin.api;
    const programId = (await admin.from('programs').insert({ code: program, name: 'Registration test programme' }).select('id').single()).data?.id ?? '';
    const subjects = await admin.from('subjects').insert(codes.map((code, index) => ({ code, name: `Registration subject ${index + 1}`, program_id: programId, semester: index === 2 ? 2 : 1 }))).select('id, code');
    const subjectId = (code: string) => subjects.data?.find(row => row.code === code)?.id ?? '';
    await admin.from('students').insert([users.studentA.id, users.studentB.id].map((user_id, index) => ({ roll_no: rolls[index] ?? '', full_name: `Registration student ${index + 1}`, email: `${(rolls[index] ?? '').toLowerCase()}@example.invalid`, program_id: programId, semester: 1, user_id })));
    cycleId = (await admin.from('exam_cycles').insert({ name: `Registration cycle ${tag}`, status: 'active' }).select('id').single()).data?.id ?? '';
    draftId = (await admin.from('exam_cycles').insert({ name: `Registration draft ${tag}`, status: 'draft' }).select('id').single()).data?.id ?? '';
    assessmentId = (await admin.from('assessments').insert({ cycle_id: cycleId, name: `Mid ${tag}`, kind: 'mid', max_marks: 50 }).select('id').single()).data?.id ?? '';
    const draftAssessment = (await admin.from('assessments').insert({ cycle_id: draftId, name: 'Mid 1', kind: 'mid', max_marks: 50 }).select('id').single()).data?.id ?? '';
    const exam = async (assessment_id: string, code: string, fee?: number) => (await admin.from('exams').insert({ assessment_id, subject_id: subjectId(code), exam_date: '2027-02-15', start_time: '10:00', end_time: '12:00', max_marks: 50, ...(fee === undefined ? {} : { fee_amount: fee }) }).select('id').single()).data?.id ?? '';
    e1 = await exam(assessmentId, codes[0]); e2 = await exam(assessmentId, codes[1], 750.5); e3 = await exam(assessmentId, codes[2]); e4 = await exam(draftAssessment, codes[0]);
    if (!e1 || !e2 || !e3 || !e4) throw new Error('Could not create test exams');
  }, 90000);
  afterAll(async () => {
    await service.from('exam_cycles').delete().in('id', [cycleId, draftId]);
    await service.from('students').delete().in('roll_no', rolls);
    await service.from('subjects').delete().in('code', [...codes]);
    await service.from('programs').delete().eq('code', program);
    for (const user of Object.values(users)) await service.auth.admin.deleteUser(user.id);
  }, 90000);

  it('lists only active-cycle exams of the student\'s programme and semester, with the fee, to students only', async () => {
    const list = await users.studentA.api.rpc('list_registerable_exams');
    const mine = (list.data ?? []).filter(row => [e1, e2, e3, e4].includes(row.exam_id));
    expect(mine.map(row => row.exam_id).sort()).toEqual([e1, e2].sort());
    expect(mine.find(row => row.exam_id === e1)).toMatchObject({ fee_amount: 500, registration_status: null, subject_code: codes[0] });
    expect(mine.find(row => row.exam_id === e2)?.fee_amount).toBe(750.5);
    expect((await users.teacher.api.rpc('list_registerable_exams')).error).not.toBeNull();
    expect((await users.admin.api.from('exams').update({ fee_amount: -1 }).eq('id', e1)).error).not.toBeNull();
  }, 30000);

  it('rejects the whole registration when any exam is not eligible, and skips exams already registered', async () => {
    const api = users.studentA.api;
    expect((await api.rpc('register_for_exams', { _exam_ids: [e1, e3] })).error?.message).toContain('not open for registration');
    expect((await api.rpc('register_for_exams', { _exam_ids: [e4] })).error).not.toBeNull();
    expect((await users.teacher.api.rpc('register_for_exams', { _exam_ids: [e1] })).error).not.toBeNull();
    expect((await service.from('exam_registrations').select('id').in('exam_id', [e1, e2, e3, e4])).data).toEqual([]);
    const first = await api.rpc('register_for_exams', { _exam_ids: [e1] });
    expect(first.data).toMatchObject({ total: 500 }); expect(rows(first.data)).toHaveLength(1);
    r1 = String(rows(first.data)[0]?.['registration_id']);
    const second = await api.rpc('register_for_exams', { _exam_ids: [e1, e2] });
    expect(second.data).toMatchObject({ total: 750.5 }); expect(rows(second.data).map(row => row['exam_id'])).toEqual([e2]);
    r2 = String(rows(second.data)[0]?.['registration_id']);
    const stored = await api.from('exam_registrations').select('status, fee_amount').order('fee_amount');
    expect(stored.data).toEqual([{ status: 'pending_payment', fee_amount: 500 }, { status: 'pending_payment', fee_amount: 750.5 }]);
  }, 30000);

  it('lets a student read only their own rows, admin read all, and nobody write directly', async () => {
    expect((await users.studentB.api.from('exam_registrations').select('id')).data).toEqual([]);
    expect((await users.teacher.api.from('exam_registrations').select('id')).data).toEqual([]);
    expect((await users.admin.api.from('exam_registrations').select('id').in('id', [r1, r2])).data).toHaveLength(2);
    const student = (await service.from('students').select('id').eq('roll_no', rolls[0] ?? '').single()).data?.id ?? '';
    for (const api of [users.studentA.api, users.admin.api]) {
      expect((await api.from('exam_registrations').insert({ student_id: student, exam_id: e3, fee_amount: 0 })).error).not.toBeNull();
      expect((await api.from('exam_registrations').update({ status: 'paid', paid_at: new Date().toISOString() }).eq('id', r1)).error).not.toBeNull();
      expect((await api.from('exam_registrations').delete().eq('id', r1)).error).not.toBeNull();
      expect((await api.from('payments').insert({ student_id: student, amount: 1, reference: `MOCK-${tag}` })).error).not.toBeNull();
    }
  }, 30000);

  it('pays the snapshot fee added up by the database, once, and only for the caller\'s pending registrations', async () => {
    const api = users.studentA.api;
    expect((await users.admin.api.from('exams').update({ fee_amount: 900 }).eq('id', e1)).error).toBeNull();
    expect((await users.studentB.api.rpc('mock_pay', { _registration_ids: [r1] })).error?.message).toContain('not awaiting payment');
    const paid = await api.rpc('mock_pay', { _registration_ids: [r1] });
    expect(paid.error).toBeNull();
    const payment = paid.data as Json;
    expect(payment['amount']).toBe(500); expect(String(payment['reference'])).toMatch(/^MOCK-[A-Z0-9]{8}$/);
    expect((await api.from('exam_registrations').select('status, payment_id').eq('id', r1).single()).data).toEqual({ status: 'paid', payment_id: payment['payment_id'] });
    expect((await api.rpc('mock_pay', { _registration_ids: [r1] })).error).not.toBeNull();
    expect((await api.rpc('mock_pay', { _registration_ids: [r1, r2] })).error).not.toBeNull();
    const double = await Promise.all([api.rpc('mock_pay', { _registration_ids: [r2] }), api.rpc('mock_pay', { _registration_ids: [r2] })]);
    expect(double.filter(result => !result.error)).toHaveLength(1);
    const payments = await api.from('payments').select('amount, status, method').order('amount');
    expect(payments.data).toEqual([{ amount: 500, status: 'success', method: 'mock' }, { amount: 750.5, status: 'success', method: 'mock' }]);
    expect((await users.studentB.api.from('payments').select('id')).data).toEqual([]);
    const audit = await service.from('audit_log').select('action').eq('actor_id', users.studentA.id);
    expect((audit.data ?? []).map(row => row.action).sort()).toEqual(['exams_registered', 'exams_registered', 'mock_payment', 'mock_payment']);
  }, 30000);

  it('keeps the fee when the schedule import has no fee and applies a valid one', async () => {
    const admin = users.admin.api;
    const row = (fee?: string) => ({ row: 2, assessment: `Mid ${tag}`, subject_code: codes[0], exam_date: '2027-02-16', start_time: '10:00', end_time: '12:00', venue: 'Hall', max_marks: '50', ...(fee === undefined ? {} : { fee }) });
    const fee = async () => (await service.from('exams').select('fee_amount').eq('id', e1).single()).data?.fee_amount;
    await admin.rpc('import_schedule', { _assessment_id: assessmentId, _rows: [row()] }); expect(await fee()).toBe(900);
    await admin.rpc('import_schedule', { _assessment_id: assessmentId, _rows: [row('')] }); expect(await fee()).toBe(900);
    await admin.rpc('import_schedule', { _assessment_id: assessmentId, _rows: [row('650')] }); expect(await fee()).toBe(650);
    const bad = await admin.rpc('import_schedule', { _assessment_id: assessmentId, _rows: [row('-5')] });
    expect(((bad.data as Json)['rejected'] as Json[])[0]?.['reason']).toContain('Fee'); expect(await fee()).toBe(650);
  }, 30000);
});
