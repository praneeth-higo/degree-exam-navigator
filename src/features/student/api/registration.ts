import { queryOptions, type QueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

export type RegisterableExam = Database['public']['Functions']['list_registerable_exams']['Returns'][number];
const line = z.object({ registration_id: z.string(), exam_id: z.string(), subject_code: z.string(), subject_name: z.string(), assessment_name: z.string(), fee_amount: z.number() });
const registeredSchema = z.object({ registrations: z.array(line), total: z.number() });
const paidSchema = z.object({ payment_id: z.string(), reference: z.string(), amount: z.number(), paid_at: z.string(), exams: z.array(line) });
export type RegistrationResult = z.infer<typeof registeredSchema>;
export type PaymentResult = z.infer<typeof paidSchema>;
export interface MyRegistration {
  id: string; status: string; fee: number; payment_id: string | null; subject_code: string; subject_name: string;
  assessment: string; exam_date: string; start_time: string; end_time: string; venue: string | null;
}
export interface MyPayment { id: string; reference: string; amount: number; status: string; paid_at: string }

/** The database's own refusal text (rules it raised on purpose); anything else gets the fallback. */
const serverMessage = (error: { code?: string; message: string }, fallback: string) => error.code === 'P0001' || error.code === '42501' ? error.message : fallback;

/** Exams the signed-in student may register for, with any existing registration; decided by the database. */
export const registerableExamsOptions = () => queryOptions({ queryKey: ['registerable-exams'], queryFn: async (): Promise<RegisterableExam[]> => {
  const { data, error } = await supabase.rpc('list_registerable_exams');
  if (error) throw new Error('Could not load the exams open for registration. Please try again.');
  return data;
} });
export const myRegistrationsOptions = () => queryOptions({ queryKey: ['my-registrations'], queryFn: async (): Promise<MyRegistration[]> => {
  const { data, error } = await supabase.from('exam_registrations')
    .select('id, status, fee_amount, payment_id, exams(exam_date, start_time, end_time, venue, subjects(code, name), assessments(name))').order('created_at').limit(500);
  if (error) throw new Error('Could not load your registrations. Please try again.');
  return data.map(row => ({
    id: row.id, status: row.status, fee: row.fee_amount, payment_id: row.payment_id, subject_code: row.exams?.subjects?.code ?? '—', subject_name: row.exams?.subjects?.name ?? '',
    assessment: row.exams?.assessments?.name ?? '', exam_date: row.exams?.exam_date ?? '', start_time: row.exams?.start_time ?? '', end_time: row.exams?.end_time ?? '', venue: row.exams?.venue ?? null,
  }));
} });
export const myPaymentsOptions = () => queryOptions({ queryKey: ['my-payments'], queryFn: async (): Promise<MyPayment[]> => {
  const { data, error } = await supabase.from('payments').select('id, reference, amount, status, paid_at').order('paid_at', { ascending: false }).limit(200);
  if (error) throw new Error('Could not load your payments. Please try again.');
  return data;
} });
/** Registers the chosen exams. Only ids are sent; fees are copied from the exams by the database. */
export async function registerForExams(examIds: string[]): Promise<RegistrationResult> {
  const { data, error } = await supabase.rpc('register_for_exams', { _exam_ids: examIds });
  if (error) throw new Error(serverMessage(error, 'Could not register the exams. Please try again.'));
  const parsed = registeredSchema.safeParse(data);
  if (!parsed.success) throw new Error('The registration was saved but its summary could not be read. Refresh the page.');
  return parsed.data;
}
/** Demo payment. Only registration ids are sent; the amount is added up by the database. */
export async function mockPay(registrationIds: string[]): Promise<PaymentResult> {
  const { data, error } = await supabase.rpc('mock_pay', { _registration_ids: registrationIds });
  if (error) throw new Error(serverMessage(error, 'The payment could not be completed. Nothing was charged.'));
  const parsed = paidSchema.safeParse(data);
  if (!parsed.success) throw new Error('The payment was recorded but its summary could not be read. Open History to check.');
  return parsed.data;
}
export const refreshRegistrations = (client: QueryClient) => Promise.all(['registerable-exams', 'my-registrations', 'my-payments'].map(key => client.invalidateQueries({ queryKey: [key] })));
