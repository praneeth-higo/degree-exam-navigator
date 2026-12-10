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
  return createClient<Database>(url, credential, { auth: { persistSession: false, autoRefreshToken: false, storageKey: `phase2-test-${crypto.randomUUID()}` }, global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers);
    if (headers.get('Authorization') === `Bearer ${credential}` && credential.startsWith('sb_')) headers.delete('Authorization');
    headers.set('apikey', credential); return fetch(input, { ...init, headers });
  } } });
}
const tag = crypto.randomUUID().slice(0, 8).toUpperCase();
const program = `TP${tag}`; const subjectA = `TA${tag}`; const subjectB = `TB${tag}`; const roll = `TR${tag}`;
const users: Record<'admin' | 'teacher' | 'student', { id: string; api: Client }> = {} as never;
let service: Client; let anonymous: Client; let cycleId = ''; let assessmentId = ''; const stored: string[] = [];
const subjectRows = [{ code: subjectA, name: 'Test subject A', program_code: program, semester: 1 }, { code: subjectB, name: 'Test subject B', program_code: program, semester: 2 }];
const tables = ['programs', 'subjects', 'students', 'exam_cycles', 'assessments', 'exams', 'question_papers'] as const;

describe.skipIf(!url || !secret || !key)('Live Phase 2 data security and imports', () => {
  beforeAll(async () => {
    if (!secret || !key) throw new Error('Cloud credentials unavailable');
    service = client(secret); anonymous = client(key);
    for (const role of ['admin', 'teacher', 'student'] as const) {
      const email = `phase2-${role}-${crypto.randomUUID()}@example.invalid`; const password = `Test-${crypto.randomUUID()}`;
      const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
      if (error || !data.user) throw new Error('Could not create test fixture');
      if (role !== 'student') await service.from('user_roles').update({ role }).eq('user_id', data.user.id);
      const api = client(key);
      if ((await api.auth.signInWithPassword({ email, password })).error) throw new Error('Could not sign in test fixture');
      users[role] = { id: data.user.id, api };
    }
    expect((await users.admin.api.from('programs').insert({ code: program, name: 'Test programme' })).error).toBeNull();
    const cycle = await users.admin.api.from('exam_cycles').insert({ name: `Test cycle ${tag}` }).select('id').single();
    cycleId = cycle.data?.id ?? '';
    const assessment = await users.admin.api.from('assessments').insert({ cycle_id: cycleId, name: 'Mid 1', kind: 'mid', max_marks: 50 }).select('id').single();
    assessmentId = assessment.data?.id ?? '';
  }, 60000);
  afterAll(async () => {
    if (stored.length) await service.storage.from('question-papers').remove(stored);
    if (cycleId) await service.from('exam_cycles').delete().eq('id', cycleId);
    await service.from('students').delete().eq('roll_no', roll);
    await service.from('subjects').delete().in('code', [subjectA, subjectB]);
    await service.from('programs').delete().eq('code', program);
    for (const user of Object.values(users)) await service.auth.admin.deleteUser(user.id);
  }, 60000);

  it('denies anonymous reads on every Phase 2 table', async () => {
    for (const table of tables) expect((await anonymous.from(table).select('id')).error).not.toBeNull();
  }, 30000);
  it('lets only the admin write master data and run imports', async () => {
    for (const role of ['teacher', 'student'] as const) {
      expect((await users[role].api.from('programs').insert({ code: `X${tag}`, name: 'Nope' })).error).not.toBeNull();
      expect((await users[role].api.rpc('import_subjects', { _rows: subjectRows })).error).not.toBeNull();
      expect((await users[role].api.from('programs').select('code').eq('code', program)).data).toHaveLength(1);
    }
  }, 30000);
  it('re-importing the same subjects updates them instead of duplicating', async () => {
    const first = await users.admin.api.rpc('import_subjects', { _rows: [...subjectRows, { code: `TC${tag}`, name: 'Bad', program_code: 'NO-SUCH', semester: 1, row: 9 }] });
    expect(first.data).toEqual({ inserted: 2, updated: 0, rejected: [{ row: 9, reason: 'Unknown programme code' }] });
    expect((await users.admin.api.rpc('import_subjects', { _rows: subjectRows })).data).toEqual({ inserted: 0, updated: 2, rejected: [] });
    expect((await service.from('subjects').select('id').in('code', [subjectA, subjectB])).data).toHaveLength(2);
  }, 30000);
  it('refuses more than 1000 rows in one import', async () => {
    const rows = Array.from({ length: 1001 }, (_, index) => ({ code: `TZ${index}`, name: 'Too many', program_code: program, semester: 1 }));
    expect((await users.admin.api.rpc('import_subjects', { _rows: rows })).error).not.toBeNull();
  }, 30000);
  it('shows a student only their own record and gives teachers no student access', async () => {
    const rows = [{ roll_no: roll, full_name: 'Test student', email: `${roll.toLowerCase()}@example.invalid`, program_code: program, semester: 1 }];
    expect((await users.admin.api.rpc('import_students', { _rows: rows })).data).toEqual({ inserted: 1, updated: 0, rejected: [] });
    expect((await users.student.api.from('students').select('id')).data).toEqual([]);
    await service.from('students').update({ user_id: users.student.id }).eq('roll_no', roll);
    expect((await users.student.api.from('students').select('roll_no')).data).toEqual([{ roll_no: roll }]);
    expect((await users.teacher.api.from('students').select('id')).data).toEqual([]);
  }, 30000);
  it('re-validates schedule rows and limits students to exams of their programme and semester', async () => {
    const row = (subject_code: string, extra: object = {}) => ({ assessment: 'Mid 1', subject_code, exam_date: '2027-02-15', start_time: '10:00', end_time: '12:00', venue: 'Hall A', max_marks: 50, ...extra });
    const result = await users.admin.api.rpc('import_schedule', { _assessment_id: assessmentId, _rows: [row(subjectA), row(subjectB), row(subjectA, { exam_date: '2027-02-30', row: 4 }), row(subjectA, { end_time: '09:00', row: 5 }), row('NO-SUCH', { row: 6 })] });
    expect(result.data).toEqual({ inserted: 2, updated: 0, rejected: [{ row: 4, reason: 'Exam date is not a real date' }, { row: 5, reason: 'End time must be after start time' }, { row: 6, reason: 'Unknown subject code' }] });
    expect((await users.admin.api.rpc('import_schedule', { _assessment_id: assessmentId, _rows: [row(subjectA), row(subjectB)] })).data).toEqual({ inserted: 0, updated: 2, rejected: [] });
    expect((await users.teacher.api.from('exams').select('id').eq('assessment_id', assessmentId)).data).toHaveLength(2);
    const own = await users.student.api.from('exams').select('subject_id').eq('assessment_id', assessmentId);
    const subject = await service.from('subjects').select('id').eq('code', subjectA).single();
    expect(own.data).toEqual([{ subject_id: subject.data?.id }]);
    expect((await users.teacher.api.from('exams').delete().eq('assessment_id', assessmentId).select('id')).data ?? []).toEqual([]);
  }, 30000);
  it('lets only the admin upload past papers while signed-in users open them by signed link', async () => {
    const file = new TextEncoder().encode('%PDF-1.4 test'); const path = `${subjectA}/2025/${crypto.randomUUID()}.pdf`;
    expect((await users.student.api.storage.from('question-papers').upload(path, file, { contentType: 'application/pdf' })).error).not.toBeNull();
    expect((await users.admin.api.storage.from('question-papers').upload(path, file, { contentType: 'application/pdf' })).error).toBeNull();
    stored.push(path);
    expect((await users.student.api.storage.from('question-papers').createSignedUrl(path, 60)).data?.signedUrl).toBeFalsy();
    const subject = await service.from('subjects').select('id').eq('code', subjectA).single();
    expect((await users.admin.api.from('question_papers').insert({ subject_id: subject.data?.id ?? '', year: 2025, title: 'Test paper', file_path: path })).error).toBeNull();
    expect((await users.student.api.storage.from('question-papers').createSignedUrl(path, 60)).data?.signedUrl).toBeTruthy();
    expect((await anonymous.storage.from('question-papers').createSignedUrl(path, 60)).data?.signedUrl).toBeFalsy();
    await service.from('profiles').update({ must_change_password: true }).eq('id', users.teacher.id);
    expect((await users.teacher.api.from('question_papers').select('id').eq('file_path', path)).data).toEqual([]);
    expect((await users.teacher.api.storage.from('question-papers').createSignedUrl(path, 60)).data?.signedUrl).toBeFalsy();
    await service.from('profiles').update({ must_change_password: false }).eq('id', users.teacher.id);
    expect((await users.teacher.api.storage.from('question-papers').createSignedUrl(path, 60)).data?.signedUrl).toBeTruthy();
    await service.from('profiles').update({ is_active: false }).eq('id', users.teacher.id);
    try {
      expect((await users.teacher.api.storage.from('question-papers').createSignedUrl(path, 60)).data?.signedUrl).toBeFalsy();
    } finally {
      await service.from('profiles').update({ is_active: true }).eq('id', users.teacher.id);
    }
    await service.from('question_papers').delete().eq('file_path', path);
  }, 30000);
  it('opens schedule PDFs only for active callers with access to the linked assessment', async () => {
    const path = `${assessmentId}/${crypto.randomUUID()}.pdf`;
    const file = new TextEncoder().encode('%PDF-1.4 schedule test');
    expect((await users.admin.api.storage.from('schedule-pdfs').upload(path, file, { contentType: 'application/pdf' })).error).toBeNull();
    try {
      expect((await users.admin.api.storage.from('schedule-pdfs').createSignedUrl(path, 60)).data?.signedUrl).toBeTruthy();
      expect((await users.student.api.storage.from('schedule-pdfs').createSignedUrl(path, 60)).data?.signedUrl).toBeFalsy();
      expect((await users.admin.api.from('assessments').update({ schedule_pdf_path: path }).eq('id', assessmentId)).error).toBeNull();
      expect((await users.student.api.storage.from('schedule-pdfs').createSignedUrl(path, 60)).data?.signedUrl).toBeFalsy();
      expect((await users.admin.api.from('exam_cycles').update({ status: 'active' }).eq('id', cycleId)).error).toBeNull();
      for (const role of ['teacher', 'student'] as const) {
        expect((await users[role].api.storage.from('schedule-pdfs').createSignedUrl(path, 60)).data?.signedUrl).toBeTruthy();
      }
      expect((await anonymous.storage.from('schedule-pdfs').createSignedUrl(path, 60)).data?.signedUrl).toBeFalsy();
      await service.from('profiles').update({ must_change_password: true }).eq('id', users.student.id);
      expect((await users.student.api.storage.from('schedule-pdfs').createSignedUrl(path, 60)).data?.signedUrl).toBeFalsy();
      await service.from('profiles').update({ must_change_password: false, is_active: false }).eq('id', users.student.id);
      expect((await users.student.api.storage.from('schedule-pdfs').createSignedUrl(path, 60)).data?.signedUrl).toBeFalsy();
    } finally {
      await service.from('profiles').update({ must_change_password: false, is_active: true }).eq('id', users.student.id);
      await service.from('exam_cycles').update({ status: 'draft' }).eq('id', cycleId);
      await service.from('assessments').update({ schedule_pdf_path: null }).eq('id', assessmentId);
      await service.storage.from('schedule-pdfs').remove([path]);
    }
  }, 30000);
  it('hides draft cycles and their assessments from students and teachers', async () => {
    for (const role of ['teacher', 'student'] as const) {
      expect((await users[role].api.from('exam_cycles').select('id').eq('id', cycleId)).data).toEqual([]);
      expect((await users[role].api.from('assessments').select('id').eq('id', assessmentId)).data).toEqual([]);
    }
    expect((await users.admin.api.from('exam_cycles').update({ status: 'active' }).eq('id', cycleId)).error).toBeNull();
    for (const role of ['teacher', 'student'] as const) {
      expect((await users[role].api.from('exam_cycles').select('id').eq('id', cycleId)).data).toHaveLength(1);
      expect((await users[role].api.from('assessments').select('id').eq('id', assessmentId)).data).toHaveLength(1);
    }
  }, 30000);
});
