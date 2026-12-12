// Runs against Cloud using temporary fake accounts, records and files; never logs credentials.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Database } from '@/integrations/supabase/types';

const url = process.env['SUPABASE_URL'];
const secret = process.env['SUPABASE_SERVICE_ROLE_KEY'];
const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
type Client = SupabaseClient<Database>;
function client(credential: string): Client {
  if (!url) throw new Error('Cloud URL unavailable');
  return createClient<Database>(url, credential, { auth: { persistSession: false, autoRefreshToken: false, storageKey: `phase3-test-${crypto.randomUUID()}` }, global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers);
    if (headers.get('Authorization') === `Bearer ${credential}` && credential.startsWith('sb_')) headers.delete('Authorization');
    headers.set('apikey', credential); return fetch(input, { ...init, headers });
  } } });
}
const tag = crypto.randomUUID().slice(0, 8).toUpperCase();
const program = `SP${tag}`; const subjectA = `SA${tag}`; const subjectB = `SB${tag}`; const rollIn = `S1${tag}`; const rollOut = `S2${tag}`;
type Who = 'admin' | 'teacherA' | 'teacherB' | 'student';
const users: Record<Who, { id: string; api: Client }> = {} as never;
let service: Client; let anonymous: Client; let cycleId = ''; let examA = ''; let examB = ''; let subjectAId = ''; let subjectBId = '';
const pdf = new TextEncoder().encode('%PDF-1.4 script test');
const pathA = () => `${examA}/${rollIn}_${subjectA}.pdf`;
const bucket = (api: Client) => api.storage.from('answer-scripts');
const register = (api: Client, roll: string, path: string, exam = examA) => api.rpc('register_script', { _exam_id: exam, _roll_no: roll, _file_path: path, _file_size: pdf.length });
const link = async (api: Client, path: string) => Boolean((await bucket(api).createSignedUrl(path, 300)).data?.signedUrl);

describe.skipIf(!url || !secret || !key)('Live Phase 3 evaluator and answer-script security', () => {
  beforeAll(async () => {
    if (!secret || !key) throw new Error('Cloud credentials unavailable');
    service = client(secret); anonymous = client(key);
    for (const who of ['admin', 'teacherA', 'teacherB', 'student'] as const) {
      const email = `phase3-${who.toLowerCase()}-${crypto.randomUUID()}@example.invalid`; const password = `Test-${crypto.randomUUID()}`;
      const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
      if (error || !data.user) throw new Error('Could not create test fixture');
      if (who !== 'student') await service.from('user_roles').update({ role: who === 'admin' ? 'admin' : 'teacher' }).eq('user_id', data.user.id);
      const api = client(key);
      if ((await api.auth.signInWithPassword({ email, password })).error) throw new Error('Could not sign in test fixture');
      users[who] = { id: data.user.id, api };
    }
    const admin = users.admin.api;
    const programRow = await admin.from('programs').insert({ code: program, name: 'Script test programme' }).select('id').single();
    const programId = programRow.data?.id ?? '';
    const subjects = await admin.from('subjects').insert([{ code: subjectA, name: 'Script subject A', program_id: programId, semester: 1 }, { code: subjectB, name: 'Script subject B', program_id: programId, semester: 1 }]).select('id, code');
    subjectAId = subjects.data?.find(row => row.code === subjectA)?.id ?? ''; subjectBId = subjects.data?.find(row => row.code === subjectB)?.id ?? '';
    await admin.from('students').insert([
      { roll_no: rollIn, full_name: 'Script student in class', email: `${rollIn.toLowerCase()}@example.invalid`, program_id: programId, semester: 1, user_id: users.student.id },
      { roll_no: rollOut, full_name: 'Script student other semester', email: `${rollOut.toLowerCase()}@example.invalid`, program_id: programId, semester: 2 }]);
    const cycle = await admin.from('exam_cycles').insert({ name: `Script cycle ${tag}`, status: 'active' }).select('id').single();
    cycleId = cycle.data?.id ?? '';
    const assessment = await admin.from('assessments').insert({ cycle_id: cycleId, name: 'Mid 1', kind: 'mid', max_marks: 50 }).select('id').single();
    const exams = await admin.from('exams').insert([subjectAId, subjectBId].map(subject_id => ({ assessment_id: assessment.data?.id ?? '', subject_id, exam_date: '2027-02-15', start_time: '10:00', end_time: '12:00', max_marks: 50 }))).select('id, subject_id');
    examA = exams.data?.find(row => row.subject_id === subjectAId)?.id ?? ''; examB = exams.data?.find(row => row.subject_id === subjectBId)?.id ?? '';
    if (!examA || !examB) throw new Error('Could not create test exams');
  }, 90000);
  afterAll(async () => {
    await service.from('answer_scripts').delete().in('exam_id', [examA, examB]);
    await bucket(service).remove([pathA(), `${examA}/${rollOut}_${subjectA}.pdf`, `${examB}/${rollIn}_${subjectB}.pdf`]);
    if (cycleId) await service.from('exam_cycles').delete().eq('id', cycleId);
    await service.from('students').delete().in('roll_no', [rollIn, rollOut]);
    await service.from('subjects').delete().in('code', [subjectA, subjectB]);
    await service.from('programs').delete().eq('code', program);
    for (const user of Object.values(users)) await service.auth.admin.deleteUser(user.id);
  }, 90000);

  it('lets only the admin assign evaluators, only teacher accounts, and logs each change', async () => {
    const admin = users.admin.api;
    expect((await users.teacherA.api.from('teacher_subjects').insert({ teacher_id: users.teacherA.id, subject_id: subjectAId })).error).not.toBeNull();
    expect((await admin.from('teacher_subjects').insert({ teacher_id: users.student.id, subject_id: subjectAId })).error?.code).toBe('23514');
    const added = await admin.from('teacher_subjects').insert([{ teacher_id: users.teacherA.id, subject_id: subjectAId }, { teacher_id: users.teacherB.id, subject_id: subjectBId }, { teacher_id: users.teacherB.id, subject_id: subjectAId }]).select('id, teacher_id, subject_id');
    expect(added.error).toBeNull();
    expect((await admin.from('teacher_subjects').insert({ teacher_id: users.teacherA.id, subject_id: subjectAId })).error?.code).toBe('23505');
    const extra = added.data?.find(row => row.teacher_id === users.teacherB.id && row.subject_id === subjectAId)?.id ?? '';
    expect((await users.teacherB.api.from('teacher_subjects').delete().eq('id', extra).select('id')).data ?? []).toEqual([]);
    expect((await admin.from('teacher_subjects').delete().eq('id', extra).select('id')).data).toHaveLength(1);
    expect((await users.teacherA.api.from('teacher_subjects').select('teacher_id, subject_id')).data).toEqual([{ teacher_id: users.teacherA.id, subject_id: subjectAId }]);
    expect((await users.student.api.from('teacher_subjects').select('id')).data).toEqual([]);
    expect((await anonymous.from('teacher_subjects').select('id')).error).not.toBeNull();
    const audit = await service.from('audit_log').select('action, actor_id').eq('entity', 'teacher_subjects').eq('entity_id', extra).order('created_at');
    expect(audit.data).toEqual([{ action: 'evaluator_assigned', actor_id: users.admin.id }, { action: 'evaluator_removed', actor_id: users.admin.id }]);
  }, 60000);

  it('lets only the admin upload and register scripts, and re-checks every rule in the database', async () => {
    const admin = users.admin.api;
    for (const who of ['teacherA', 'student'] as const) {
      expect((await bucket(users[who].api).upload(pathA(), pdf, { contentType: 'application/pdf' })).error).not.toBeNull();
      expect((await register(users[who].api, rollIn, pathA())).error?.message).toBe('Administrator access required');
    }
    expect((await register(anonymous, rollIn, pathA())).error).not.toBeNull();
    expect((await register(admin, rollIn, pathA())).error?.message).toBe('The file has not been uploaded');
    expect((await bucket(admin).upload(pathA(), pdf, { contentType: 'application/pdf' })).error).toBeNull();
    expect((await register(admin, 'NOSUCH', pathA())).error?.message).toBe('Student not found');
    expect((await register(admin, rollOut, `${examA}/${rollOut}_${subjectA}.pdf`)).error?.message).toBe("Student is not in this subject's programme and semester");
    expect((await register(admin, rollIn, `${examA}/${rollIn}_${subjectB}.pdf`)).error?.message).toBe('File name does not match the roll number and subject code');
    expect((await admin.from('answer_scripts').insert({ exam_id: examA, student_id: users.student.id, file_path: 'x' } as never)).error).not.toBeNull();
    expect((await register(admin, rollIn.toLowerCase(), pathA())).data).toBe('created');
    expect((await bucket(admin).upload(pathA(), pdf, { contentType: 'application/pdf', upsert: true })).error).toBeNull();
    expect((await register(admin, rollIn, pathA())).data).toBe('replaced');
    expect((await service.from('answer_scripts').select('id').eq('exam_id', examA)).data).toHaveLength(1);
    const script = await service.from('answer_scripts').select('id, uploaded_by').eq('exam_id', examA).single();
    expect(script.data?.uploaded_by).toBe(users.admin.id);
    const audit = await service.from('audit_log').select('action').eq('entity', 'answer_scripts').eq('entity_id', script.data?.id ?? '').order('created_at');
    expect(audit.data).toEqual([{ action: 'script_registered' }, { action: 'script_replaced' }]);
    expect((await admin.from('answer_scripts').delete().eq('exam_id', examA).select('id')).data ?? []).toEqual([]);
    expect((await bucket(admin).remove([pathA()])).data ?? []).toEqual([]);
    expect(await link(admin, pathA())).toBe(true);
  }, 60000);

  it('refuses to replace a script once evaluation has started', async () => {
    await service.from('answer_scripts').update({ status: 'in_evaluation' }).eq('exam_id', examA);
    try {
      expect((await bucket(users.admin.api).upload(pathA(), pdf, { contentType: 'application/pdf', upsert: true })).error).not.toBeNull();
      expect((await register(users.admin.api, rollIn, pathA())).error?.message).toBe('This script is already in evaluation and cannot be replaced');
    } finally { await service.from('answer_scripts').update({ status: 'uploaded' }).eq('exam_id', examA); }
  }, 30000);

  it('shows a teacher only scripts and files of assigned subjects, and nothing to students or visitors', async () => {
    expect((await users.teacherA.api.from('answer_scripts').select('exam_id')).data).toEqual([{ exam_id: examA }]);
    expect((await users.teacherB.api.from('answer_scripts').select('id')).data).toEqual([]);
    expect((await users.student.api.from('answer_scripts').select('id')).data).toEqual([]);
    expect((await anonymous.from('answer_scripts').select('id')).error).not.toBeNull();
    expect(await link(users.teacherA.api, pathA())).toBe(true);
    for (const api of [users.teacherB.api, users.student.api, anonymous]) expect(await link(api, pathA())).toBe(false);
    expect((await bucket(users.teacherB.api).download(pathA())).data).toBeNull();
    expect((await bucket(users.teacherA.api).upload(pathA(), pdf, { contentType: 'application/pdf', upsert: true })).error).not.toBeNull();
    await service.from('profiles').update({ is_active: false }).eq('id', users.teacherA.id);
    try { expect(await link(users.teacherA.api, pathA())).toBe(false); }
    finally { await service.from('profiles').update({ is_active: true }).eq('id', users.teacherA.id); }
  }, 60000);

  it('gives teachers roll numbers and counts for assigned exams, never names or emails', async () => {
    const mine = await users.teacherA.api.rpc('list_my_scripts', { _exam_id: examA });
    expect(mine.data).toHaveLength(1);
    expect(Object.keys(mine.data?.[0] ?? {}).sort()).toEqual(['batch_published_at', 'batch_status', 'batch_submitted_at', 'exam_id', 'marks', 'max_marks', 'return_remark', 'roll_no', 'script_id', 'status', 'uploaded_at']);
    expect(mine.data?.[0]).toMatchObject({ roll_no: rollIn, status: 'uploaded' });
    expect((await users.teacherB.api.rpc('list_my_scripts', { _exam_id: examA })).error?.message).toBe('This subject is not assigned to you');
    for (const who of ['admin', 'student'] as const) expect((await users[who].api.rpc('list_my_scripts', { _exam_id: examA })).error?.message).toBe('Teacher access required');
    const exams = await users.teacherA.api.rpc('my_assigned_exams');
    expect(exams.data).toEqual([{ exam_id: examA, assessment_id: expect.any(String), assessment_name: 'Mid 1', subject_code: subjectA, subject_name: 'Script subject A', exam_date: '2027-02-15', scripts_uploaded: 1, students_expected: 1 }]);
    expect((await users.student.api.rpc('my_assigned_exams')).error?.message).toBe('Teacher access required');
    expect((await anonymous.rpc('my_assigned_exams')).error).not.toBeNull();
    expect((await users.teacherA.api.from('students').select('id')).data).toEqual([]);
  }, 60000);
});
