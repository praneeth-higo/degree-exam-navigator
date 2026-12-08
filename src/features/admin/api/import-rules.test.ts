import { describe, expect, it } from 'vitest';
import { checkRows } from '@/components/data/import-types';
import { scheduleCsvSchema } from './cycle-schema';
import { pdfProblemFromParts, maxPdfBytes } from './files';
import { studentCsvSchema, subjectCsvSchema } from './master-schema';
import { matchPapers, paperCsvSchema, type PaperCsvRow } from './paper-schema';

const pdfHead = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);
describe('Import row checks', () => {
  it('accepts a valid subject row and normalises codes', () => {
    const { valid } = checkRows([{ code: 'cs101', name: 'Programming', program_code: 'bsc-cs', semester: '1' }], subjectCsvSchema);
    expect(valid).toEqual([{ code: 'CS101', name: 'Programming', program_code: 'BSC-CS', semester: 1, row: 2 }]);
  });
  it('flags student rows with a bad email or semester and reports the file line', () => {
    const base = { roll_no: '24cs001', full_name: 'Sample', email: 'Sample@Example.invalid', program_code: 'BSC-CS', semester: '1' };
    const { checked, valid } = checkRows([base, { ...base, email: 'not-an-email' }, { ...base, semester: '13' }], studentCsvSchema);
    expect(valid.map(row => [row.row, row.roll_no, row.email])).toEqual([[2, '24CS001', 'sample@example.invalid']]);
    expect(checked.map(row => Boolean(row.error))).toEqual([false, true, true]);
  });
  it('requires schedule dates as real YYYY-MM-DD dates, HH:MM times and an end after the start', () => {
    const schema = scheduleCsvSchema('Mid 1');
    const row = { assessment: 'mid 1', subject_code: 'CS101', exam_date: '2027-02-15', start_time: '10:00', end_time: '12:00', venue: 'Hall A', max_marks: '50' };
    expect(schema.safeParse(row).success).toBe(true);
    expect(schema.safeParse({ ...row, exam_date: '2027-02-30' }).success).toBe(false);
    expect(schema.safeParse({ ...row, exam_date: '15/02/2027' }).success).toBe(false);
    expect(schema.safeParse({ ...row, start_time: '10am' }).success).toBe(false);
    expect(schema.safeParse({ ...row, end_time: '09:00' }).success).toBe(false);
    expect(schema.safeParse({ ...row, assessment: 'Final' }).success).toBe(false);
  });
});
describe('PDF upload rules', () => {
  it('accepts only real PDFs of at most 10 MB', () => {
    expect(pdfProblemFromParts('paper.pdf', 'application/pdf', maxPdfBytes, pdfHead)).toBeNull();
    expect(pdfProblemFromParts('paper.pdf', 'application/pdf', maxPdfBytes + 1, pdfHead)).toContain('10 MB');
    expect(pdfProblemFromParts('paper.docx', 'application/pdf', 100, pdfHead)).toContain('not a PDF');
    expect(pdfProblemFromParts('paper.pdf', 'image/png', 100, pdfHead)).toContain('not a PDF');
    expect(pdfProblemFromParts('paper.pdf', 'application/pdf', 100, new Uint8Array([1, 2, 3, 4, 5]))).toContain('real PDF');
  });
});
describe('Bulk past-paper matching', () => {
  it('pairs files and metadata by file name and lists the rest for fixing', () => {
    const row = (file_name: string, line: number): PaperCsvRow => ({ ...paperCsvSchema.parse({ file_name, subject_code: 'CS101', year: '2025', assessment: 'Final', title: 'Paper' }), row: line });
    const result = matchPapers([{ name: 'A.PDF' }, { name: 'orphan.pdf' }], [row('a.pdf', 2), row('missing.pdf', 3), row('a.pdf', 4)]);
    expect(result.matched.map(pair => [pair.file.name, pair.row.row])).toEqual([['A.PDF', 2]]);
    expect(result.unmatchedFiles.map(file => file.name)).toEqual(['orphan.pdf']);
    expect(result.unmatchedRows.map(entry => entry.row)).toEqual([3, 4]);
  });
});
