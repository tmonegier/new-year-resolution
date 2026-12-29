const DAY = 24 * 60 * 60 * 1000;

/** Today in the user's own time zone, as yyyy-mm-dd. */
export function todayIso(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function daysInYear(year: number): number {
  return (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / DAY;
}

/** Days completed at the end of the given date: 1 for 1 January, 365 or 366 for 31 December. */
export function dayOfYear(iso: string): number {
  return (Date.parse(iso) - Date.UTC(Number(iso.slice(0, 4)), 0, 1)) / DAY + 1;
}

/** Share of the year gone by, from 0 (not started) to 1 (over). */
export function yearElapsed(year: number, today: string): number {
  const current = Number(today.slice(0, 4));
  if (year !== current) return year < current ? 1 : 0;
  return dayOfYear(today) / daysInYear(year);
}

export function formatNumber(value: number): string {
  return value.toLocaleString('en', { maximumFractionDigits: 2 });
}

/** Where progress stands against a steady pace towards one target. */
export function paceStatus(
  progress: number,
  target: number,
  unit: string,
  year: number,
  today: string,
): string {
  if (progress >= target) return 'Reached';
  const elapsed = yearElapsed(year, today);
  if (elapsed === 0) return 'Not started';
  if (elapsed === 1) return `${formatNumber(target - progress)} ${unit} short`;
  const gap = Math.round((progress - target * elapsed) * 10) / 10;
  if (gap === 0) return 'On pace';
  return `${formatNumber(Math.abs(gap))} ${unit} ${gap > 0 ? 'ahead of' : 'behind'} pace`;
}
