import type { ComponentType } from 'react';
import type { QueryClient } from '@tanstack/react-query';
import { assignmentsOptions } from './api/assignments';
import { cyclesOptions } from './api/cycles';
import { programsOptions, studentsOptions, subjectsOptions } from './api/master-data';
import { papersOptions } from './api/papers';
import { usersOptions } from './api/users-options';
import { AssignmentsPage } from './components/assignments/AssignmentsPage';
import { CyclesPage } from './components/cycles/CyclesPage';
import { MasterDataPage } from './components/master/MasterDataPage';
import { PastPapersPage } from './components/papers/PastPapersPage';
import { ScriptsPage } from './components/scripts/ScriptsPage';
import { UsersPage } from './components/UsersPage';

interface AdminPage { component: ComponentType; preload: (client: QueryClient) => Promise<unknown> }
/** Built admin screens by menu page; pages not listed here still show the "coming next" placeholder. */
export const adminPages: Record<string, AdminPage> = {
  users: { component: UsersPage, preload: client => client.ensureQueryData(usersOptions()) },
  'master-data': { component: MasterDataPage, preload: client => Promise.all([client.ensureQueryData(programsOptions()), client.ensureQueryData(subjectsOptions()), client.ensureQueryData(studentsOptions())]) },
  cycles: { component: CyclesPage, preload: client => Promise.all([client.ensureQueryData(cyclesOptions()), client.ensureQueryData(subjectsOptions())]) },
  assignments: { component: AssignmentsPage, preload: client => Promise.all([client.ensureQueryData(subjectsOptions()), client.ensureQueryData(programsOptions()), client.ensureQueryData(assignmentsOptions()), client.ensureQueryData(usersOptions())]) },
  scripts: { component: ScriptsPage, preload: client => Promise.all([client.ensureQueryData(cyclesOptions()), client.ensureQueryData(subjectsOptions()), client.ensureQueryData(studentsOptions())]) },
  'past-papers': { component: PastPapersPage, preload: client => Promise.all([client.ensureQueryData(papersOptions()), client.ensureQueryData(subjectsOptions())]) },
};
