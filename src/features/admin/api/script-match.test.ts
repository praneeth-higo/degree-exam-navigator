import { describe, expect, it } from 'vitest';
import { matchScripts, maxScriptBytes, scriptPath, type FileFacts, type MatchContext } from './script-match';

const context: MatchContext = {
  subjectCode: 'CS101',
  classRolls: new Set(['24CS001', '24CS002', '24CS003']),
  allRolls: new Set(['24CS001', '24CS002', '24CS003', '24EC009']),
  uploaded: new Map([['24CS002', 'uploaded'], ['24CS003', 'in_evaluation']]),
};
const pdf = (name: string, extra: Partial<FileFacts> = {}): FileFacts => ({ name, size: 1000, isPdf: true, ...extra });
const statusOf = (file: FileFacts) => matchScripts([file], context)[0]?.status;

describe('answer script file matching', () => {
  it('marks a correctly named PDF of a student in the class as ready, ignoring case', () => {
    expect(matchScripts([pdf('24cs001_cs101.PDF')], context)).toEqual([{ name: '24cs001_cs101.PDF', roll: '24CS001', status: 'ready' }]);
  });
  it('reports a roll number the college does not have', () => { expect(statusOf(pdf('99XX999_CS101.pdf'))).toBe('not_found'); });
  it('reports a file named for another subject', () => { expect(statusOf(pdf('24CS001_MA101.pdf'))).toBe('wrong_subject'); });
  it("reports a student outside the subject's programme and semester", () => { expect(statusOf(pdf('24EC009_CS101.pdf'))).toBe('not_in_class'); });
  it('offers replacement only while the stored script is still "uploaded"', () => {
    expect(statusOf(pdf('24CS002_CS101.pdf'))).toBe('replace');
    expect(statusOf(pdf('24CS003_CS101.pdf'))).toBe('locked');
  });
  it('rejects a file that is not really a PDF, even with a .pdf name', () => {
    expect(statusOf(pdf('24CS001_CS101.pdf', { isPdf: false }))).toBe('not_pdf');
    expect(statusOf(pdf('24CS001_CS101.docx'))).toBe('not_pdf');
  });
  it('rejects files over 15 MB and accepts exactly 15 MB', () => {
    expect(statusOf(pdf('24CS001_CS101.pdf', { size: maxScriptBytes + 1 }))).toBe('too_large');
    expect(statusOf(pdf('24CS001_CS101.pdf', { size: maxScriptBytes }))).toBe('ready');
  });
  it('flags the second file for the same student in one batch', () => {
    expect(matchScripts([pdf('24CS001_CS101.pdf'), pdf('24cs001_CS101.pdf')], context).map(match => match.status)).toEqual(['ready', 'duplicate']);
  });
  it('stores scripts at {exam}/{ROLLNO}_{SUBJECTCODE}.pdf', () => { expect(scriptPath('exam-1', '24cs001', 'cs101')).toBe('exam-1/24CS001_CS101.pdf'); });
});
