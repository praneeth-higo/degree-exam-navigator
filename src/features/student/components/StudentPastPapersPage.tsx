import { useCallback } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { EmptyState } from '@/components/data/EmptyState';
import { PageHeader } from '@/components/layout/PageHeader';
import { myStudentOptions } from '@/features/shared/api/my-scope';
import type { SubjectRow } from '@/features/shared/api/paper-filters';
import { PastPapersBrowser } from '@/features/shared/components/PastPapersBrowser';

export function StudentPastPapersPage() {
  const { data: student } = useSuspenseQuery(myStudentOptions());
  const programId = student?.program_id;
  const inScope = useCallback((subject: SubjectRow) => subject.program_id === programId, [programId]);
  if (!student) return <>
    <PageHeader title="Past papers" description="Question papers from earlier years." />
    <EmptyState title="No student record linked to this login" description="The examination office has not linked a student record to this account yet. Please contact the examination office." />
  </>;
  return <PastPapersBrowser description={`Question papers from earlier years for ${student.programme_code} subjects.`} inScope={inScope}
    emptyHint={`No past papers have been added for ${student.programme_code} subjects yet.`} />;
}
