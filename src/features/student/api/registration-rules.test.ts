import { describe, expect, it } from 'vitest';
import { formatRupees } from '@/lib/money';
import { availableIds, summarise, toggleId } from './registration-rules';

const rows = [{ id: 'a', fee: 500, locked: false }, { id: 'b', fee: 750.5, locked: false }, { id: 'c', fee: 500, locked: true }];
describe('exam registration selection', () => {
  it('offers only exams that are not registered yet', () => { expect(availableIds(rows)).toEqual(['a', 'b']); });
  it('counts and totals only the ticked, unregistered exams', () => {
    expect(summarise(rows, new Set(['a', 'b', 'c']))).toEqual({ ids: ['a', 'b'], count: 2, total: 1250.5 });
    expect(summarise(rows, new Set())).toEqual({ ids: [], count: 0, total: 0 });
    expect(summarise(rows, toggleId(new Set(['a', 'b']), 'b', false)).total).toBe(500);
  });
  it('shows rupees in the Indian number format', () => {
    expect(formatRupees(150000)).toBe('₹1,50,000');
    expect(formatRupees(500)).toBe('₹500');
  });
});
