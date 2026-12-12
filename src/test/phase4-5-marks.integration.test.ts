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
  return createClient<Database>(url, credential, { auth: { persistSession: false, autoRefreshToken: false, storageKey: `phase45-test-${crypto.randomUUID()}` }, global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers);
    if (headers.get('Authorization') === `Bearer ${credential}` && credential.startsWith('sb_')) headers.delete('Authorization');
    headers.set('apikey', credential); return fetch(input, { ...init, headers });
  } } });
}
const tag = crypto.randomUUID().slice(0, 8).toUpperCase();
const program = `MP${tag}`; const subject = `MA${tag}`; const rolls = [`M1${tag}`, `M2${tag}`];
type Who = 'admin' | 'teacherA' | 'teacherB' | 'student';
const users: Record<Who, { id: string; api: Client }> = {} as never;
let service: Client; let cycleId = ''; let exam = ''; let s1 = ''; let s2 = '';
const save = (api: Client, script: string, marks: number) => api.rpc('save_marks', { _script_id: script, _marks: marks });
const batch = async () => (await service.from('result_batches').select('status, submitted_by, return_remark').eq('exam_id', exam).maybeSingle()).data;

describe.skipIf(!url || !secret || !key)('Live Phase 4.5 marks entry and result batches', () => {
  beforeAll(async () => {
    if (!secret || !key) throw new Error('Cloud credentials unavailable');
    service = client(secret);
    for (const who of ['admin', 'teacherA', 'teacherB', 'student'] as const) {
      const email = `phase45-${who.toLowerCase()}-${crypto.randomUUID()}@example.invalid`; const password = `Test-${crypto.randomUUID()}`;
      const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
      if (error || !data.user) throw new Error('Could not create test fixture');
      if (who !== 'student') await service.from('user_roles').update({ role: who === 'admin' ? 'admin' : 'teacher' }).eq('user_id', data.user.id);
      const api = client(key);
      if ((await api.auth.signInWithPassword({ email, password })).error) throw new Error('Could not sign in test fixture');
      users[who] = { id: data.user.id, api };
    }
    const admin = users.admin.api;
    const programId = (await admin.from('programs').insert({ code: program, name: 'Marks test programme' }).select('id').single()).data?.id ?? '';
    const subjectId = (await admin.from('subjects').insert({ code: subject, name: 'Marks subject', program_id: programId, semester: 1 }).select('id').single()).data?.id ?? '';
    const students = await admin.from('students').insert(rolls.map((roll_no, index) => ({ roll_no, full_name: `Marks student ${index + 1}`, email: `${roll_no.toLowerCase()}@example.invalid`, program_id: programId, semester: 1, ...(index === 0 ? { user_id: users.student.id } : {}) }))).select('id, roll_no');
    await admin.from('teacher_subjects').insert({ teacher_id: users.teacherA.id, subject_id: subjectId });
    cycleId = (await admin.from('exam_cycles').insert({ name: `Marks cycle ${tag}`, status: 'active' }).select('id').single()).data?.id ?? '';
    const assessment = (await admin.from('assessments').insert({ cycle_id: cycleId, name: 'Mid 1', kind: 'mid', max_marks: 50 }).select('id').single()).data?.id ?? '';
    exam = (await admin.from('exams').insert({ assessment_id: assessment, subject_id: subjectId, exam_date: '2027-02-15', start_time: '10:00', end_time: '12:00', max_marks: 50 }).select('id').single()).data?.id ?? '';
    const scripts = await service.from('answer_scripts').insert(rolls.map(roll => ({ exam_id: exam, student_id: students.data?.find(row => row.roll_no === roll)?.id ?? '', file_path: `${exam}/${roll}_${subject}.pdf`, file_size: 20 }))).select('id, file_path');
    s1 = scripts.data?.find(row => row.file_path.includes(rolls[0] ?? '-'))?.id ?? ''; s2 = scripts.data?.find(row => row.file_path.includes(rolls[1] ?? '-'))?.id ?? '';
    if (!exam || !s1 || !s2) throw new Error('Could not create test records');
  }, 90000);
  afterAll(async () => {
    await service.from('answer_scripts').delete().eq('exam_id', exam);
    await service.from('exam_cycles').delete().eq('id', cycleId);
    await service.from('teacher_subjects').delete().eq('teacher_id', users.teacherA?.id ?? '');
    await service.from('students').delete().in('roll_no', rolls);
    await service.from('subjects').delete().eq('code', subject);
    await service.from('programs').delete().eq('code', program);
    for (const user of Object.values(users)) await service.auth.admin.deleteUser(user.id);
  }, 90000);

  it('lets only the assigned teacher save marks from 0 to the maximum in steps of 0.5, keeping every version', async () => {
    for (const who of ['teacherB', 'admin', 'student'] as const) expect((await save(users[who].api, s1, 10)).error).not.toBeNull();
    for (const marks of [-1, 50.5, 12.3]) expect((await save(users.teacherA.api, s1, marks)).error).not.toBeNull();
    expect(await batch()).toBeNull();
    expect((await save(users.teacherA.api, s1, 45.5)).data).toMatchObject({ marks: 45.5, status: 'in_evaluation', batch_status: 'draft' });
    expect((await save(users.teacherA.api, s1, 40)).error).toBeNull();
    expect((await service.from('script_marks').select('marks, entered_by').eq('script_id', s1).single()).data).toEqual({ marks: 40, entered_by: users.teacherA.id });
    expect((await service.from('script_marks_history').select('marks, changed_by').eq('script_id', s1).order('changed_at')).data).toEqual([{ marks: 45.5, changed_by: users.teacherA.id }, { marks: 40, changed_by: users.teacherA.id }]);
    expect((await service.from('answer_scripts').select('status').eq('id', s1).single()).data?.status).toBe('in_evaluation');
    expect((await batch())?.status).toBe('draft');
  }, 30000);

  it('gives reads to the assigned teacher and admin only, and direct writes to nobody', async () => {
    expect((await users.teacherA.api.from('script_marks').select('marks').eq('script_id', s1)).data).toEqual([{ marks: 40 }]);
    expect((await users.admin.api.from('script_marks').select('marks').eq('script_id', s1)).data).toEqual([{ marks: 40 }]);
    for (const who of ['teacherB', 'student'] as const) for (const table of ['script_marks', 'script_marks_history', 'result_batches'] as const) expect((await users[who].api.from(table).select('*')).data ?? []).toEqual([]);
    for (const who of ['teacherA', 'admin', 'student'] as const) {
      const api = users[who].api;
      expect((await api.from('script_marks').insert({ script_id: s2, marks: 50 })).error).not.toBeNull();
      expect((await api.from('script_marks').update({ marks: 50 }).eq('script_id', s1)).error).not.toBeNull();
      expect((await api.from('script_marks').delete().eq('script_id', s1)).error).not.toBeNull();
      expect((await api.from('result_batches').update({ status: 'published' }).eq('exam_id', exam)).error).not.toBeNull();
    }
    expect((await service.from('script_marks_history').update({ marks: 1 }).eq('script_id', s1)).error?.message).toContain('cannot be changed');
  }, 30000);

  it('submits only when every uploaded script has marks, then locks the marks', async () => {
    const api = users.teacherA.api;
    expect((await api.rpc('submit_result_batch', { _exam_id: exam })).error?.message).toBe('1 script still needs marks');
    expect((await users.teacherB.api.rpc('submit_result_batch', { _exam_id: exam })).error).not.toBeNull();
    expect((await save(api, s2, 30)).error).toBeNull();
    const submitted = await api.rpc('submit_result_batch', { _exam_id: exam });
    expect(submitted.data).toEqual({ scripts: 2, average: 35, highest: 40, lowest: 30, expected_students: 2, uploaded_scripts: 2 });
    expect(await batch()).toEqual({ status: 'pending_approval', submitted_by: users.teacherA.id, return_remark: null });
    expect((await service.from('answer_scripts').select('status').eq('exam_id', exam)).data).toEqual([{ status: 'submitted' }, { status: 'submitted' }]);
    expect((await save(api, s1, 41)).error?.message).toContain('locked');
    expect((await service.from('script_marks').update({ marks: 41 }).eq('script_id', s1)).error?.message).toContain('locked');
    expect((await api.rpc('submit_result_batch', { _exam_id: exam })).error).not.toBeNull();
    const audit = await service.from('audit_log').select('action').eq('actor_id', users.teacherA.id);
    expect((audit.data ?? []).map(row => row.action).sort()).toEqual(['result_batch_started', 'result_batch_submitted']);
  }, 30000);

  it('reopens marks for a returned batch and lists marks and batch state without names', async () => {
    const api = users.teacherA.api;
    await service.from('result_batches').update({ status: 'returned', return_remark: 'Recheck script 2' }).eq('exam_id', exam);
    const list = await api.rpc('list_my_scripts');
    const mine = (list.data ?? []).filter(row => row.exam_id === exam);
    expect(mine.map(row => [row.roll_no, row.marks, row.max_marks, row.batch_status, row.return_remark])).toEqual([[rolls[0], 40, 50, 'returned', 'Recheck script 2'], [rolls[1], 30, 50, 'returned', 'Recheck script 2']]);
    expect(Object.keys(mine[0] ?? {})).not.toEqual(expect.arrayContaining(['full_name']));
    expect(JSON.stringify(mine)).not.toContain('Marks student');
    expect((await save(api, s2, 32.5)).error).toBeNull();
    expect((await api.rpc('submit_result_batch', { _exam_id: exam })).data).toMatchObject({ average: 36.25, lowest: 32.5 });
    expect(await batch()).toMatchObject({ status: 'pending_approval', return_remark: null });
    await service.from('result_batches').update({ status: 'published', published_at: new Date().toISOString() }).eq('exam_id', exam);
    expect((await save(api, s2, 33)).error?.message).toContain('locked');
  }, 30000);
});
