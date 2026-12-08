import { describe, expect, it } from 'vitest';
import { parseCsvText } from './csv';

const columns = ['code', 'name'] as const;
describe('CSV reading for imports', () => {
  it('reads rows by header name, trimming values and ignoring blank lines', () => {
    const result = parseCsvText('\uFEFF Code ,NAME,extra\n cs101 , Programming ,x\n\n', columns);
    expect(result).toEqual({ rows: [{ code: 'cs101', name: 'Programming' }], error: null });
  });
  it('refuses a file that is missing a required column', () => {
    expect(parseCsvText('code\nCS101\n', columns).error).toContain('name');
  });
  it('refuses more than 1000 rows per import', () => {
    const text = `code,name\n${Array.from({ length: 1001 }, (_, index) => `C${index},N`).join('\n')}`;
    expect(parseCsvText(text, columns).error).toContain('at most 1000');
    expect(parseCsvText(text.split('\n').slice(0, 1001).join('\n'), columns).rows).toHaveLength(1000);
  });
});
