import { useRef, useState, type KeyboardEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle, Lock } from '@phosphor-icons/react';
import { Input } from '@/components/ui/input';
import { checkMarks } from '../../api/marks-rules';
import { myScriptsOptions, saveMarks, type MyScript } from '../../api/scripts';

type State = { kind: 'idle' | 'saving' | 'saved' } | { kind: 'error'; message: string };
function focusNext(current: HTMLInputElement) {
  const inputs = Array.from(document.querySelectorAll<HTMLInputElement>('input[data-marks-input]:not(:disabled)'));
  const next = inputs[inputs.indexOf(current) + 1];
  if (next) { next.focus(); next.select(); }
}
/** Marks input for one script: saves on blur or Enter, and never sends a value that fails the checks. */
export function MarksCell({ row, label, locked }: { row: MyScript; label: string; locked: boolean }) {
  const queryClient = useQueryClient();
  const [text, setText] = useState(row.marks === null ? '' : String(row.marks));
  const [state, setState] = useState<State>({ kind: 'idle' });
  const sent = useRef<number | null>(row.marks);
  /** Returns false when the value is invalid, so Enter keeps the focus on it. */
  function commit(): boolean {
    if (locked) return true;
    if (text.trim() === '' && sent.current === null) { setState({ kind: 'idle' }); return true; }
    const check = checkMarks(text, row.max_marks);
    if (!check.ok) { setState({ kind: 'error', message: check.error }); return false; }
    if (check.value === sent.current) return true; // unchanged, or already being saved by the Enter that moved the focus
    const previous = sent.current; const value = check.value;
    sent.current = value; setState({ kind: 'saving' });
    saveMarks(row.script_id, value).then(() => {
      queryClient.setQueryData(myScriptsOptions().queryKey, rows => rows?.map(entry => entry.script_id === row.script_id ? { ...entry, marks: value, status: 'in_evaluation' } : entry));
      setState({ kind: 'saved' });
    }).catch((failure: unknown) => {
      sent.current = previous;
      setState({ kind: 'error', message: failure instanceof Error ? failure.message : 'Could not save the marks. Please try again.' });
      void queryClient.invalidateQueries({ queryKey: myScriptsOptions().queryKey });
    });
    return true;
  }
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    if (commit()) focusNext(event.currentTarget);
  }
  const messageId = `marks-note-${row.script_id}`;
  return <div className="min-w-36">
    <div className="flex items-center gap-2">
      <Input data-marks-input type="number" inputMode="decimal" step={0.5} min={0} max={row.max_marks} className="h-8 w-20 text-right tabular-nums" aria-label={label}
        aria-invalid={state.kind === 'error'} aria-describedby={messageId} disabled={locked} value={text}
        onChange={event => { setText(event.target.value); if (state.kind !== 'saving') setState({ kind: 'idle' }); }} onBlur={() => { commit(); }} onKeyDown={onKeyDown} />
      <span className="text-xs text-muted-foreground tabular-nums">/ {row.max_marks}</span>
      {locked && <Lock weight="fill" size={13} className="text-muted-foreground" aria-label="Locked" />}
    </div>
    <p id={messageId} className="mt-1 min-h-4 text-[11px] leading-4" aria-live="polite">
      {state.kind === 'saving' && <span className="text-muted-foreground">Saving…</span>}
      {state.kind === 'saved' && <span className="inline-flex items-center gap-1 text-success"><CheckCircle weight="fill" size={12} />Saved</span>}
      {state.kind === 'error' && <span className="whitespace-normal text-danger">{state.message}</span>}
    </p>
  </div>;
}
