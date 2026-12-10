import { z } from 'zod';

export const importSummarySchema = z.object({
  inserted: z.number().int().nonnegative(),
  updated: z.number().int().nonnegative(),
  rejected: z.array(z.object({ row: z.number().int(), reason: z.string() })),
});
/** `counts` replaces the Added/Updated cards; `notes` lists what happened to rows that were not rejected. */
export type ImportSummary = z.infer<typeof importSummarySchema> & { counts?: { label: string; value: number }[]; notes?: { row: number; text: string }[] };
export interface CheckedRow { line: number; values: Record<string, string>; error: string | null }

/** Validates each CSV row; `line` is the row's line number in the file (header is line 1). */
export function checkRows<T>(rows: readonly Record<string, string>[], schema: z.ZodType<T>) {
  const checked: CheckedRow[] = [];
  const valid: (T & { row: number })[] = [];
  rows.forEach((values, index) => {
    const line = index + 2;
    const result = schema.safeParse(values);
    if (result.success) valid.push({ ...result.data, row: line });
    checked.push({ line, values, error: result.success ? null : result.error.issues.map(issue => issue.message).join(' ') });
  });
  return { checked, valid };
}
