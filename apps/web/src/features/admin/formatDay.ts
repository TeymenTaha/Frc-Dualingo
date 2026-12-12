/** Formats a `YYYY-MM-DD` day key as a date without shifting it by the viewer's time zone. */
export function formatDayKey(dayKey: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(
    new Date(`${dayKey}T00:00:00Z`),
  );
}
