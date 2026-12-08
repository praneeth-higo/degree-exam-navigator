import { getRouteApi } from '@tanstack/react-router';
import { GraduationCap, BookOpen, UsersThree } from '@phosphor-icons/react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { ProgramsTab } from './ProgramsTab';
import { SubjectsTab } from './SubjectsTab';
import { StudentsTab } from './StudentsTab';

const tabs = [
  { id: 'programs', label: 'Programs', icon: GraduationCap },
  { id: 'subjects', label: 'Subjects', icon: BookOpen },
  { id: 'students', label: 'Students', icon: UsersThree },
] as const;
const route = getRouteApi('/_authenticated/$role/$page');
export function MasterDataPage() {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const active = tabs.find(tab => tab.id === search.tab)?.id ?? 'programs';
  return <>
    <PageHeader title="Master data" description="Programmes, subjects and students used across examinations." />
    <div className="page-tabs" role="tablist" aria-label="Master data">
      {tabs.map(tab => <Button key={tab.id} variant="tab" role="tab" aria-selected={active === tab.id} aria-controls="master-panel" data-active={active === tab.id}
        onClick={() => void navigate({ search: { tab: tab.id }, replace: true })}><tab.icon weight="fill" />{tab.label}</Button>)}
    </div>
    <div id="master-panel" role="tabpanel" aria-label={active}>
      {active === 'programs' && <ProgramsTab />}
      {active === 'subjects' && <SubjectsTab />}
      {active === 'students' && <StudentsTab />}
    </div>
  </>;
}
