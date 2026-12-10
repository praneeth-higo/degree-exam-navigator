import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/** Summary counts are counted by the database (no rows fetched), so they stay right however a table is filtered or capped. */
const head = { count: 'exact', head: true } as const;
async function exact(query: PromiseLike<{ count: number | null; error: unknown }>) {
  const { count, error } = await query;
  if (error || count === null) throw new Error('Could not load the totals. Please try again.');
  return count;
}
const perProgram = async (table: 'students' | 'subjects', programIds: readonly string[]) => {
  const counts = await Promise.all(programIds.map(id => exact(supabase.from(table).select('id', head).eq('program_id', id))));
  return Object.fromEntries(programIds.map((id, index) => [id, counts[index] ?? 0])) as Record<string, number>;
};

export const studentCountsOptions = (programIds: readonly string[]) => queryOptions({ queryKey: ['students', 'counts', programIds], queryFn: async () => {
  const [total, withLogin, byProgram] = await Promise.all([
    exact(supabase.from('students').select('id', head)),
    exact(supabase.from('students').select('id', head).not('user_id', 'is', null)),
    perProgram('students', programIds),
  ]);
  return { total, withLogin, noLogin: total - withLogin, byProgram };
} });

export const subjectCountsOptions = (programIds: readonly string[]) => queryOptions({ queryKey: ['subjects', 'counts', programIds], queryFn: async () => {
  const [total, byProgram] = await Promise.all([exact(supabase.from('subjects').select('id', head)), perProgram('subjects', programIds)]);
  return { total, byProgram };
} });

export const userCountsOptions = () => queryOptions({ queryKey: ['admin-users', 'counts'], queryFn: async () => {
  const role = (name: 'admin' | 'teacher' | 'student') => exact(supabase.from('user_roles').select('user_id', head).eq('role', name));
  const [total, admin, teacher, student, inactive] = await Promise.all([
    exact(supabase.from('profiles').select('id', head)), role('admin'), role('teacher'), role('student'),
    exact(supabase.from('profiles').select('id', head).eq('is_active', false)),
  ]);
  return { total, admin, teacher, student, inactive };
} });

/** Subjects that have at least one teacher; the inner join counts each subject once. */
export const assignedSubjectCountOptions = () => queryOptions({ queryKey: ['teacher-subjects', 'counts'], queryFn: () =>
  exact(supabase.from('subjects').select('id, teacher_subjects!inner(id)', head)) });

export const scriptCountsOptions = (examId: string, programId: string, semester: number) => queryOptions({
  queryKey: ['answer-scripts', examId, 'counts', programId, semester], queryFn: async () => {
    const expectedStudents = () => supabase.from('students').select('id', head).eq('is_active', true).eq('program_id', programId).eq('semester', semester);
    const [expected, uploaded, covered] = await Promise.all([
      exact(expectedStudents()),
      exact(supabase.from('answer_scripts').select('id', head).eq('exam_id', examId)),
      exact(supabase.from('students').select('id, answer_scripts!inner(id)', head).eq('is_active', true).eq('program_id', programId).eq('semester', semester).eq('answer_scripts.exam_id', examId)),
    ]);
    return { expected, uploaded, missing: Math.max(expected - covered, 0) };
  } });
