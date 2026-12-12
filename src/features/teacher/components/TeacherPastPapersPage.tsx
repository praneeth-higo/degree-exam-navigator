import { useCallback } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { myAssignedSubjectIdsOptions } from '@/features/shared/api/my-scope';
import type { SubjectRow } from '@/features/shared/api/paper-filters';
import { PastPapersBrowser } from '@/features/shared/components/PastPapersBrowser';

export function TeacherPastPapersPage() {
  const { data: assigned } = useSuspenseQuery(myAssignedSubjectIdsOptions());
  const inScope = useCallback((subject: SubjectRow) => assigned.includes(subject.id), [assigned]);
  return <PastPapersBrowser description="Question papers from earlier years for the subjects assigned to you." inScope={inScope} showAllLabel="Show all subjects"
    emptyHint={assigned.length === 0 ? 'No subjects are assigned to you yet. Turn on "Show all subjects" to browse every paper.' : 'No past papers have been added for your assigned subjects yet. Turn on "Show all subjects" to browse every paper.'} />;
}
