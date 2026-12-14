import { z } from 'zod';
export const recordEntities = ['programme', 'subject', 'student', 'cycle', 'assessment', 'exam', 'script', 'paper'] as const;
export type RecordEntity = typeof recordEntities[number];
export const editAccountSchema = z.object({ targetId: z.uuid(), full_name: z.string().trim().min(1, 'Enter a full name.').max(120, 'Name is too long.') });
export const deleteAccountSchema = z.object({ targetId: z.uuid() });
export const deletedFilesSchema = z.object({ files: z.array(z.object({ bucket: z.enum(['answer-scripts', 'question-papers', 'schedule-pdfs']), path: z.string() })) });
