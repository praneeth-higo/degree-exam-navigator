import { useSuspenseQuery } from '@tanstack/react-query';
import { EmptyState } from '@/components/data/EmptyState';
import { PageHeader } from '@/components/layout/PageHeader';
import { myStudentOptions } from '@/features/shared/api/my-scope';
import { activeScheduleOptions, narrowSchedule } from '@/features/shared/api/schedule';
import { ScheduleGroups } from '@/features/shared/components/ScheduleGroups';

export function StudentSchedulePage() {
  const { data: student } = useSuspenseQuery(myStudentOptions());
  const { data: schedule } = useSuspenseQuery(activeScheduleOptions());
  const groups = narrowSchedule(schedule.groups, () => true);
  const description = student ? `${student.programme_code} · Semester ${student.semester} · Roll no ${student.roll_no}` : 'Your exam timetable.';
  return <>
    <PageHeader title="Schedule" description={description} />
    {!student ? <EmptyState title="No student record linked to this login" description="The examination office has not linked a student record to this account yet. Please contact the examination office." />
      : !schedule.hasActiveCycle ? <EmptyState title="No active exam cycle" description="There is no exam cycle running right now. Your timetable appears here when the next cycle opens." />
      : groups.length === 0 ? <EmptyState title="No exams scheduled yet" description={`No exams have been scheduled for ${student.programme_code} semester ${student.semester} yet. Please check again later.`} />
      : <ScheduleGroups groups={groups} />}
  </>;
}
