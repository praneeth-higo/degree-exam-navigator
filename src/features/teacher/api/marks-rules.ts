export type MarksCheck = { ok: true; value: number } | { ok: false; error: string };

/** Marks must be a number from 0 to the exam's maximum in steps of 0.5; anything else is never sent to the server. */
export function checkMarks(text: string, max: number): MarksCheck {
  const value = text.trim();
  if (value === '') return { ok: false, error: 'Enter marks.' };
  if (!/^\d+(\.\d+)?$/.test(value)) return { ok: false, error: `Enter a number from 0 to ${max}.` };
  const marks = Number(value);
  if (marks > max) return { ok: false, error: `Marks must be between 0 and ${max}.` };
  if (!Number.isInteger(marks * 2)) return { ok: false, error: 'Use steps of 0.5.' };
  return { ok: true, value: marks };
}
export interface MarksSummary { scripts: number; marked: number; average: number | null; highest: number | null; lowest: number | null }
export function summariseMarks(rows: readonly { marks: number | null }[]): MarksSummary {
  const marks = rows.flatMap(row => row.marks === null ? [] : [row.marks]);
  if (marks.length === 0) return { scripts: rows.length, marked: 0, average: null, highest: null, lowest: null };
  return { scripts: rows.length, marked: marks.length, average: Math.round(marks.reduce((sum, value) => sum + value, 0) / marks.length * 100) / 100, highest: Math.max(...marks), lowest: Math.min(...marks) };
}
export const marksLocked = (batchStatus: string) => batchStatus === 'pending_approval' || batchStatus === 'published';
/** Why results cannot be sent for approval yet, or null when they can. The server checks the same rules again. */
export function publishBlocker(input: { examCount: number; batchStatus: string; scripts: number; marked: number }): string | null {
  if (input.examCount !== 1) return 'Select an assessment and a subject';
  if (input.batchStatus === 'pending_approval') return 'Already submitted for admin approval';
  if (input.batchStatus === 'published') return 'Results are already published';
  if (input.scripts === 0) return 'No scripts uploaded yet';
  const missing = input.scripts - input.marked;
  if (missing > 0) return `${missing} ${missing === 1 ? 'script still needs' : 'scripts still need'} marks`;
  return null;
}
