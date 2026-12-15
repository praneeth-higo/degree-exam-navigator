import { describe, expect, it, vi, beforeEach } from 'vitest';
const mock = vi.hoisted(() => ({ rpc: vi.fn(), remove: vi.fn(), from: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: mock.rpc, storage: { from: mock.from } } }));
import { deleteRecord, removeSchedulePdf } from './admin-control';
import { editAccountSchema } from './admin-control-schema';

beforeEach(() => { vi.resetAllMocks(); mock.from.mockReturnValue({ remove: mock.remove }); });
describe('Admin delete and private-file cleanup', () => {
  it('does not remove a PDF when the record deletion is blocked by linked records', async () => {
    mock.rpc.mockResolvedValue({ error: { code: 'P0001', message: 'Remove the linked exams first.' } });
    await expect(deleteRecord('assessment', crypto.randomUUID())).rejects.toThrow('Remove the linked exams first.');
    expect(mock.remove).not.toHaveBeenCalled();
  });
  it('removes only the file returned by the successful protected delete', async () => {
    mock.rpc.mockResolvedValue({ data: { files: [{ bucket: 'answer-scripts', path: 'exam/ROLL_SUBJECT.pdf' }] }, error: null });
    mock.remove.mockResolvedValue({ error: null });
    await expect(deleteRecord('script', crypto.randomUUID())).resolves.toBe('');
    expect(mock.from).toHaveBeenCalledWith('answer-scripts');
    expect(mock.remove).toHaveBeenCalledWith(['exam/ROLL_SUBJECT.pdf']);
  });
  it('reports partial cleanup instead of claiming the private PDF was removed', async () => {
    mock.rpc.mockResolvedValue({ data: { files: [{ bucket: 'question-papers', path: 'paper.pdf' }] }, error: null });
    mock.remove.mockResolvedValue({ error: { message: 'Storage unavailable' } });
    await expect(deleteRecord('paper', crypto.randomUUID())).resolves.toContain('private PDF could not be removed');
  });
  it('unlinks an official PDF before deleting the storage file, without deleting the assessment', async () => {
    const id = crypto.randomUUID(); mock.rpc.mockResolvedValue({ data: 'assessment/official.pdf', error: null });
    mock.remove.mockResolvedValue({ error: null });
    await expect(removeSchedulePdf(id)).resolves.toBe('');
    expect(mock.rpc).toHaveBeenCalledWith('admin_remove_schedule_pdf', { _assessment_id: id });
    expect(mock.remove).toHaveBeenCalledWith(['assessment/official.pdf']);
  });
  it('requires a non-empty account name with at most 120 characters', () => {
    const targetId = crypto.randomUUID();
    expect(editAccountSchema.safeParse({ targetId, full_name: ' ' }).success).toBe(false);
    expect(editAccountSchema.safeParse({ targetId, full_name: 'x'.repeat(121) }).success).toBe(false);
    expect(editAccountSchema.parse({ targetId, full_name: ' Teacher ' }).full_name).toBe('Teacher');
  });
});
