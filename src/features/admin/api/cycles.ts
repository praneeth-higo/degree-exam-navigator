import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { dbMessage } from './db-errors';
import { readSummary } from './master-data';
import { removeStoredFile, uploadPdf } from './files';
import type { AssessmentInput, CycleInput, ExamInput, ScheduleCsvRow } from './cycle-schema';

export type Cycle = Tables<'exam_cycles'>;
export type Assessment = Tables<'assessments'>;
export type Exam = Tables<'exams'>;

export const cyclesOptions = () => queryOptions({ queryKey: ['exam-cycles'], queryFn: async (): Promise<Cycle[]> => {
  const { data, error } = await supabase.from('exam_cycles').select('*').order('created_at', { ascending: false });
  if (error) throw new Error('Could not load exam cycles. Please try again.');
  return data;
} });
export const assessmentsOptions = (cycleId: string) => queryOptions({ queryKey: ['assessments', cycleId], queryFn: async (): Promise<Assessment[]> => {
  const { data, error } = await supabase.from('assessments').select('*').eq('cycle_id', cycleId).order('sort_order').order('name');
  if (error) throw new Error('Could not load assessments. Please try again.');
  return data;
} });
export const examsOptions = (assessmentId: string) => queryOptions({ queryKey: ['exams', assessmentId], queryFn: async (): Promise<Exam[]> => {
  const { data, error } = await supabase.from('exams').select('*').eq('assessment_id', assessmentId).order('exam_date').order('start_time');
  if (error) throw new Error('Could not load the schedule. Please try again.');
  return data;
} });

export async function saveCycle(values: CycleInput, id?: string) {
  const { error } = id ? await supabase.from('exam_cycles').update(values).eq('id', id) : await supabase.from('exam_cycles').insert(values);
  if (error) throw new Error(dbMessage(error, 'Could not save the cycle. Please try again.', 'A cycle with this name already exists.'));
}
export async function saveAssessment(cycleId: string, values: AssessmentInput, id?: string) {
  const { error } = id ? await supabase.from('assessments').update(values).eq('id', id) : await supabase.from('assessments').insert({ ...values, cycle_id: cycleId });
  if (error) throw new Error(dbMessage(error, 'Could not save the assessment. Please try again.', 'This cycle already has an assessment with this name.'));
}
export async function updateExam(id: string, values: ExamInput) {
  const { error } = await supabase.from('exams').update({ ...values, venue: values.venue || null }).eq('id', id);
  if (error) throw new Error(dbMessage(error, 'Could not save the exam. Please try again.'));
}
export async function deleteExam(id: string) {
  const { error } = await supabase.from('exams').delete().eq('id', id);
  if (error) throw new Error(dbMessage(error, 'Could not delete the exam. Please try again.'));
}
export async function importSchedule(assessmentId: string, rows: ScheduleCsvRow[]) {
  const { data, error } = await supabase.rpc('import_schedule', { _assessment_id: assessmentId, _rows: rows });
  return readSummary(data, Boolean(error));
}
/** Stores the official schedule PDF and links it to the assessment, replacing any earlier copy. */
export async function uploadSchedulePdf(assessment: Assessment, file: File) {
  const path = await uploadPdf('schedule-pdfs', assessment.id, file);
  const { error } = await supabase.from('assessments').update({ schedule_pdf_path: path }).eq('id', assessment.id);
  if (error) { await removeStoredFile('schedule-pdfs', path); throw new Error('The PDF was not linked to the assessment. Please try again.'); }
  if (assessment.schedule_pdf_path) await removeStoredFile('schedule-pdfs', assessment.schedule_pdf_path);
}
