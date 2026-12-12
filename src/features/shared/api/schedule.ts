import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { openSignedFile } from '@/lib/signed-file';

export interface ScheduleExam {
  id: string; subject_id: string; subject_code: string; subject_name: string; programme: string; semester: number;
  exam_date: string; start_time: string; end_time: string; venue: string | null;
}
export interface ScheduleGroup { id: string; name: string; cycle: string; pdf: string | null; exams: ScheduleExam[] }
export interface ActiveSchedule { hasActiveCycle: boolean; groups: ScheduleGroup[] }
const failed = 'Could not load the schedule. Please try again.';
export const signedLinkSeconds = 300;

/** Exams of every active cycle, grouped by assessment. The database returns only the exams this login may see. */
export const activeScheduleOptions = () => queryOptions({ queryKey: ['active-schedule'], queryFn: async (): Promise<ActiveSchedule> => {
  const cycles = await supabase.from('exam_cycles').select('id, name').eq('status', 'active').order('created_at');
  if (cycles.error) throw new Error(failed);
  if (cycles.data.length === 0) return { hasActiveCycle: false, groups: [] };
  const assessments = await supabase.from('assessments').select('id, name, cycle_id, schedule_pdf_path').in('cycle_id', cycles.data.map(cycle => cycle.id)).order('sort_order').order('name');
  if (assessments.error) throw new Error(failed);
  if (assessments.data.length === 0) return { hasActiveCycle: true, groups: [] };
  const exams = await supabase.from('exams').select('id, assessment_id, subject_id, exam_date, start_time, end_time, venue, subjects(code, name, semester, programs(code))')
    .in('assessment_id', assessments.data.map(assessment => assessment.id)).order('exam_date').order('start_time').limit(2000);
  if (exams.error) throw new Error(failed);
  return { hasActiveCycle: true, groups: assessments.data.map(assessment => ({
    id: assessment.id, name: assessment.name, pdf: assessment.schedule_pdf_path,
    cycle: cycles.data.find(cycle => cycle.id === assessment.cycle_id)?.name ?? '',
    exams: exams.data.filter(exam => exam.assessment_id === assessment.id).map(exam => ({
      id: exam.id, subject_id: exam.subject_id, subject_code: exam.subjects?.code ?? '—', subject_name: exam.subjects?.name ?? '',
      programme: exam.subjects?.programs?.code ?? '—', semester: exam.subjects?.semester ?? 0,
      exam_date: exam.exam_date, start_time: exam.start_time, end_time: exam.end_time, venue: exam.venue,
    })),
  })) };
} });
/** Keeps only the exams that pass the test and drops assessments left without any. */
export function narrowSchedule(groups: readonly ScheduleGroup[], keep: (exam: ScheduleExam) => boolean): ScheduleGroup[] {
  return groups.map(group => ({ ...group, exams: group.exams.filter(keep) })).filter(group => group.exams.length > 0);
}
/** Opens the official schedule PDF in a new tab through a link that expires after 5 minutes. */
export const openSchedulePdf = (path: string) => openSignedFile('schedule-pdfs', path, signedLinkSeconds);
