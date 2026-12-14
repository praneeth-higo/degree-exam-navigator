import { useQueryClient } from '@tanstack/react-query';
import { RecordFormDialog } from '@/components/data/RecordFormDialog';
import type { Subject } from '../../api/master-data';
import { paperSchema } from '../../api/paper-schema';
import { updatePaper, type QuestionPaper } from '../../api/papers';
export function EditPaperDialog({ paper, subjects, onClose }: { paper: QuestionPaper | null; subjects: readonly Subject[]; onClose: () => void }) {
  const queryClient = useQueryClient();
  return <RecordFormDialog open={Boolean(paper)} onOpenChange={open => { if (!open) onClose(); }} title="Edit past paper" description="Update the paper details. The uploaded PDF stays unchanged."
    fields={[{ name: 'title', label: 'Title' }, { name: 'subject_id', label: 'Subject', type: 'select', options: subjects.map(subject => ({ value: subject.id, label: `${subject.code} · ${subject.name}` })) },
      { name: 'year', label: 'Year', type: 'number' }, { name: 'assessment_label', label: 'Assessment label' }]} schema={paperSchema}
    defaults={{ title: paper?.title ?? '', subject_id: paper?.subject_id ?? '', year: String(paper?.year ?? ''), assessment_label: paper?.assessment_label ?? '' }}
    onSubmit={async values => { if (paper) { await updatePaper(paper.id, values); await queryClient.invalidateQueries(); } }} />;
}
