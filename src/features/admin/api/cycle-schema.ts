import { z } from 'zod';
import { codeField, nameField } from './master-schema';

const marks = z.coerce.number({ error: 'Max marks must be a number from 1 to 1000.' }).int('Max marks must be a whole number.').min(1, 'Max marks must be a number from 1 to 1000.').max(1000, 'Max marks must be a number from 1 to 1000.');
const realDate = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Exam date must be YYYY-MM-DD.').refine(value => {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, 'Exam date is not a real date.');
const clock = (label: string) => z.string().trim().regex(/^([01]\d|2[0-3]):[0-5]\d$/, `${label} must be HH:MM (24-hour).`);
const feeMessage = 'Fee must be 0 or more, in rupees (at most 2 decimals).';
export const feeField = z.coerce.number({ error: feeMessage }).min(0, feeMessage).max(999999.99, 'Fee is too large.').refine(value => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6, feeMessage);
const venue = z.string().trim().max(120, 'Venue is too long.');
const endsAfterStart = (value: { start_time: string; end_time: string }) => value.end_time > value.start_time;

export const cycleStatuses = ['draft', 'active', 'closed'] as const;
export const assessmentKinds = ['mid', 'final', 'other'] as const;
export const examTypes = ['theory', 'lab', 'online'] as const;
export const cycleSchema = z.object({ name: nameField('Cycle name'), status: z.enum(cycleStatuses, { error: 'Choose a status.' }) });
export const assessmentSchema = z.object({
  name: nameField('Assessment name', 60), kind: z.enum(assessmentKinds, { error: 'Choose a kind.' }), max_marks: marks,
  sort_order: z.coerce.number({ error: 'Order must be a number.' }).int('Order must be a whole number.').min(0, 'Order cannot be negative.').max(999, 'Order is too large.'),
});
export const examSchema = z.object({ exam_date: realDate, start_time: clock('Start time'), end_time: clock('End time'), venue, max_marks: marks, fee_amount: feeField, type: z.enum(examTypes, { error: 'Choose a type.' }) })
  .refine(endsAfterStart, { path: ['end_time'], message: 'End time must be after start time.' });
/** Schedule CSV rows must name the assessment they are imported into. */
export const scheduleCsvSchema = (assessmentName: string) => z.object({
  assessment: z.string().trim().refine(value => value.toLowerCase() === assessmentName.toLowerCase(), `Assessment must be "${assessmentName}".`),
  subject_code: codeField('Subject code'), exam_date: realDate, start_time: clock('Start time'), end_time: clock('End time'), venue, max_marks: marks,
  /** Optional: a blank or absent fee keeps the exam's existing fee. */
  fee: z.string().trim().regex(/^(\d{1,6}(\.\d{1,2})?)?$/, feeMessage).optional(),
}).refine(endsAfterStart, { path: ['end_time'], message: 'End time must be after start time.' });

export type CycleInput = z.infer<typeof cycleSchema>;
export type AssessmentInput = z.infer<typeof assessmentSchema>;
export type ExamInput = z.infer<typeof examSchema>;
export type ScheduleCsvRow = z.infer<ReturnType<typeof scheduleCsvSchema>> & { row: number };
export const scheduleCsvColumns = ['assessment', 'subject_code', 'exam_date', 'start_time', 'end_time', 'venue', 'max_marks'] as const;
export const scheduleCsvOptionalColumns = ['fee'] as const;
