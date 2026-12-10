import { z } from 'zod';

export const codeField = (label: string) => z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9_-]{0,19}$/, `${label} needs 1–20 letters, numbers, - or _.`);
export const nameField = (label: string, max = 120) => z.string().trim().min(1, `${label} is required.`).max(max, `${label} is too long.`);
export const semesterField = z.coerce.number({ error: 'Semester must be a number from 1 to 12.' }).int('Semester must be a number from 1 to 12.').min(1, 'Semester must be a number from 1 to 12.').max(12, 'Semester must be a number from 1 to 12.');
const rollField = z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9/_-]{0,29}$/, 'Roll number needs 1–30 letters, numbers, /, - or _.');
export const emailField = z.string().trim().toLowerCase().max(254, 'Email is too long.').regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, 'Enter a valid email address.');
const programId = z.uuid('Choose a programme.');

export const programSchema = z.object({ code: codeField('Programme code'), name: nameField('Programme name') });
export const subjectSchema = z.object({ code: codeField('Subject code'), name: nameField('Subject name'), program_id: programId, semester: semesterField });
export const studentSchema = z.object({ roll_no: rollField, full_name: nameField('Full name'), email: emailField, program_id: programId, semester: semesterField });
export const subjectCsvSchema = z.object({ code: codeField('Subject code'), name: nameField('Subject name'), program_code: codeField('Programme code'), semester: semesterField });
export const studentCsvSchema = z.object({ roll_no: rollField, full_name: nameField('Full name'), email: emailField, program_code: codeField('Programme code'), semester: semesterField });
export const studentLoginsSchema = z.object({ password: z.string().min(8, 'Use at least 8 characters.').max(72, 'Use at most 72 characters.') });

export type ProgramInput = z.infer<typeof programSchema>;
export type SubjectInput = z.infer<typeof subjectSchema>;
export type StudentInput = z.infer<typeof studentSchema>;
export type SubjectCsvRow = z.infer<typeof subjectCsvSchema> & { row: number };
export type StudentCsvRow = z.infer<typeof studentCsvSchema> & { row: number };
export const subjectCsvColumns = ['code', 'name', 'program_code', 'semester'] as const;
export const studentCsvColumns = ['roll_no', 'full_name', 'email', 'program_code', 'semester'] as const;
