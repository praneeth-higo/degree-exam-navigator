import { supabase } from '@/integrations/supabase/client';

export const maxPdfBytes = 10 * 1024 * 1024;
export type FileBucket = 'schedule-pdfs' | 'question-papers';
const pdfHeader = [0x25, 0x50, 0x44, 0x46, 0x2d]; // "%PDF-"

/** Returns a friendly reason the file cannot be uploaded, or null when it is an acceptable PDF. */
export function pdfProblemFromParts(name: string, type: string, size: number, head: Uint8Array): string | null {
  if (!/\.pdf$/i.test(name) || (type !== '' && type !== 'application/pdf')) return `${name} is not a PDF. Only PDF files can be uploaded.`;
  if (size === 0) return `${name} is empty.`;
  if (size > maxPdfBytes) return `${name} is larger than 10 MB. Choose a smaller PDF.`;
  if (!pdfHeader.every((byte, index) => head[index] === byte)) return `${name} does not look like a real PDF. Export it as PDF and try again.`;
  return null;
}
export async function pdfProblem(file: File) {
  const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  return pdfProblemFromParts(file.name, file.type, file.size, head);
}
export async function uploadPdf(bucket: FileBucket, folder: string, file: File) {
  const problem = await pdfProblem(file);
  if (problem) throw new Error(problem);
  const path = `${folder}/${crypto.randomUUID()}.pdf`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: 'application/pdf', upsert: false });
  if (error) throw new Error(`Could not upload ${file.name}. Please try again.`);
  return path;
}
export async function removeStoredFile(bucket: FileBucket, path: string) { await supabase.storage.from(bucket).remove([path]); }
/** Opens a private file through a link that expires after one minute. */
export async function openStoredFile(bucket: FileBucket, path: string) {
  const tab = window.open('', '_blank');
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 60);
  if (error || !data?.signedUrl) { tab?.close(); throw new Error('Could not open the file. Please try again.'); }
  if (tab) tab.location.href = data.signedUrl; else window.location.assign(data.signedUrl);
}
