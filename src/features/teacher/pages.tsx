import type { ComponentType } from 'react';
import type { QueryClient } from '@tanstack/react-query';
import { myAssignedSubjectIdsOptions } from '@/features/shared/api/my-scope';
import { browsePapersOptions, subjectLookupOptions } from '@/features/shared/api/papers';
import { activeScheduleOptions } from '@/features/shared/api/schedule';
import { assignedExamsOptions, myScriptsOptions } from './api/scripts';
import { TeacherPastPapersPage } from './components/TeacherPastPapersPage';
import { TeacherSchedulePage } from './components/TeacherSchedulePage';
import { TeacherScriptsPage } from './components/TeacherScriptsPage';

interface TeacherPage { component: ComponentType; preload: (client: QueryClient) => Promise<unknown> }
/** Built teacher screens by menu page; pages not listed here still show the "coming next" placeholder. */
export const teacherPages: Record<string, TeacherPage> = {
  scripts: { component: TeacherScriptsPage, preload: client => Promise.all([client.ensureQueryData(assignedExamsOptions()), client.ensureQueryData(myScriptsOptions())]) },
  schedule: { component: TeacherSchedulePage, preload: client => Promise.all([client.ensureQueryData(myAssignedSubjectIdsOptions()), client.ensureQueryData(activeScheduleOptions())]) },
  'past-papers': { component: TeacherPastPapersPage, preload: client => Promise.all([client.ensureQueryData(myAssignedSubjectIdsOptions()), client.ensureQueryData(browsePapersOptions()), client.ensureQueryData(subjectLookupOptions())]) },
};
