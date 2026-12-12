import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { openSignedFile } from '@/lib/signed-file';
import type { PaperRow, SubjectRow } from './paper-filters';
import { signedLinkSeconds } from './schedule';

/** Past papers for reading only; uploads stay on the admin screen. */
export const browsePapersOptions = () => queryOptions({ queryKey: ['past-papers-browse'], queryFn: async (): Promise<PaperRow[]> => {
  const { data, error } = await supabase.from('question_papers').select('id, title, year, assessment_label, file_path, subject_id, created_at')
    .order('year', { ascending: false }).order('created_at', { ascending: false }).limit(1000);
  if (error) throw new Error('Could not load past papers. Please try again.');
  return data;
} });
export const subjectLookupOptions = () => queryOptions({ queryKey: ['subject-lookup'], queryFn: async (): Promise<SubjectRow[]> => {
  const { data, error } = await supabase.from('subjects').select('id, code, name, program_id').order('code').limit(2000);
  if (error) throw new Error('Could not load subjects. Please try again.');
  return data;
} });
/** Opens a past paper in a new tab through a link that expires after 5 minutes. */
export const openPaper = (path: string) => openSignedFile('question-papers', path, signedLinkSeconds);
