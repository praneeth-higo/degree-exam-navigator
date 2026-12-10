import type { ComponentType } from 'react';
import type { QueryClient } from '@tanstack/react-query';
import { assignedExamsOptions } from './api/scripts';
import { TeacherScriptsPage } from './components/TeacherScriptsPage';

interface TeacherPage { component: ComponentType; preload: (client: QueryClient) => Promise<unknown> }
/** Built teacher screens by menu page; pages not listed here still show the "coming next" placeholder. */
export const teacherPages: Record<string, TeacherPage> = {
  scripts: { component: TeacherScriptsPage, preload: client => client.ensureQueryData(assignedExamsOptions()) },
};
