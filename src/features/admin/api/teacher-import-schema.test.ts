import { describe, expect, it } from 'vitest';
import { splitCodes, teacherCsvSchema, teacherImportInput, temporaryPasswordSchema } from './teacher-import-schema';

const row = { full_name: 'Teacher ECE1', email: 'Teacher.ECE1@college.in', subject_codes: 'ece1011; ECE1012;ECE1011' };
describe('teacher import rules', () => {
  it('splits subject codes on semicolons, upper-cases them and drops repeats', () => {
    expect(splitCodes(' ece1011; ECE1012;;ECE1011 ')).toEqual(['ECE1011', 'ECE1012']);
    expect(teacherCsvSchema().parse(row)).toEqual({ full_name: 'Teacher ECE1', email: 'teacher.ece1@college.in', subject_codes: ['ECE1011', 'ECE1012'] });
  });
  it('rejects a row with a missing name, an invalid email or no subject code', () => {
    expect(teacherCsvSchema().safeParse({ ...row, full_name: ' ' }).success).toBe(false);
    expect(teacherCsvSchema().safeParse({ ...row, email: 'not-an-email' }).success).toBe(false);
    expect(teacherCsvSchema().safeParse({ ...row, subject_codes: ' ; ' }).success).toBe(false);
  });
  it('rejects the whole row when any subject code is unknown', () => {
    const result = teacherCsvSchema(new Set(['ECE1011'])).safeParse(row);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Unknown subject code: ECE1012.');
  });
  it('needs a temporary password of at least 10 characters', () => {
    expect(temporaryPasswordSchema.safeParse('123456789').success).toBe(false);
    expect(temporaryPasswordSchema.safeParse('1234567890').success).toBe(true);
  });
  it('accepts at most 100 rows per import', () => {
    const rows = (count: number) => Array.from({ length: count }, (_, index) => ({ row: index + 2, full_name: 'T', email: `t${index}@college.in`, subject_codes: ['CSE1011'] }));
    expect(teacherImportInput.safeParse({ password: 'long-enough-1', rows: rows(100) }).success).toBe(true);
    expect(teacherImportInput.safeParse({ password: 'long-enough-1', rows: rows(101) }).success).toBe(false);
  });
});
