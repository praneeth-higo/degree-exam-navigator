import { ArrowUUpLeft, CheckCircle, Lock } from '@phosphor-icons/react';
import { formatIst } from '@/lib/format';

export interface BatchState { status: string; remark: string | null; submittedAt: string | null; publishedAt: string | null }
/** One line telling the teacher where the exam's result batch stands; a draft shows nothing. */
export function BatchBanner({ batch, exam }: { batch: BatchState; exam?: string }) {
  const prefix = exam ? `${exam}: ` : '';
  const line = batch.status === 'pending_approval' ? { Icon: Lock, tone: 'text-info', text: `Submitted for admin approval${batch.submittedAt ? ` on ${formatIst(batch.submittedAt)}` : ''}. Marks are locked.` }
    : batch.status === 'returned' ? { Icon: ArrowUUpLeft, tone: 'text-danger', text: `Returned by admin: ${batch.remark ?? 'no remark given'}` }
    : batch.status === 'published' ? { Icon: CheckCircle, tone: 'text-success', text: `Published${batch.publishedAt ? ` on ${formatIst(batch.publishedAt)}` : ''}.` } : null;
  if (!line) return null;
  return <p role="status" className="mt-4 flex items-start gap-2 rounded-lg border bg-surface px-4 py-3 text-sm">
    <line.Icon weight="fill" size={16} className={`mt-0.5 shrink-0 ${line.tone}`} /><span>{prefix}{line.text}</span></p>;
}
