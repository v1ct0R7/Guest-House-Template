export const euro = (value: number) => `€${value.toFixed(value % 1 ? 2 : 0)}`;

/** ISO day (YYYY-MM-DD) a number of days after `from` (today by default). */
export function isoDay(days: number, from?: string) {
  const date = from ? new Date(`${from}T00:00:00Z`) : new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Keeps check-out after check-in when the guest moves the arrival date. */
export const checkOutFor = (checkIn: string, checkOut: string) =>
  checkIn && checkOut <= checkIn ? isoDay(1, checkIn) : checkOut;
