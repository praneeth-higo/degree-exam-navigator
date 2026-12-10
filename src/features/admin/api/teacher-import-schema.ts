import { z } from 'zod';
import { codeField, emailField, nameField } from './master-schema';

export const maxTeacherRows = 100;
export const teacherCsvColumns = ['full_name', 'email', 'subject_codes'] as const;
/** One CSV cell of subject codes separated by semicolons, upper-cased and without repeats. */
export const splitCodes = (text: string) => [...new Set(text.split(';').map(code => code.trim().toUpperCase()).filter(Boolean))];
const codesField = z.array(codeField('Subject code')).min(1, 'List at least one subject code.').max(30, 'List at most 30 subject codes.');

/** The row as the server accepts it. */
export const teacherRowSchema = z.object({ full_name: nameField('Full name'), email: emailField, subject_codes: codesField });
/** The row as it is in the CSV. Known codes, when loaded, are checked in the preview; the server checks every code again. */
export const teacherCsvSchema = (known?: ReadonlySet<string>) => z.object({
  full_name: nameField('Full name'), email: emailField, subject_codes: z.string().transform(splitCodes).pipe(codesField),
}).superRefine((row, context) => {
  const unknown = known ? row.subject_codes.filter(code => !known.has(code)) : [];
  if (unknown.length) context.addIssue({ code: 'custom', message: `Unknown subject ${unknown.length === 1 ? 'code' : 'codes'}: ${unknown.join(', ')}.` });
});
export const temporaryPasswordSchema = z.string().min(10, 'Use at least 10 characters.').max(72, 'Use at most 72 characters.');
/** Rows arrive loosely typed on purpose: the server validates each one itself so one bad row cannot fail the others. */
export const teacherImportInput = z.object({
  password: temporaryPasswordSchema,
  rows: z.array(z.object({ row: z.number().int().min(1).max(100000), full_name: z.string().max(500), email: z.string().max(500), subject_codes: z.array(z.string().max(100)).max(100) }))
    .min(1, 'There are no rows to import.').max(maxTeacherRows, `Import at most ${maxTeacherRows} teachers at a time.`),
});
export type TeacherImportInput = z.infer<typeof teacherImportInput>;
export type TeacherCsvRow = z.infer<typeof teacherRowSchema> & { row: number };
export type TeacherRowStatus = 'created' | 'assigned' | 'skipped' | 'rejected';
export interface TeacherRowResult { row: number; email: string; status: TeacherRowStatus; message: string; added: number }
export interface TeacherImportOutcome { results: TeacherRowResult[]; created: number; matched: number; assignments: number; rejected: number }
