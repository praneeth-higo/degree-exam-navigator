import type { ComponentType } from 'react';
import type { QueryClient } from '@tanstack/react-query';
import { myStudentOptions } from '@/features/shared/api/my-scope';
import { browsePapersOptions, subjectLookupOptions } from '@/features/shared/api/papers';
import { activeScheduleOptions } from '@/features/shared/api/schedule';
import { StudentPastPapersPage } from './components/StudentPastPapersPage';
import { StudentSchedulePage } from './components/StudentSchedulePage';

interface StudentPage { component: ComponentType; preload: (client: QueryClient) => Promise<unknown> }
/** Built student screens by menu page; pages not listed here still show the "later step" placeholder. */
export const studentPages: Record<string, StudentPage> = {
  schedule: { component: StudentSchedulePage, preload: client => Promise.all([client.ensureQueryData(myStudentOptions()), client.ensureQueryData(activeScheduleOptions())]) },
  'past-papers': { component: StudentPastPapersPage, preload: client => Promise.all([client.ensureQueryData(myStudentOptions()), client.ensureQueryData(browsePapersOptions()), client.ensureQueryData(subjectLookupOptions())]) },
};
