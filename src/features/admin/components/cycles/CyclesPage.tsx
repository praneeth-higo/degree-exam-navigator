import { DeleteRecordButton } from '../controls/DeleteRecordButton';
import { useState } from 'react';
import { useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { PencilSimple, Plus } from '@phosphor-icons/react';
import { EmptyState } from '@/components/data/EmptyState';
import { RecordFormDialog, type FieldDef } from '@/components/data/RecordFormDialog';
import { StatusBadge } from '@/components/data/StatusBadge';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { StatusTone } from '@/lib/portal-types';
import { assessmentsOptions, cyclesOptions, saveAssessment, saveCycle, type Assessment } from '../../api/cycles';
import { assessmentSchema, cycleSchema } from '../../api/cycle-schema';
import { AssessmentCard } from './AssessmentCard';

const statusTone: Record<string, StatusTone> = { draft: 'pending', active: 'success', closed: 'info' };
const statusLabel: Record<string, string> = { draft: 'Draft', active: 'Active', closed: 'Closed' };
const cycleFields: FieldDef[] = [
  { name: 'name', label: 'Cycle name', placeholder: 'Odd semester 2026–27' },
  { name: 'status', label: 'Status', type: 'select', options: [{ value: 'draft', label: 'Draft' }, { value: 'active', label: 'Active' }, { value: 'closed', label: 'Closed' }] },
];
const assessmentFields: FieldDef[] = [
  { name: 'name', label: 'Assessment name', placeholder: 'Mid 1' },
  { name: 'kind', label: 'Kind', type: 'select', options: [{ value: 'mid', label: 'Mid' }, { value: 'final', label: 'Final' }, { value: 'other', label: 'Other' }] },
  { name: 'max_marks', label: 'Max marks', type: 'number' },
  { name: 'sort_order', label: 'Order in the cycle', type: 'number' },
];
export function CyclesPage() {
  const { data: cycles } = useSuspenseQuery(cyclesOptions());
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [cycleForm, setCycleForm] = useState<'new' | 'edit' | null>(null);
  const [assessmentForm, setAssessmentForm] = useState<Assessment | 'new' | null>(null);
  const cycle = cycles.find(entry => entry.id === selectedId) ?? cycles[0];
  const assessments = useQuery({ ...assessmentsOptions(cycle?.id ?? ''), enabled: Boolean(cycle) });
  const editingCycle = cycleForm === 'edit' ? cycle : undefined;
  const editingAssessment = assessmentForm && assessmentForm !== 'new' ? assessmentForm : null;
  return <>
    <PageHeader title="Cycles & schedule" description="Exam cycles, their assessments and the official timetable."
      actions={<Button onClick={() => setCycleForm('new')}><Plus weight="fill" />New cycle</Button>} />
    {!cycle && <EmptyState title="No exam cycles yet" description="Create a cycle, then add its assessments and import the schedule." />}
    {cycle && <>
      <div className="table-toolbar mb-5">
        <Select value={cycle.id} onValueChange={setSelectedId}><SelectTrigger className="w-64" aria-label="Exam cycle"><SelectValue /></SelectTrigger>
          <SelectContent>{cycles.map(entry => <SelectItem key={entry.id} value={entry.id}>{entry.name}</SelectItem>)}</SelectContent></Select>
        <StatusBadge tone={statusTone[cycle.status] ?? 'pending'}>{statusLabel[cycle.status] ?? cycle.status}</StatusBadge>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setCycleForm('edit')}><PencilSimple weight="fill" />Edit cycle</Button>
          <DeleteRecordButton entity="cycle" id={cycle.id} label={cycle.name} text />
          <Button variant="outline" onClick={() => setAssessmentForm('new')}><Plus weight="fill" />Add assessment</Button>
        </div>
      </div>
      {assessments.error && <p role="alert" className="text-sm text-danger">{assessments.error.message}</p>}
      {assessments.data?.length === 0 && <p className="panel text-xs text-muted-foreground">This cycle has no assessments yet. Add one, such as "Mid 1" or "Final".</p>}
      {assessments.data?.map(assessment => <AssessmentCard key={assessment.id} assessment={assessment} onEdit={() => setAssessmentForm(assessment)} />)}
    </>}
    <RecordFormDialog open={cycleForm !== null} onOpenChange={open => { if (!open) setCycleForm(null); }}
      title={editingCycle ? 'Edit cycle' : 'New cycle'} description="A cycle groups the assessments of one examination period."
      fields={cycleFields} schema={cycleSchema} defaults={{ name: editingCycle?.name ?? '', status: editingCycle?.status ?? 'draft' }}
      onSubmit={async values => { await saveCycle(values, editingCycle?.id); await queryClient.invalidateQueries({ queryKey: ['exam-cycles'] }); }} />
    {cycle && <RecordFormDialog open={assessmentForm !== null} onOpenChange={open => { if (!open) setAssessmentForm(null); }}
      title={editingAssessment ? 'Edit assessment' : 'Add assessment'} description={`Assessment in ${cycle.name}.`}
      fields={assessmentFields} schema={assessmentSchema}
      defaults={{ name: editingAssessment?.name ?? '', kind: editingAssessment?.kind ?? 'mid', max_marks: editingAssessment ? String(editingAssessment.max_marks) : '', sort_order: String(editingAssessment?.sort_order ?? assessments.data?.length ?? 0) }}
      onSubmit={async values => { await saveAssessment(cycle.id, values, editingAssessment?.id); await queryClient.invalidateQueries({ queryKey: ['assessments', cycle.id] }); }} />}
  </>;
}
