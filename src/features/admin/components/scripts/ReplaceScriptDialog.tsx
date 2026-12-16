import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { maxScriptBytes } from '../../api/script-match';
import { hasPdfHeader, uploadScriptFile } from '../../api/script-upload';
import { registerScript, type ScriptRow } from '../../api/scripts';
/** File editing means replacement only, never editing marks or moving a script to a different student. */
export function ReplaceScriptDialog({ script, examId, onClose }: { script: ScriptRow; examId: string; onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null); const queryClient = useQueryClient();
  const mutation = useMutation({ mutationFn: async () => {
    if (!file || !/\.pdf$/i.test(file.name) || !await hasPdfHeader(file)) throw new Error('Choose a valid PDF.');
    if (file.size === 0 || file.size > maxScriptBytes) throw new Error('Choose a PDF between 1 byte and 15 MB.');
    if (file.name.toUpperCase() !== script.file_path.split('/').at(-1)?.toUpperCase()) throw new Error('The PDF name must match the existing roll number and subject code.');
    await uploadScriptFile(script.file_path, file, () => {});
    await registerScript(examId, script.roll_no, script.file_path, file.size);
  }, onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ['answer-scripts', examId] }); onClose(); } });
  return <Dialog open onOpenChange={open => { if (!open && !mutation.isPending) onClose(); }}><DialogContent>
    <DialogTitle>Replace script of {script.roll_no}</DialogTitle>
    <DialogDescription>Replace only the uploaded PDF, named {script.file_path.split('/').at(-1)}. Scripts in evaluation cannot be replaced. No marks are edited.</DialogDescription>
    <label className="form-field" htmlFor="replacement-script">Replacement PDF<input id="replacement-script" type="file" accept="application/pdf,.pdf" onChange={event => { setFile(event.target.files?.[0] ?? null); mutation.reset(); }} /></label>
    {mutation.error && <p role="alert" className="text-sm text-danger">{mutation.error.message}</p>}
    <div className="flex justify-end gap-2"><Button variant="outline" disabled={mutation.isPending} onClick={onClose}>Cancel</Button><Button disabled={!file || mutation.isPending} onClick={() => mutation.mutate()}>{mutation.isPending ? 'Replacing…' : 'Replace PDF'}</Button></div>
  </DialogContent></Dialog>;
}
