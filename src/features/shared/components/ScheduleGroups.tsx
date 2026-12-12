import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { FilePdf } from '@phosphor-icons/react';
import { DataTable, type TableColumn } from '@/components/data/DataTable';
import { Button } from '@/components/ui/button';
import { openSchedulePdf, type ScheduleExam, type ScheduleGroup } from '../api/schedule';

const clock = (value: string) => value.slice(0, 5);
/** Read-only exam schedule, one card per assessment, with the official PDF link when one is attached. */
export function ScheduleGroups({ groups, showProgramme = false }: { groups: readonly ScheduleGroup[]; showProgramme?: boolean }) {
  const [error, setError] = useState('');
  async function open(path: string) {
    setError('');
    try { await openSchedulePdf(path); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not open the file.'); }
  }
  const columns: TableColumn<ScheduleExam>[] = [
    { key: 'code', label: 'Subject code', value: row => row.subject_code },
    { key: 'name', label: 'Subject', value: row => row.subject_name },
    ...(showProgramme ? [
      { key: 'programme', label: 'Programme', value: (row: ScheduleExam) => row.programme },
      { key: 'semester', label: 'Semester', numeric: true, value: (row: ScheduleExam) => row.semester },
    ] : []),
    { key: 'date', label: 'Date', value: row => row.exam_date, render: row => format(parseISO(row.exam_date), 'EEE, d MMM yyyy') },
    { key: 'start', label: 'Start', value: row => row.start_time, render: row => <span className="tabular-nums">{clock(row.start_time)}</span> },
    { key: 'end', label: 'End', value: row => row.end_time, render: row => <span className="tabular-nums">{clock(row.end_time)}</span> },
    { key: 'venue', label: 'Venue', value: row => row.venue ?? '—' },
  ];
  return <>
    {error && <p role="alert" className="mb-3 text-sm text-danger">{error}</p>}
    {groups.map(group => <section key={group.id} className="panel" aria-label={`${group.name} schedule`}>
      <div className="panel-head">
        <div><h2 className="section-heading">{group.name}</h2>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">{group.cycle} · {group.exams.length} {group.exams.length === 1 ? 'exam' : 'exams'}</p></div>
        <div className="ml-auto text-xs">{group.pdf
          ? <Button variant="outline" size="sm" onClick={() => void open(group.pdf ?? '')}><FilePdf weight="fill" />Open official schedule (PDF)</Button>
          : <span className="text-muted-foreground">No official schedule PDF yet.</span>}</div>
      </div>
      <DataTable rows={group.exams} columns={columns} rowKey={row => row.id} />
    </section>)}
    <p className="text-xs text-muted-foreground">Times are in Indian Standard Time. The official PDF opens through a private link that expires after 5 minutes.</p>
  </>;
}
