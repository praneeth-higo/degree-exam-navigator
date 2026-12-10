import { supabase } from '@/integrations/supabase/client';

/** Opens a private file in a new tab through a link that expires after the given number of seconds. */
export async function openSignedFile(bucket: string, path: string | (() => Promise<string>), seconds: number) {
  // The tab is opened before any waiting so the browser does not block it as a pop-up.
  const tab = window.open('', '_blank');
  try {
    const name = typeof path === 'string' ? path : await path();
    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(name, seconds);
    if (error || !data?.signedUrl) throw new Error('No link');
    if (tab) tab.location.href = data.signedUrl; else window.location.assign(data.signedUrl);
  } catch {
    tab?.close();
    throw new Error('Could not open the file. Please try again.');
  }
}

/** Saves text the page built (for example a CSV) as a file on the user's device. */
export function downloadText(text: string, filename: string, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url; link.download = filename;
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
