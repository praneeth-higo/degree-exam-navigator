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
  return createClient<Database>(url, credential, { auth: { persistSession: false, autoRefreshToken: false, storageKey: `phase42-test-${crypto.randomUUID()}` }, global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers);
    if (headers.get('Authorization') === `Bearer ${credential}` && credential.startsWith('sb_')) headers.delete('Authorization');
    headers.set('apikey', credential); return fetch(input, { ...init, headers });
  } } });
}
const tag = crypto.randomUUID().slice(0, 8).toUpperCase();
const program = `RP${tag}`; const subjectA = `RA${tag}`; const subjectB = `RB${tag}`; const roll = `R1${tag}`;
type Who = 'admin' | 'teacher' | 'student';
const users: Record<Who, { id: string; api: Client }> = {} as never;
let service: Client; let cycleId = ''; let draftId = ''; let assessmentId = ''; let subjectAId = ''; let subjectBId = ''; let examA = ''; let examB = ''; let pdfPath = ''; let paperPath = '';
const pdf = new TextEncoder().encode('%PDF-1.4 read test');
const opens = async (api: Client, bucket: string, path: string) => {
  const link = (await api.storage.from(bucket).createSignedUrl(path, 300)).data?.signedUrl;
  return link ? (await fetch(link)).status : 0;
};
/** The same three reads the schedule screens make. */
async function activeExamIds(api: Client) {
  const cycles = await api.from('exam_cycles').select('id').eq('status', 'active');
  const assessments = await api.from('assessments').select('id').in('cycle_id', (cycles.data ?? []).map(row => row.id));
  const exams = await api.from('exams').select('id').in('assessment_id', (assessments.data ?? []).map(row => row.id));
  return (exams.data ?? []).map(row => row.id);
}

describe.skipIf(!url || !secret || !key)('Live Phase 4.2 read-only schedule and past papers', () => {
  beforeAll(async () => {
    if (!secret || !key) throw new Error('Cloud credentials unavailable');
    service = client(secret);
    for (const who of ['admin', 'teacher', 'student'] as const) {
      const email = `phase42-${who}-${crypto.randomUUID()}@example.invalid`; const password = `Test-${crypto.randomUUID()}`;
      const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
      if (error || !data.user) throw new Error('Could not create test fixture');
      if (who !== 'student') await service.from('user_roles').update({ role: who }).eq('user_id', data.user.id);
      const api = client(key);
      if ((await api.auth.signInWithPassword({ email, password })).error) throw new Error('Could not sign in test fixture');
      users[who] = { id: data.user.id, api };
    }
    const admin = users.admin.api;
    const programId = (await admin.from('programs').insert({ code: program, name: 'Read test programme' }).select('id').single()).data?.id ?? '';
    const subjects = await admin.from('subjects').insert([{ code: subjectA, name: 'Read subject A', program_id: programId, semester: 1 }, { code: subjectB, name: 'Read subject B', program_id: programId, semester: 2 }]).select('id, code');
    subjectAId = subjects.data?.find(row => row.code === subjectA)?.id ?? ''; subjectBId = subjects.data?.find(row => row.code === subjectB)?.id ?? '';
    await admin.from('students').insert({ roll_no: roll, full_name: 'Read test student', email: `${roll.toLowerCase()}@example.invalid`, program_id: programId, semester: 1, user_id: users.student.id });
    await admin.from('teacher_subjects').insert({ teacher_id: users.teacher.id, subject_id: subjectBId });
    cycleId = (await admin.from('exam_cycles').insert({ name: `Read cycle ${tag}`, status: 'active' }).select('id').single()).data?.id ?? '';
    draftId = (await admin.from('exam_cycles').insert({ name: `Read draft ${tag}`, status: 'draft' }).select('id').single()).data?.id ?? '';
    assessmentId = (await admin.from('assessments').insert({ cycle_id: cycleId, name: 'Mid 1', kind: 'mid', max_marks: 50 }).select('id').single()).data?.id ?? '';
    await admin.from('assessments').insert({ cycle_id: draftId, name: 'Mid 1', kind: 'mid', max_marks: 50 });
    const exams = await admin.from('exams').insert([subjectAId, subjectBId].map(subject_id => ({ assessment_id: assessmentId, subject_id, exam_date: '2027-02-15', start_time: '10:00', end_time: '12:00', max_marks: 50 }))).select('id, subject_id');
    examA = exams.data?.find(row => row.subject_id === subjectAId)?.id ?? ''; examB = exams.data?.find(row => row.subject_id === subjectBId)?.id ?? '';
    pdfPath = `${assessmentId}/${crypto.randomUUID()}.pdf`; paperPath = `${subjectA}/2025/${crypto.randomUUID()}.pdf`;
    const uploads = await Promise.all([admin.storage.from('schedule-pdfs').upload(pdfPath, pdf, { contentType: 'application/pdf' }), admin.storage.from('question-papers').upload(paperPath, pdf, { contentType: 'application/pdf' })]);
    await admin.from('assessments').update({ schedule_pdf_path: pdfPath }).eq('id', assessmentId);
    const paper = await admin.from('question_papers').insert({ subject_id: subjectAId, year: 2025, assessment_label: 'Mid', title: `Read paper ${tag}`, file_path: paperPath });
    if (!examA || !examB || uploads.some(result => result.error) || paper.error) throw new Error('Could not create test records');
  }, 90000);
  afterAll(async () => {
    await service.from('question_papers').delete().eq('file_path', paperPath);
    await service.storage.from('schedule-pdfs').remove([pdfPath]); await service.storage.from('question-papers').remove([paperPath]);
    await service.from('exam_cycles').delete().in('id', [cycleId, draftId]);
    await service.from('teacher_subjects').delete().eq('teacher_id', users.teacher?.id ?? '');
    await service.from('students').delete().eq('roll_no', roll);
    await service.from('subjects').delete().in('code', [subjectA, subjectB]);
    await service.from('programs').delete().eq('code', program);
    for (const user of Object.values(users)) await service.auth.admin.deleteUser(user.id);
  }, 90000);

  it('shows a student only the active-cycle exams of their own programme and semester', async () => {
    const mine = await activeExamIds(users.student.api);
    expect(mine).toContain(examA); expect(mine).not.toContain(examB);
    expect((await users.student.api.from('exam_cycles').select('id').eq('id', draftId)).data).toEqual([]);
    expect((await users.student.api.from('students').select('roll_no')).data).toEqual([{ roll_no: roll }]);
  }, 30000);
  it('shows a teacher every active-cycle exam and only their own subject assignments', async () => {
    const all = await activeExamIds(users.teacher.api);
    expect(all).toEqual(expect.arrayContaining([examA, examB]));
    expect((await users.teacher.api.from('teacher_subjects').select('subject_id')).data).toEqual([{ subject_id: subjectBId }]);
  }, 30000);
  it('opens the official schedule PDF and past papers through 5-minute links for both roles', async () => {
    for (const who of ['student', 'teacher'] as const) {
      expect((await users[who].api.from('question_papers').select('file_path').eq('file_path', paperPath)).data).toHaveLength(1);
      expect(await opens(users[who].api, 'schedule-pdfs', pdfPath)).toBe(200);
      expect(await opens(users[who].api, 'question-papers', paperPath)).toBe(200);
    }
  }, 30000);
  it('gives students and teachers no write access to the schedule, papers or their files', async () => {
    for (const who of ['student', 'teacher'] as const) {
      const api = users[who].api;
      expect((await api.from('exams').update({ venue: 'Changed' }).eq('id', examA).select('id')).data ?? []).toEqual([]);
      expect((await api.from('exams').delete().eq('id', examA).select('id')).data ?? []).toEqual([]);
      expect((await api.from('question_papers').insert({ subject_id: subjectAId, year: 2024, title: 'Not allowed', file_path: 'x.pdf' })).error).not.toBeNull();
      expect((await api.from('question_papers').delete().eq('file_path', paperPath).select('id')).data ?? []).toEqual([]);
      expect((await api.storage.from('question-papers').upload(`${subjectA}/${crypto.randomUUID()}.pdf`, pdf, { contentType: 'application/pdf' })).error).not.toBeNull();
      expect((await api.storage.from('schedule-pdfs').upload(`${assessmentId}/${crypto.randomUUID()}.pdf`, pdf, { contentType: 'application/pdf' })).error).not.toBeNull();
    }
    expect((await service.from('exams').select('venue').eq('id', examA).single()).data?.venue).toBeNull();
  }, 30000);
});
