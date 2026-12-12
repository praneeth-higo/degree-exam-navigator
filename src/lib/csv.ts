import Papa from 'papaparse';

export type CsvRow = Record<string, string>;
export interface CsvResult { rows: CsvRow[]; error: string | null }
export const maxImportRows = 1000;

/** Reads CSV text with a header row; column names are matched in lower case. */
/** Optional columns are read only when the file has them; a row has no key for an absent optional column. */
export function parseCsvText(text: string, required: readonly string[], maxRows = maxImportRows, optional: readonly string[] = []): CsvResult {
  const parsed = Papa.parse<Record<string, unknown>>(text.replace(/^\uFEFF/, ''), {
    header: true, skipEmptyLines: 'greedy', transformHeader: header => header.trim().toLowerCase(),
  });
  const headers = parsed.meta.fields ?? [];
  const missing = required.filter(column => !headers.includes(column));
  if (missing.length) return { rows: [], error: `The file is missing these columns: ${missing.join(', ')}. Download the template to see the expected layout.` };
  if (parsed.data.length === 0) return { rows: [], error: 'The file has no rows below the header.' };
  if (parsed.data.length > maxRows) return { rows: [], error: `The file has ${parsed.data.length} rows. Import at most ${maxRows} rows at a time.` };
  const rows = parsed.data.map(record => {
    const row: CsvRow = {};
    for (const column of required) row[column] = String(record[column] ?? '').trim();
    for (const column of optional) if (headers.includes(column)) row[column] = String(record[column] ?? '').trim();
    return row;
  });
  return { rows, error: null };
}
