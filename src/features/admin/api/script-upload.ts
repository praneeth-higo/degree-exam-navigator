import { supabase } from '@/integrations/supabase/client';
import { pdfHeaderBytes } from './files';

const bucket = 'answer-scripts';
const header = [0x25, 0x50, 0x44, 0x46, 0x2d]; // "%PDF-"
/** True when the file's first bytes are a PDF header; the extension alone is not trusted. */
export async function hasPdfHeader(file: File) {
  const head = new Uint8Array(await file.slice(0, pdfHeaderBytes).arrayBuffer());
  return header.every((byte, index) => head[index] === byte);
}
/** Uploads one script with progress (0–100). The storage rules decide whether the caller may write or overwrite it. */
export async function uploadScriptFile(path: string, file: File, onProgress: (percent: number) => void) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const base = import.meta.env['VITE_SUPABASE_URL']; const key = import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'];
  if (!token || !base || !key) throw new Error('Your session has ended. Sign in again.');
  const target = `${String(base).replace(/\/+$/, '')}/storage/v1/object/${bucket}/${path.split('/').map(encodeURIComponent).join('/')}`;
  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', target);
    request.setRequestHeader('Authorization', `Bearer ${token}`);
    request.setRequestHeader('apikey', String(key));
    request.setRequestHeader('x-upsert', 'true');
    request.setRequestHeader('Content-Type', 'application/pdf');
    request.upload.onprogress = event => { if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100)); };
    request.onload = () => request.status >= 200 && request.status < 300 ? resolve() : reject(new Error(`Could not upload ${file.name}. Please try again.`));
    request.onerror = () => reject(new Error(`Could not upload ${file.name}. Check your connection and retry.`));
    request.send(file);
  });
}
/** Removes a file that was uploaded but could not be recorded; the storage rules refuse this for recorded scripts. */
export async function removeUnrecordedFile(path: string) { await supabase.storage.from(bucket).remove([path]); }
