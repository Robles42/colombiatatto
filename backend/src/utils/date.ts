export function formatStudioDate(utc: string | Date, timezone: string): string {
  return new Intl.DateTimeFormat('es-MX', { timeZone: timezone, dateStyle: 'long', timeStyle: 'short' }).format(new Date(utc));
}
