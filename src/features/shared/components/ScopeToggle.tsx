import { CheckSquare, Square } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';

/** An on/off control such as "Show all exams"; off keeps the list to the user's own subjects. */
export function ScopeToggle({ label, on, onChange }: { label: string; on: boolean; onChange: (next: boolean) => void }) {
  const Icon = on ? CheckSquare : Square;
  return <Button type="button" variant="outline" size="sm" role="switch" aria-checked={on} onClick={() => onChange(!on)}><Icon weight="fill" />{label}</Button>;
}
