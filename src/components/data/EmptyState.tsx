import { FolderSimpleDashed } from "@phosphor-icons/react";
import type { ReactNode } from "react";

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <section className="empty-state"><div className="empty-state-icon"><FolderSimpleDashed size={30} weight="fill" /></div>
    <h2 className="section-heading">{title}</h2><p className="max-w-sm text-xs leading-6 text-muted-foreground">{description}</p>{action}
  </section>;
}