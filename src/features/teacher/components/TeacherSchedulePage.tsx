import { useState } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { EmptyState } from '@/components/data/EmptyState';
import { PageHeader } from '@/components/layout/PageHeader';
import { myAssignedSubjectIdsOptions } from '@/features/shared/api/my-scope';
import { activeScheduleOptions, narrowSchedule } from '@/features/shared/api/schedule';
import { ScheduleGroups } from '@/features/shared/components/ScheduleGroups';
import { ScopeToggle } from '@/features/shared/components/ScopeToggle';

export function TeacherSchedulePage() {
  const { data: assigned } = useSuspenseQuery(myAssignedSubjectIdsOptions());
  const { data: schedule } = useSuspenseQuery(activeScheduleOptions());
  const [showAll, setShowAll] = useState(false);
  const all = narrowSchedule(schedule.groups, () => true);
  const groups = showAll ? all : narrowSchedule(schedule.groups, exam => assigned.includes(exam.subject_id));
  const toggle = all.length > 0 ? <ScopeToggle label="Show all exams" on={showAll} onChange={setShowAll} /> : undefined;
  return <>
    <PageHeader title="Schedule & duties" description={showAll ? 'All exams of the active cycle.' : 'Exams of the subjects assigned to you.'} actions={toggle} />
    {!schedule.hasActiveCycle ? <EmptyState title="No active exam cycle" description="There is no exam cycle running right now. The timetable appears here when the next cycle opens." />
      : all.length === 0 ? <EmptyState title="No exams scheduled yet" description="The examination office has not scheduled any exams in the active cycle yet." />
      : groups.length === 0 ? <EmptyState title={assigned.length === 0 ? 'No subjects assigned yet' : 'No exams for your subjects yet'}
        description={assigned.length === 0 ? 'The examination office assigns subjects to teachers. Turn on "Show all exams" to see the full timetable.' : 'None of your assigned subjects has an exam scheduled yet. Turn on "Show all exams" to see the full timetable.'} />
      : <ScheduleGroups groups={groups} showProgramme />}
  </>;
}
