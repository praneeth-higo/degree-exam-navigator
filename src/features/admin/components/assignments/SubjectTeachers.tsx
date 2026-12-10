import { X } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StatusBadge } from '@/components/data/StatusBadge';
import type { Profile } from '@/features/auth/types';
import type { Assignment } from '../../api/assignments';
import type { Subject } from '../../api/master-data';

interface Props {
  subject: Subject; assigned: readonly Assignment[]; teachers: readonly Profile[]; busy: boolean;
  onAdd: (subjectId: string, teacherId: string) => void; onRemove: (assignmentId: string) => void;
}
const teacherName = (teacher: Profile | undefined) => teacher ? (teacher.full_name || teacher.email) : 'Unknown account';

/** Teachers assigned to one subject as chips, with a dropdown of active teachers to add another. */
export function SubjectTeachers({ subject, assigned, teachers, busy, onAdd, onRemove }: Props) {
  const available = teachers.filter(teacher => teacher.is_active && !assigned.some(entry => entry.teacher_id === teacher.id));
  return <div className="flex min-h-8 items-center justify-between gap-3">
    <div className="flex max-w-md min-w-0 flex-wrap items-center gap-1.5">
    {assigned.length === 0 && <StatusBadge tone="danger">No teacher</StatusBadge>}
    {assigned.map(entry => {
      const name = teacherName(teachers.find(teacher => teacher.id === entry.teacher_id));
      return <span key={entry.id} className="inline-flex h-6 items-center gap-1 rounded-sm border bg-secondary pl-2 text-xs">
        {name}
        <Button variant="ghost" size="icon" className="size-5" disabled={busy} title={`Remove ${name}`} aria-label={`Remove ${name} from ${subject.code}`} onClick={() => onRemove(entry.id)}><X weight="fill" size={10} /></Button>
      </span>;
    })}
    </div>
    <Select value="" onValueChange={teacherId => onAdd(subject.id, teacherId)} disabled={busy || available.length === 0}>
      <SelectTrigger className="h-8 w-40 shrink-0 text-xs" aria-label={`Add teacher to ${subject.code}`}><SelectValue placeholder={available.length === 0 ? 'No teachers to add' : 'Add teacher'} /></SelectTrigger>
      <SelectContent>{available.map(teacher => <SelectItem key={teacher.id} value={teacher.id}>{teacherName(teacher)}</SelectItem>)}</SelectContent>
    </Select>
  </div>;
}
