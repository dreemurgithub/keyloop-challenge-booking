/** "2030-01-07T09:00:00+07:00" -> "2030-01-07 09:00" (already in tenant time). */
export function formatLocal(iso: string): string {
  return iso.slice(0, 16).replace('T', ' ');
}

/** Value for <input type="datetime-local"> a day from now, on the hour. */
export function defaultStartInput(): string {
  const d = new Date(Date.now() + 24 * 3600_000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
}

/** Value for <input type="date"> for tomorrow. */
export function defaultDateInput(): string {
  return defaultStartInput().slice(0, 10);
}
