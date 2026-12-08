import type { ReactNode } from 'react';
import { Input } from '@/components/ui/input';

export function TableToolbar({ search, onSearch, placeholder, children }: { search: string; onSearch: (value: string) => void; placeholder: string; children?: ReactNode }) {
  return <div className="table-toolbar">
    <Input className="w-full max-w-sm" value={search} onChange={event => onSearch(event.target.value)} aria-label={placeholder} placeholder={placeholder} />
    <div className="ml-auto flex flex-wrap gap-2">{children}</div>
  </div>;
}
