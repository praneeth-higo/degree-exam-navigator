const istDateTime = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
/** Shows a stored UTC time in Indian Standard Time. */
export const formatIst = (iso: string) => `${istDateTime.format(new Date(iso))} IST`;
export function formatBytes(bytes: number | null) {
  if (bytes === null) return '—';
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
