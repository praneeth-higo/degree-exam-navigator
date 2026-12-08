import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { importSummarySchema, type ImportSummary } from '@/components/data/import-types';
import { dbMessage } from './db-errors';
import type { ProgramInput, StudentCsvRow, StudentInput, SubjectCsvRow, SubjectInput } from './master-schema';

export type Program = Tables<'programs'>;
export type Subject = Tables<'subjects'>;
export type Student = Tables<'students'>;
const pageSize = 1000;

export const programsOptions = () => queryOptions({ queryKey: ['programs'], queryFn: async (): Promise<Program[]> => {
  const { data, error } = await supabase.from('programs').select('*').order('code');
  if (error) throw new Error('Could not load programmes. Please try again.');
  return data;
} });
export const subjectsOptions = () => queryOptions({ queryKey: ['subjects'], queryFn: async (): Promise<Subject[]> => {
  const all: Subject[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase.from('subjects').select('*').order('code').range(from, from + pageSize - 1);
    if (error) throw new Error('Could not load subjects. Please try again.');
    all.push(...data); if (data.length < pageSize) return all;
  }
} });
export const studentsOptions = () => queryOptions({ queryKey: ['students'], queryFn: async (): Promise<Student[]> => {
  const all: Student[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase.from('students').select('*').order('roll_no').range(from, from + pageSize - 1);
    if (error) throw new Error('Could not load students. Please try again.');
    all.push(...data); if (data.length < pageSize) return all;
  }
} });

export async function saveProgram(values: ProgramInput, id?: string) {
  const { error } = id ? await supabase.from('programs').update(values).eq('id', id) : await supabase.from('programs').insert(values);
  if (error) throw new Error(dbMessage(error, 'Could not save the programme. Please try again.', 'A programme with this code already exists.'));
}
export async function saveSubject(values: SubjectInput, id?: string) {
  const { error } = id ? await supabase.from('subjects').update(values).eq('id', id) : await supabase.from('subjects').insert(values);
  if (error) throw new Error(dbMessage(error, 'Could not save the subject. Please try again.', 'A subject with this code already exists.'));
}
export async function saveStudent(values: StudentInput, id?: string) {
  const { error } = id ? await supabase.from('students').update(values).eq('id', id) : await supabase.from('students').insert(values);
  if (error) throw new Error(dbMessage(error, 'Could not save the student. Please try again.', 'Another student already has this roll number or email.'));
}
function readSummary(data: unknown, failed: boolean): ImportSummary {
  const summary = importSummarySchema.safeParse(data);
  if (failed || !summary.success) throw new Error('The import could not be completed. Nothing was saved.');
  return summary.data;
}
export async function importSubjects(rows: SubjectCsvRow[]) {
  const { data, error } = await supabase.rpc('import_subjects', { _rows: rows });
  return readSummary(data, Boolean(error));
}
export async function importStudents(rows: StudentCsvRow[]) {
  const { data, error } = await supabase.rpc('import_students', { _rows: rows });
  return readSummary(data, Boolean(error));
}
export { readSummary };
