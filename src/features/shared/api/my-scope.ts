import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface MyStudent { id: string; roll_no: string; program_id: string; semester: number; programme_code: string; programme_name: string }

/** The signed-in user's id, read from the session and never from anything the page was sent. */
async function myUserId() {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error('Your session has ended. Please sign in again.');
  return id;
}
/** The student record linked to this login, or null when the examination office has not linked one. */
export const myStudentOptions = () => queryOptions({ queryKey: ['my-student'], queryFn: async (): Promise<MyStudent | null> => {
  const { data, error } = await supabase.from('students').select('id, roll_no, program_id, semester, programs(code, name)').eq('user_id', await myUserId()).maybeSingle();
  if (error) throw new Error('Could not load your student record. Please try again.');
  if (!data) return null;
  return { id: data.id, roll_no: data.roll_no, program_id: data.program_id, semester: data.semester, programme_code: data.programs?.code ?? '—', programme_name: data.programs?.name ?? '' };
} });
/** Ids of the subjects assigned to the signed-in teacher. */
export const myAssignedSubjectIdsOptions = () => queryOptions({ queryKey: ['my-assigned-subject-ids'], queryFn: async (): Promise<string[]> => {
  const { data, error } = await supabase.from('teacher_subjects').select('subject_id').eq('teacher_id', await myUserId());
  if (error) throw new Error('Could not load your assigned subjects. Please try again.');
  return data.map(row => row.subject_id);
} });
