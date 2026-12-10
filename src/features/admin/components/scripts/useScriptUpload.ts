import { useMemo, useState } from 'react';
import { matchScripts, maxScriptBatch, scriptPath, type MatchContext, type ScriptMatch } from '../../api/script-match';
import { hasPdfHeader, removeUnrecordedFile, uploadScriptFile } from '../../api/script-upload';
import { registerScript } from '../../api/scripts';

export type UploadPhase = 'idle' | 'uploading' | 'done' | 'failed';
interface UploadItem { file: File; isPdf: boolean; replace: boolean; phase: UploadPhase; progress: number; message: string }
export interface UploadRow extends UploadItem { match: ScriptMatch; canUpload: boolean }

/** Holds one batch of dropped files: matches them to students, uploads the eligible ones and records each with the database. */
export function useScriptUpload(examId: string, subjectCode: string, context: MatchContext, onUploaded: () => void) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState(false);
  const rows = useMemo((): UploadRow[] => {
    const matches = matchScripts(items.map(item => ({ name: item.file.name, size: item.file.size, isPdf: item.isPdf })), context);
    return items.flatMap((item, index) => {
      const match = matches[index];
      if (!match) return [];
      const eligible = match.status === 'ready' || (match.status === 'replace' && item.replace);
      return [{ ...item, match, canUpload: eligible && (item.phase === 'idle' || item.phase === 'failed') }];
    });
  }, [items, context]);
  const patch = (name: string, change: Partial<UploadItem>) => setItems(current => current.map(item => item.file.name === name ? { ...item, ...change } : item));

  async function add(files: File[]) {
    const fresh = await Promise.all(files.map(async (file): Promise<UploadItem> => ({ file, isPdf: await hasPdfHeader(file), replace: false, phase: 'idle', progress: 0, message: '' })));
    const merged = [...items.filter(item => !fresh.some(entry => entry.file.name === item.file.name)), ...fresh];
    setNotice(merged.length > maxScriptBatch ? `A batch holds at most ${maxScriptBatch} files. The first ${maxScriptBatch} were kept; upload the other ${merged.length - maxScriptBatch} in the next batch.` : '');
    setItems(merged.slice(0, maxScriptBatch)); setFinished(false);
  }
  async function start() {
    setBusy(true); setFinished(false);
    for (const row of rows.filter(entry => entry.canUpload)) {
      const roll = row.match.roll;
      if (!roll) continue;
      const name = row.file.name; const path = scriptPath(examId, roll, subjectCode);
      patch(name, { phase: 'uploading', progress: 0, message: '' });
      let stored = false;
      try {
        await uploadScriptFile(path, row.file, progress => patch(name, { progress }));
        stored = true;
        const outcome = await registerScript(examId, roll, path, row.file.size);
        patch(name, { phase: 'done', progress: 100, message: outcome === 'replaced' ? 'Replaced' : 'Uploaded' });
      } catch (failure) {
        // A new file that could not be recorded is removed so no unrecorded PDF is left in storage.
        if (stored && row.match.status === 'ready') await removeUnrecordedFile(path);
        patch(name, { phase: 'failed', message: failure instanceof Error ? failure.message : 'Upload failed. Retry.' });
      }
    }
    setBusy(false); setFinished(true); onUploaded();
  }
  const count = (phase: UploadPhase) => rows.filter(row => row.phase === phase).length;
  return {
    rows, notice, busy, finished, add, start,
    toggleReplace: (name: string) => setItems(current => current.map(item => item.file.name === name ? { ...item, replace: !item.replace } : item)),
    clear: () => { setItems([]); setNotice(''); setFinished(false); },
    pending: rows.filter(row => row.canUpload && row.phase === 'idle').length,
    failed: count('failed'), done: count('done'),
    retryable: rows.filter(row => row.canUpload && row.phase === 'failed').length,
  };
}
