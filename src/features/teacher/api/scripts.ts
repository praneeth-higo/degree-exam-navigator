import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { openSignedFile } from '@/lib/signed-file';

export type AssignedExam = Database['public']['Functions']['my_assigned_exams']['Returns'][number];
type RawScript = Database['public']['Functions']['list_my_scripts']['Returns'][number];
/** One script as a teacher sees it: roll number, marks and batch state, never the student's name or email. */
export type MyScript = Omit<RawScript, 'marks' | 'return_remark' | 'batch_submitted_at' | 'batch_published_at'> & {
  marks: number | null; return_remark: string | null; batch_submitted_at: string | null; batch_published_at: string | null;
};
const scriptUrlSeconds = 300;
/** The database's own refusal text (rules it raised on purpose); anything else gets the fallback. */
const serverMessage = (error: { code?: string; message: string }, fallback: string) => error.code === 'P0001' || error.code === '42501' ? error.message : fallback;

/** Exams of the subjects assigned to the signed-in teacher; the database decides which those are. */
export const assignedExamsOptions = () => queryOptions({ queryKey: ['my-assigned-exams'], queryFn: async (): Promise<AssignedExam[]> => {
  const { data, error } = await supabase.rpc('my_assigned_exams');
  if (error) throw new Error('Could not load your assigned exams. Please try again.');
  return data;
} });
/** Scripts of every assigned exam with marks and batch state. */
export const myScriptsOptions = () => queryOptions({ queryKey: ['my-scripts'], queryFn: async (): Promise<MyScript[]> => {
  const { data, error } = await supabase.rpc('list_my_scripts');
  if (error) throw new Error('Could not load the scripts. Please try again.');
  return data as MyScript[];
} });
/** Saves the total marks of one script; the database checks the assignment, the range and the batch lock. */
export async function saveMarks(scriptId: string, marks: number) {
  const { error } = await supabase.rpc('save_marks', { _script_id: scriptId, _marks: marks });
  if (error) throw new Error(serverMessage(error, 'Could not save the marks. Please try again.'));
}
/** Sends the exam's marks to the admin for approval; marks are locked from then on. */
export async function submitResultBatch(examId: string) {
  const { error } = await supabase.rpc('submit_result_batch', { _exam_id: examId });
  if (error) throw new Error(serverMessage(error, 'Could not submit the results. Please try again.'));
}
/** Opens a script in a new tab through a link that expires after 5 minutes. */
export function openMyScript(scriptId: string) {
  return openSignedFile('answer-scripts', async () => {
    const { data, error } = await supabase.from('answer_scripts').select('file_path').eq('id', scriptId).single();
    if (error || !data) throw new Error('Script not available');
    return data.file_path;
  }, scriptUrlSeconds);
}
