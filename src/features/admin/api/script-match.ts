export const maxScriptBytes = 15 * 1024 * 1024;
export const maxScriptBatch = 100;
export type MatchStatus = 'ready' | 'replace' | 'locked' | 'not_found' | 'wrong_subject' | 'not_in_class' | 'not_pdf' | 'too_large' | 'duplicate' | 'bad_name';
export const matchLabels: Record<MatchStatus, string> = {
  ready: 'Ready',
  replace: 'Already uploaded',
  locked: 'Already in evaluation, cannot be replaced',
  not_found: 'Student not found',
  wrong_subject: 'Wrong subject',
  not_in_class: "Student not in this subject's program and semester",
  not_pdf: 'Not a PDF',
  too_large: 'Over 15 MB',
  duplicate: 'Duplicate in this batch',
  bad_name: 'Name must be ROLLNO_SUBJECTCODE.pdf',
};
export interface FileFacts { name: string; size: number; isPdf: boolean }
export interface MatchContext {
  subjectCode: string;
  /** Roll numbers of active students in the subject's programme and semester. */
  classRolls: ReadonlySet<string>;
  /** Every roll number the college has. */
  allRolls: ReadonlySet<string>;
  /** Roll number to the status of the script already stored for this exam. */
  uploaded: ReadonlyMap<string, string>;
}
export interface ScriptMatch { name: string; roll: string | null; status: MatchStatus }

/** Decides, for each dropped file, whether it can be uploaded for this exam. File names are matched without regard to case. */
export function matchScripts(files: readonly FileFacts[], context: MatchContext): ScriptMatch[] {
  const seen = new Set<string>();
  const suffix = `_${context.subjectCode.toUpperCase()}`;
  return files.map((file): ScriptMatch => {
    const result = (status: MatchStatus, roll: string | null = null): ScriptMatch => ({ name: file.name, roll, status });
    if (!/\.pdf$/i.test(file.name) || !file.isPdf) return result('not_pdf');
    if (file.size > maxScriptBytes) return result('too_large');
    const base = file.name.replace(/\.pdf$/i, '').trim().toUpperCase();
    if (!base.includes('_')) return result('bad_name');
    if (!base.endsWith(suffix) || base.length === suffix.length) return result('wrong_subject');
    const roll = base.slice(0, -suffix.length);
    if (!context.allRolls.has(roll)) return result('not_found', roll);
    if (!context.classRolls.has(roll)) return result('not_in_class', roll);
    if (seen.has(roll)) return result('duplicate', roll);
    seen.add(roll);
    const stored = context.uploaded.get(roll);
    if (stored === undefined) return result('ready', roll);
    return result(stored === 'uploaded' ? 'replace' : 'locked', roll);
  });
}
/** Storage path of a student's script for an exam. */
export const scriptPath = (examId: string, roll: string, subjectCode: string) => `${examId}/${roll.toUpperCase()}_${subjectCode.toUpperCase()}.pdf`;
