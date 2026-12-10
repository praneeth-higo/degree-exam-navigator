import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { dbMessage } from './db-errors';

export interface Assignment { id: string; teacher_id: string; subject_id: string }
const pageSize = 1000;

export const assignmentsOptions = () => queryOptions({ queryKey: ['teacher-subjects'], queryFn: async (): Promise<Assignment[]> => {
  const all: Assignment[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase.from('teacher_subjects').select('id, teacher_id, subject_id').order('created_at').range(from, from + pageSize - 1);
    if (error) throw new Error('Could not load evaluator assignments. Please try again.');
    all.push(...data); if (data.length < pageSize) return all;
  }
} });
/** The database checks the caller is an admin, that the account is a teacher, and writes the audit entry. */
export async function assignTeacher(subjectId: string, teacherId: string) {
  const { error } = await supabase.from('teacher_subjects').insert({ subject_id: subjectId, teacher_id: teacherId });
  if (error) throw new Error(error.code === '23514' ? 'Only teacher accounts can be assigned to a subject.' : dbMessage(error, 'Could not assign the teacher. Please try again.', 'This teacher is already assigned to the subject.'));
}
export async function removeAssignment(id: string) {
  const { error } = await supabase.from('teacher_subjects').delete().eq('id', id);
  if (error) throw new Error(dbMessage(error, 'Could not remove the teacher. Please try again.'));
}
