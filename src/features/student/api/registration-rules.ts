export interface Selectable { id: string; fee: number; locked: boolean }

/** Ids that can still be ticked (not yet registered). */
export const availableIds = (rows: readonly Selectable[]) => rows.filter(row => !row.locked).map(row => row.id);
/** Count and total of the ticked rows; locked rows never count even if an id was ticked earlier. The server recomputes the total. */
export function summarise(rows: readonly Selectable[], ticked: ReadonlySet<string>) {
  const chosen = rows.filter(row => !row.locked && ticked.has(row.id));
  return { ids: chosen.map(row => row.id), count: chosen.length, total: chosen.reduce((sum, row) => sum + row.fee, 0) };
}
export const toggleId = (ticked: ReadonlySet<string>, id: string, on: boolean) => { const next = new Set(ticked); if (on) next.add(id); else next.delete(id); return next; };
