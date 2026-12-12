import { describe, expect, it } from 'vitest';
import { checkMarks, marksLocked, publishBlocker, summariseMarks } from './marks-rules';

describe('marks entry rules', () => {
  it('accepts 0 to the exam maximum in steps of 0.5', () => {
    for (const text of ['0', '100', '45.5', ' 7 ', '0.0']) expect(checkMarks(text, 100).ok).toBe(true);
    expect(checkMarks('45.5', 100)).toEqual({ ok: true, value: 45.5 });
  });
  it('never passes an invalid value', () => {
    for (const text of ['', '-1', '100.5', '101', '45.3', '45.25', 'abc', '1e2', '4,5']) expect(checkMarks(text, 100).ok).toBe(false);
    expect(checkMarks('51', 50)).toEqual({ ok: false, error: 'Marks must be between 0 and 50.' });
  });
  it('locks marks while a batch is pending approval or published', () => {
    expect(['draft', 'returned', 'pending_approval', 'published'].map(marksLocked)).toEqual([false, false, true, true]);
  });
});
describe('publish results rules', () => {
  const ready = { examCount: 1, batchStatus: 'draft', scripts: 8, marked: 8 };
  it('allows publishing only for one exam, a draft or returned batch, and every script marked', () => {
    expect(publishBlocker(ready)).toBeNull();
    expect(publishBlocker({ ...ready, batchStatus: 'returned' })).toBeNull();
    expect(publishBlocker({ ...ready, examCount: 2 })).toBe('Select an assessment and a subject');
    expect(publishBlocker({ ...ready, marked: 5 })).toBe('3 scripts still need marks');
    expect(publishBlocker({ ...ready, marked: 7 })).toBe('1 script still needs marks');
    expect(publishBlocker({ ...ready, batchStatus: 'pending_approval' })).not.toBeNull();
    expect(publishBlocker({ ...ready, batchStatus: 'published' })).not.toBeNull();
    expect(publishBlocker({ ...ready, scripts: 0, marked: 0 })).not.toBeNull();
  });
  it('summarises the marks on screen', () => {
    expect(summariseMarks([{ marks: 40 }, { marks: 45.5 }, { marks: null }])).toEqual({ scripts: 3, marked: 2, average: 42.75, highest: 45.5, lowest: 40 });
    expect(summariseMarks([{ marks: null }])).toEqual({ scripts: 1, marked: 0, average: null, highest: null, lowest: null });
  });
});
