import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface ScriptRow { id: string; student_id: string; file_path: string; file_size: number | null; status: string; uploaded_at: string; roll_no: string; full_name: string }
export const scriptStatusLabel: Record<string, string> = { uploaded: 'Uploaded', in_evaluation: 'In evaluation', submitted: 'Submitted', published: 'Published' };
export const scriptUrlSeconds = 300;
const pageSize = 1000;

/** Scripts recorded for one exam, with the student's roll number and name (admins only; teachers use their own list). */
export const scriptsOptions = (examId: string) => queryOptions({ queryKey: ['answer-scripts', examId], queryFn: async (): Promise<ScriptRow[]> => {
  const all: ScriptRow[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase.from('answer_scripts').select('id, student_id, file_path, file_size, status, uploaded_at, students(roll_no, full_name)')
      .eq('exam_id', examId).order('uploaded_at', { ascending: false }).range(from, from + pageSize - 1);
    if (error) throw new Error('Could not load the answer scripts. Please try again.');
    all.push(...data.map(({ students, ...row }) => ({ ...row, roll_no: students?.roll_no ?? '—', full_name: students?.full_name ?? '—' })));
    if (data.length < pageSize) return all;
  }
} });

const knownRefusals = ['Student not found', "Student is not in this subject's programme and semester", 'File name does not match the roll number and subject code',
  'File must be between 1 byte and 15 MB', 'The file has not been uploaded', 'This script is already in evaluation and cannot be replaced', 'Exam not found', 'Administrator access required'];
/** Records an uploaded script. The database re-checks the student, the class, the file name and whether replacing is still allowed. */
export async function registerScript(examId: string, roll: string, path: string, size: number) {
  const { data, error } = await supabase.rpc('register_script', { _exam_id: examId, _roll_no: roll, _file_path: path, _file_size: size });
  if (error) throw new Error(knownRefusals.includes(error.message) ? `${error.message}.` : 'The script was uploaded but could not be recorded. Retry.');
  return data === 'replaced' ? 'replaced' as const : 'created' as const;
}
