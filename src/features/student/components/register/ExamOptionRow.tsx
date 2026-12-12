import type { ReactNode } from 'react';

interface Props { id: string; title: string; meta: string; fee: string; checked: boolean; disabled?: boolean; chip?: ReactNode; onChange: (checked: boolean) => void }
/** One tickable line: checkbox, title with a meta line, and the fee at the right of the same row. */
export function ExamOptionRow({ id, title, meta, fee, checked, disabled = false, chip, onChange }: Props) {
  return <li className="border-b last:border-b-0">
    <label htmlFor={id} className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 ${disabled ? 'text-muted-foreground' : 'cursor-pointer hover:bg-accent'}`}>
      <input id={id} type="checkbox" className="size-4 accent-primary" checked={checked} disabled={disabled} onChange={event => onChange(event.target.checked)} />
      <span className="min-w-0"><span className="block truncate text-sm font-medium">{title}</span>
        <span className="mt-1 block text-xs text-muted-foreground">{meta}</span></span>
      <span className="flex items-center gap-3">{chip}<span className="text-sm font-medium tabular-nums">{fee}</span></span>
    </label>
  </li>;
}
