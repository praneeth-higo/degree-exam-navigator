export interface PaperRow { id: string; title: string; year: number; assessment_label: string | null; file_path: string; subject_id: string; created_at: string }
export interface SubjectRow { id: string; code: string; name: string; program_id: string }
export interface PaperFilter { subject: string; year: string; label: string; search: string }
export const anyValue = 'all';
export const noFilter: PaperFilter = { subject: anyValue, year: anyValue, label: anyValue, search: '' };

/** Papers of the subjects in the default scope; with no scope (or "show all") every paper stays. */
export function scopePapers(papers: readonly PaperRow[], subjects: ReadonlyMap<string, SubjectRow>, inScope: ((subject: SubjectRow) => boolean) | null): PaperRow[] {
  if (!inScope) return [...papers];
  return papers.filter(paper => { const subject = subjects.get(paper.subject_id); return subject ? inScope(subject) : false; });
}
/** Applies the subject, year, assessment label and search filters together. Search reads title, subject, label and year. */
export function filterPapers(papers: readonly PaperRow[], subjects: ReadonlyMap<string, SubjectRow>, filter: PaperFilter): PaperRow[] {
  const words = filter.search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return papers.filter(paper => {
    if (filter.subject !== anyValue && paper.subject_id !== filter.subject) return false;
    if (filter.year !== anyValue && String(paper.year) !== filter.year) return false;
    if (filter.label !== anyValue && paper.assessment_label !== filter.label) return false;
    if (words.length === 0) return true;
    const subject = subjects.get(paper.subject_id);
    const text = `${paper.title} ${subject?.code ?? ''} ${subject?.name ?? ''} ${paper.assessment_label ?? ''} ${paper.year}`.toLowerCase();
    return words.every(word => text.includes(word));
  });
}
