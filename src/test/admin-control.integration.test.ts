// Live checks use only temporary records and accounts, never the owner's data.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import type { Database } from '@/integrations/supabase/types';
const url = process.env['SUPABASE_URL']; const key = process.env['SUPABASE_PUBLISHABLE_KEY']; const secret = process.env['SUPABASE_SERVICE_ROLE_KEY'];
type Client = SupabaseClient<Database>;
function client(credential: string): Client {
  return createClient<Database>(url!, credential, { auth: { persistSession: false, autoRefreshToken: false, storageKey: `admin-control-${crypto.randomUUID()}` }, global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers); if (credential.startsWith('sb_') && headers.get('Authorization') === `Bearer ${credential}`) headers.delete('Authorization');
    headers.set('apikey', credential); return fetch(input, { ...init, headers });
  } } });
}
const tag = crypto.randomUUID().slice(0, 8).toUpperCase();
let service: Client; let admin: Client; let teacher: Client; let student: Client;
const accounts: string[] = [];
let program = ''; let subject = ''; let pupil = ''; let cycle = ''; let assessment = ''; let exam = ''; let script = ''; let paper = '';
const remove = (api: Client, entity: string, id: string) => api.rpc('admin_delete_record', { _entity: entity, _id: id });
describe.skipIf(!url || !key || !secret)('Admin master-control live rules', () => {
  beforeAll(async () => {
    service = client(secret!);
    for (const role of ['admin', 'teacher', 'student'] as const) {
      const email = `admin-control-${role}-${tag.toLowerCase()}@example.invalid`; const password = `Test-${crypto.randomUUID()}`;
      const account = await service.auth.admin.createUser({ email, password, email_confirm: true });
      if (!account.data.user) throw new Error('Could not create fixture account'); accounts.push(account.data.user.id);
      await service.from('user_roles').update({ role }).eq('user_id', account.data.user.id);
      const api = client(key!); expect((await api.auth.signInWithPassword({ email, password })).error).toBeNull();
      if (role === 'admin') admin = api; else if (role === 'teacher') teacher = api; else student = api;
    }
    program = (await admin.from('programs').insert({ code: `AD${tag}`, name: 'Deletion test programme' }).select('id').single()).data!.id;
    subject = (await admin.from('subjects').insert({ code: `AS${tag}`, name: 'Deletion test subject', program_id: program, semester: 1 }).select('id').single()).data!.id;
    pupil = (await admin.from('students').insert({ roll_no: `AR${tag}`, full_name: 'Deletion test student', email: `ar-${tag.toLowerCase()}@example.invalid`, program_id: program, semester: 1, user_id: accounts[2]! }).select('id').single()).data!.id;
    cycle = (await admin.from('exam_cycles').insert({ name: `Deletion cycle ${tag}`, status: 'active' }).select('id').single()).data!.id;
    assessment = (await admin.from('assessments').insert({ cycle_id: cycle, name: 'Mid 1', max_marks: 50 }).select('id').single()).data!.id;
    exam = (await admin.from('exams').insert({ assessment_id: assessment, subject_id: subject, exam_date: '2027-03-01', start_time: '10:00', end_time: '12:00', max_marks: 50 }).select('id').single()).data!.id;
    script = (await service.from('answer_scripts').insert({ exam_id: exam, student_id: pupil, file_path: `${exam}/AR${tag}_AS${tag}.pdf` }).select('id').single()).data!.id;
    paper = (await admin.from('question_papers').insert({ subject_id: subject, year: 2026, title: 'Deletion paper', file_path: `AS${tag}/test.pdf` }).select('id').single()).data!.id;
  }, 90000);
  afterAll(async () => {
    if (!service) return;
    await service.from('answer_scripts').delete().eq('exam_id', exam);
    await service.from('exam_cycles').delete().eq('id', cycle);
    await service.from('question_papers').delete().eq('id', paper);
    await service.from('students').delete().eq('id', pupil);
    await service.from('subjects').delete().eq('id', subject);
    await service.from('programs').delete().eq('id', program);
    for (const id of accounts) { await service.from('teacher_subjects').delete().eq('teacher_id', id); await service.auth.admin.deleteUser(id); }
  }, 60000);
  it('denies teachers, students and unsigned callers every deletion action', async () => {
    for (const api of [teacher, student, client(key!)]) for (const entity of ['programme', 'subject', 'student', 'cycle', 'assessment', 'exam', 'script', 'paper']) expect((await remove(api, entity, program)).error).not.toBeNull();
    expect((await service.from('programs').select('id').eq('id', program)).data).toHaveLength(1);
  }, 30000);
  it('blocks each parent while linked records remain, including direct admin deletion', async () => {
    for (const [entity, id, text] of [['programme', program, 'subjects and students'], ['subject', subject, 'exams, past papers'], ['student', pupil, 'answer scripts'], ['cycle', cycle, 'assessments'], ['assessment', assessment, 'exams'], ['exam', exam, 'answer scripts']]) expect((await remove(admin, entity!, id!)).error?.message).toContain(text);
    expect((await admin.from('exam_cycles').delete().eq('id', cycle)).error?.message).toContain('assessments');
    expect((await admin.from('students').delete().eq('id', pupil)).error?.message).toContain('answer scripts');
  }, 30000);
  it('preserves marked scripts and marks history', async () => {
    await admin.from('teacher_subjects').insert({ teacher_id: accounts[1]!, subject_id: subject });
    expect((await teacher.rpc('save_marks', { _script_id: script, _marks: 25 })).error).toBeNull();
    expect((await remove(admin, 'script', script)).error?.message).toContain('marks history is protected');
    expect((await service.from('script_marks_history').select('marks').eq('script_id', script)).data).toEqual([{ marks: 25 }]);
    await admin.from('teacher_subjects').delete().eq('teacher_id', accounts[1]!);
    expect((await service.rpc('admin_check_delete_account', { _actor_id: accounts[0]!, _target_id: accounts[1]! })).error?.message).toContain('marks history');
    expect((await service.auth.admin.deleteUser(accounts[1]!)).error).not.toBeNull();
    // Clean only this test's marked script using privileged test maintenance.
    await service.from('answer_scripts').delete().eq('id', script);
    await service.from('result_batches').delete().eq('exam_id', exam);
    await admin.from('teacher_subjects').delete().eq('teacher_id', accounts[1]!);
  }, 30000);
  it('deletes an uploaded script, returning its private-file path and an audit entry', async () => {
    script = (await service.from('answer_scripts').insert({ exam_id: exam, student_id: pupil, file_path: `${exam}/AR${tag}_AS${tag}.pdf` }).select('id').single()).data!.id;
    expect((await remove(admin, 'script', script)).data).toEqual({ files: [{ bucket: 'answer-scripts', path: `${exam}/AR${tag}_AS${tag}.pdf` }] });
    expect((await service.from('answer_scripts').select('id').eq('id', script)).data).toEqual([]);
    expect((await service.from('audit_log').select('action').eq('entity_id', script)).data).toEqual([{ action: 'record_deleted' }]);
  }, 30000);
  it('allows account-name edits only through the protected service routine, keeping student names in sync', async () => {
    expect((await admin.rpc('admin_edit_account', { _actor_id: accounts[0]!, _target_id: accounts[2]!, _full_name: 'Edited name' })).error).not.toBeNull();
    expect((await service.rpc('admin_edit_account', { _actor_id: accounts[1]!, _target_id: accounts[2]!, _full_name: 'Edited name' })).error).not.toBeNull();
    expect((await service.rpc('admin_edit_account', { _actor_id: accounts[0]!, _target_id: accounts[2]!, _full_name: 'Edited name' })).error).toBeNull();
    expect((await service.from('students').select('full_name').eq('id', pupil)).data).toEqual([{ full_name: 'Edited name' }]);
  }, 30000);
  it('protects own login and assigned teachers; deleting a student login preserves its student record', async () => {
    expect((await service.rpc('admin_check_delete_account', { _actor_id: accounts[0]!, _target_id: accounts[0]! })).error?.message).toContain('own login');
    await admin.from('teacher_subjects').insert({ teacher_id: accounts[1]!, subject_id: subject });
    expect((await service.rpc('admin_check_delete_account', { _actor_id: accounts[0]!, _target_id: accounts[1]! })).error?.message).toContain('subject assignments');
    await admin.from('teacher_subjects').delete().eq('teacher_id', accounts[1]!);
    expect((await service.rpc('admin_check_delete_account', { _actor_id: accounts[0]!, _target_id: accounts[2]! })).error).toBeNull();
    expect((await service.auth.admin.deleteUser(accounts[2]!)).error).toBeNull();
    expect((await service.from('students').select('user_id').eq('id', pupil)).data).toEqual([{ user_id: null }]);
  }, 30000);
  it('protects a student with payment history', async () => {
    const payment = await service.from('payments').insert({ student_id: pupil, amount: 500, reference: `AD-${tag}` }).select('id').single();
    expect((await remove(admin, 'student', pupil)).error?.message).toContain('payment history is protected');
    await service.from('payments').delete().eq('id', payment.data!.id);
  }, 30000);
  it('lets an admin edit a paper from another uploader without changing its original uploader', async () => {
    await service.from('question_papers').update({ uploaded_by: accounts[1]! }).eq('id', paper);
    expect((await admin.from('question_papers').update({ title: 'Edited paper' }).eq('id', paper).select('title, uploaded_by')).data).toEqual([{ title: 'Edited paper', uploaded_by: accounts[1] }]);
    expect((await admin.from('question_papers').update({ uploaded_by: accounts[0]! }).eq('id', paper)).error).not.toBeNull();
    for (const api of [teacher, student]) {
      const edited = await api.from('question_papers').update({ title: 'Not permitted' }).eq('id', paper).select('title');
      expect(edited.data ?? []).toEqual([]);
    }
    expect((await service.from('question_papers').select('title').eq('id', paper)).data).toEqual([{ title: 'Edited paper' }]);
  }, 30000);
  it('deletes unlinked exams, assessments, cycles, papers, students, subjects and programmes in deliberate order', async () => {
    expect((await remove(admin, 'exam', exam)).error).toBeNull();
    expect((await remove(admin, 'assessment', assessment)).error).toBeNull();
    expect((await remove(admin, 'cycle', cycle)).error).toBeNull();
    expect((await remove(admin, 'paper', paper)).data).toEqual({ files: [{ bucket: 'question-papers', path: `AS${tag}/test.pdf` }] });
    expect((await remove(admin, 'student', pupil)).error).toBeNull();
    expect((await remove(admin, 'subject', subject)).error).toBeNull();
    expect((await remove(admin, 'programme', program)).error).toBeNull();
  }, 30000);
});
