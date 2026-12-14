import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { removeStoredFile, uploadPdf } from './files';
import type { PaperInput } from './paper-schema';

export type QuestionPaper = Tables<'question_papers'>;
export const papersOptions = () => queryOptions({ queryKey: ['question-papers'], queryFn: async (): Promise<QuestionPaper[]> => {
  const { data, error } = await supabase.from('question_papers').select('*').order('year', { ascending: false }).order('created_at', { ascending: false }).limit(1000);
  if (error) throw new Error('Could not load past papers. Please try again.');
  return data;
} });
/** Uploads the PDF, then records it; the uploader is taken from the signed-in session by the database. */
export async function uploadPaper(file: File, values: PaperInput, subjectCode: string) {
  const path = await uploadPdf('question-papers', `${subjectCode}/${values.year}`, file);
  const { error } = await supabase.from('question_papers').insert({
    subject_id: values.subject_id, year: values.year, assessment_label: values.assessment_label || null, title: values.title, file_path: path,
  });
  if (error) { await removeStoredFile('question-papers', path); throw new Error(`Could not save ${file.name}. Please try again.`); }
}

export async function updatePaper(id: string, values: PaperInput) {
  const { error } = await supabase.from('question_papers').update({ ...values, assessment_label: values.assessment_label || null }).eq('id', id);
  if (error) throw new Error('Could not update the paper details. Please try again.');
}
