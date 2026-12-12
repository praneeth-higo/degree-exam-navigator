import { describe, expect, it } from 'vitest';
import { filterPapers, noFilter, scopePapers, type PaperRow, type SubjectRow } from './paper-filters';
import { narrowSchedule, type ScheduleGroup } from './schedule';

const subjects = new Map<string, SubjectRow>([
  ['s1', { id: 's1', code: 'CSE1011', name: 'Programming', program_id: 'cse' }],
  ['s2', { id: 's2', code: 'ECE1011', name: 'Circuits', program_id: 'ece' }],
]);
const paper = (id: string, subject_id: string, year: number, assessment_label: string | null, title: string): PaperRow => ({ id, subject_id, year, assessment_label, title, file_path: `${id}.pdf`, created_at: '2026-01-01T00:00:00Z' });
const papers = [paper('a', 's1', 2025, 'Mid', 'Programming mid paper'), paper('b', 's1', 2024, 'Final', 'Programming final paper'), paper('c', 's2', 2025, null, 'Circuits paper')];
const ids = (rows: PaperRow[]) => rows.map(row => row.id);

describe('past papers browser rules', () => {
  it('shows a student only the papers of their own programme by default', () => {
    expect(ids(scopePapers(papers, subjects, subject => subject.program_id === 'cse'))).toEqual(['a', 'b']);
  });
  it('shows a teacher only assigned subjects by default and everything with show all', () => {
    const assigned = new Set(['s2']);
    expect(ids(scopePapers(papers, subjects, subject => assigned.has(subject.id)))).toEqual(['c']);
    expect(ids(scopePapers(papers, subjects, null))).toEqual(['a', 'b', 'c']);
  });
  it('combines subject, year, assessment label and search', () => {
    expect(ids(filterPapers(papers, subjects, { ...noFilter, subject: 's1' }))).toEqual(['a', 'b']);
    expect(ids(filterPapers(papers, subjects, { ...noFilter, year: '2025' }))).toEqual(['a', 'c']);
    expect(ids(filterPapers(papers, subjects, { ...noFilter, label: 'Final' }))).toEqual(['b']);
    expect(ids(filterPapers(papers, subjects, { ...noFilter, search: 'ece1011' }))).toEqual(['c']);
    expect(ids(filterPapers(papers, subjects, { subject: 's1', year: '2025', label: 'Mid', search: 'programming' }))).toEqual(['a']);
    expect(ids(filterPapers(papers, subjects, { ...noFilter, year: '2025', label: 'Final' }))).toEqual([]);
  });
});

describe('teacher schedule default', () => {
  it('keeps only exams of assigned subjects and drops assessments left empty', () => {
    const exam = (id: string, subject_id: string) => ({ id, subject_id, subject_code: subject_id, subject_name: '', programme: 'CSE', semester: 1, exam_date: '2027-01-10', start_time: '10:00:00', end_time: '12:00:00', venue: null });
    const groups: ScheduleGroup[] = [
      { id: 'mid', name: 'Mid', cycle: 'Winter', pdf: null, exams: [exam('e1', 's1'), exam('e2', 's2')] },
      { id: 'final', name: 'Final', cycle: 'Winter', pdf: null, exams: [exam('e3', 's2')] },
    ];
    const mine = narrowSchedule(groups, row => row.subject_id === 's1');
    expect(mine.map(group => group.id)).toEqual(['mid']);
    expect(mine[0]?.exams.map(row => row.id)).toEqual(['e1']);
  });
});
