import { useState, type DragEvent } from 'react';
import { Button } from '@/components/ui/button';
import { maxScriptBatch } from '../../api/script-match';

/** Drop area for many answer-script PDFs at once. */
export function ScriptDropzone({ subjectCode, disabled, onFiles }: { subjectCode: string; disabled: boolean; onFiles: (files: File[]) => void }) {
  const [dragging, setDragging] = useState(false);
  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault(); setDragging(false);
    if (!disabled) onFiles(Array.from(event.dataTransfer.files));
  }
  return <div className="dropzone" data-active={dragging} onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={drop}>
    <p>Drag answer-script PDFs here, or choose them. Name each file <span className="font-medium text-foreground">ROLLNO_{subjectCode}.pdf</span>.</p>
    <p className="mt-1">Up to {maxScriptBatch} files per batch, 15 MB each.</p>
    <Button className="mt-3" variant="outline" size="sm" asChild><label className={disabled ? 'pointer-events-none opacity-50' : 'cursor-pointer'}>Choose PDFs
      <input className="sr-only" type="file" multiple accept="application/pdf,.pdf" aria-label="Answer script PDFs" disabled={disabled}
        onChange={event => { onFiles(Array.from(event.target.files ?? [])); event.target.value = ''; }} />
    </label></Button>
  </div>;
}
