import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export interface PickerOption { value: string; label: string }
interface PickerProps { label: string; value: string; options: readonly PickerOption[]; empty: string; onChange: (value: string) => void }

function Picker({ label, value, options, empty, onChange }: PickerProps) {
  return <label className="grid min-w-0 gap-1 text-xs text-muted-foreground">{label}
    <Select value={value} onValueChange={onChange} disabled={options.length === 0}>
      <SelectTrigger className="w-full sm:w-60" aria-label={label}><SelectValue placeholder={options.length === 0 ? empty : `Choose ${label.toLowerCase()}`} /></SelectTrigger>
      <SelectContent>{options.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
    </Select>
  </label>;
}
interface Props {
  cycles: readonly PickerOption[]; assessments: readonly PickerOption[]; exams: readonly PickerOption[];
  cycleId: string; assessmentId: string; examId: string;
  onCycle: (id: string) => void; onAssessment: (id: string) => void; onExam: (id: string) => void;
}
/** Cycle, then assessment, then subject: together they identify one exam. */
export function ExamPicker(props: Props) {
  return <div className="panel grid gap-4 sm:flex sm:flex-wrap">
    <Picker label="Cycle" value={props.cycleId} options={props.cycles} empty="No cycles yet" onChange={props.onCycle} />
    <Picker label="Assessment" value={props.assessmentId} options={props.assessments} empty="No assessments in this cycle" onChange={props.onAssessment} />
    <Picker label="Subject" value={props.examId} options={props.exams} empty="No exams scheduled" onChange={props.onExam} />
  </div>;
}
