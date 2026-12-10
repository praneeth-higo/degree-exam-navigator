import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { openSignedFile } from '@/lib/signed-file';

export type AssignedExam = Database['public']['Functions']['my_assigned_exams']['Returns'][number];
export type MyScript = Database['public']['Functions']['list_my_scripts']['Returns'][number];
const scriptUrlSeconds = 300;

/** Exams of the subjects assigned to the signed-in teacher; the database decides which those are. */
export const assignedExamsOptions = () => queryOptions({ queryKey: ['my-assigned-exams'], queryFn: async (): Promise<AssignedExam[]> => {
  const { data, error } = await supabase.rpc('my_assigned_exams');
  if (error) throw new Error('Could not load your assigned exams. Please try again.');
  return data;
} });
/** Scripts of one assigned exam: roll number, status and upload time only, never the student's name or email. */
export const myScriptsOptions = (examId: string) => queryOptions({ queryKey: ['my-scripts', examId], queryFn: async (): Promise<MyScript[]> => {
  const { data, error } = await supabase.rpc('list_my_scripts', { _exam_id: examId });
  if (error) throw new Error('Could not load the scripts. Please try again.');
  return data;
} });
/** Opens a script in a new tab through a link that expires after 5 minutes. */
export function openMyScript(scriptId: string) {
  return openSignedFile('answer-scripts', async () => {
    const { data, error } = await supabase.from('answer_scripts').select('file_path').eq('id', scriptId).single();
    if (error || !data) throw new Error('Script not available');
    return data.file_path;
  }, scriptUrlSeconds);
}
