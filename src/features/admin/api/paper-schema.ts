import { z } from 'zod';
import { codeField, nameField } from './master-schema';

const year = z.coerce.number({ error: 'Year must be a number from 1990 to 2100.' }).int('Year must be a whole number.').min(1990, 'Year must be 1990 or later.').max(2100, 'Year must be 2100 or earlier.');
const label = z.string().trim().max(60, 'Assessment label is too long.');
export const paperSchema = z.object({ subject_id: z.uuid('Choose a subject.'), year, assessment_label: label, title: nameField('Title', 160) });
export const paperCsvSchema = z.object({
  file_name: z.string().trim().min(1, 'File name is required.').regex(/\.pdf$/i, 'File name must end in .pdf.'),
  subject_code: codeField('Subject code'), year, assessment: label, title: nameField('Title', 160),
});
export type PaperInput = z.infer<typeof paperSchema>;
export type PaperCsvRow = z.infer<typeof paperCsvSchema> & { row: number };
export const paperCsvColumns = ['file_name', 'subject_code', 'year', 'assessment', 'title'] as const;

export interface PaperMatch<F> { file: F; row: PaperCsvRow }
/** Pairs dropped PDFs with metadata rows by file name (case-insensitive); the rest are listed for fixing. */
export function matchPapers<F extends { name: string }>(files: readonly F[], rows: readonly PaperCsvRow[]) {
  const byName = new Map<string, F>();
  for (const file of files) byName.set(file.name.trim().toLowerCase(), file);
  const used = new Set<string>();
  const matched: PaperMatch<F>[] = []; const unmatchedRows: PaperCsvRow[] = [];
  for (const row of rows) {
    const key = row.file_name.toLowerCase(); const file = byName.get(key);
    if (file && !used.has(key)) { used.add(key); matched.push({ file, row }); } else unmatchedRows.push(row);
  }
  const unmatchedFiles = files.filter(file => !used.has(file.name.trim().toLowerCase()));
  return { matched, unmatchedFiles, unmatchedRows };
}
