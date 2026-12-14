import { DeleteRecordButton } from '../controls/DeleteRecordButton';
import { useState } from 'react';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { PencilSimple, Plus } from '@phosphor-icons/react';
import { DataTable, type TableColumn } from '@/components/data/DataTable';
import { RecordFormDialog, type FieldDef } from '@/components/data/RecordFormDialog';
import { Button } from '@/components/ui/button';
import { programsOptions, saveProgram, type Program } from '../../api/master-data';
import { programSchema } from '../../api/master-schema';

const fields: FieldDef[] = [
  { name: 'code', label: 'Programme code', placeholder: 'BSC-CS' },
  { name: 'name', label: 'Programme name', placeholder: 'B.Sc. Computer Science' },
];
export function ProgramsTab() {
  const { data: programs } = useSuspenseQuery(programsOptions());
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Program | 'new' | null>(null);
  const current = editing && editing !== 'new' ? editing : null;
  const columns: TableColumn<Program>[] = [
    { key: 'code', label: 'Code', value: row => row.code },
    { key: 'name', label: 'Name', value: row => row.name },
    { key: 'actions', label: 'Actions', sortable: false, value: () => '', render: row => <span className="flex gap-1"><Button variant="ghost" size="icon" title="Edit programme" aria-label={`Edit ${row.code}`} onClick={() => setEditing(row)}><PencilSimple weight="fill" /></Button><DeleteRecordButton entity="programme" id={row.id} label={row.code} /></span> },
  ];
  return <>
    <div className="table-toolbar"><p className="text-xs text-muted-foreground">Add programmes first; subjects and students refer to them by code.</p>
      <Button className="ml-auto" onClick={() => setEditing('new')}><Plus weight="fill" />Add programme</Button></div>
    <DataTable rows={programs} columns={columns} rowKey={row => row.id} numbered />
    <RecordFormDialog open={editing !== null} onOpenChange={open => { if (!open) setEditing(null); }}
      title={current ? 'Edit programme' : 'Add programme'} description="A programme is a degree course, such as B.Sc. Computer Science."
      fields={fields} schema={programSchema} defaults={{ code: current?.code ?? '', name: current?.name ?? '' }}
      onSubmit={async values => { await saveProgram(values, current?.id); await queryClient.invalidateQueries({ queryKey: ['programs'] }); }} />
  </>;
}
