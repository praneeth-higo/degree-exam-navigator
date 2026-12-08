import { CheckCircle, Clock, Info, WarningCircle } from "@phosphor-icons/react";
import type { StatusTone } from "@/lib/portal-types";

const icons = { success: CheckCircle, danger: WarningCircle, info: Info, pending: Clock };
export function StatusBadge({ tone, children }: { tone: StatusTone; children: React.ReactNode }) {
  const Icon = icons[tone];
  return <span className={`status-badge status-${tone}`}><Icon weight="fill" size={11} />{children}</span>;
}