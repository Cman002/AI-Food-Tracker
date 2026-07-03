/** Start of the local day for a given timestamp (ms). */
export function startOfDay(ts: number = Date.now()): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** End of the local day (exclusive next-midnight) for a given timestamp (ms). */
export function endOfDay(ts: number = Date.now()): number {
  return startOfDay(ts) + 24 * 60 * 60 * 1000;
}

/** Fraction (0–1) of the current day that has elapsed in local time. */
export function fractionOfDayElapsed(ts: number = Date.now()): number {
  const elapsed = ts - startOfDay(ts);
  return Math.min(1, Math.max(0, elapsed / (24 * 60 * 60 * 1000)));
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Returns an array of `count` day-start timestamps ending today (ascending). */
export function lastNDays(count: number, from: number = Date.now()): number[] {
  const today = startOfDay(from);
  const out: number[] = [];
  for (let i = count - 1; i >= 0; i--) out.push(today - i * DAY_MS);
  return out;
}

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTHS = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
];

/** "THU JUL 3" style header. */
export function formatHeaderDate(ts: number = Date.now()): string {
  const d = new Date(ts);
  return `${WEEKDAYS[d.getDay()]} ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** "Jul 3" short label for charts / lists. */
export function formatShortDate(ts: number): string {
  const d = new Date(ts);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** Fraction (0–1) of the current Mon–Sun week that has elapsed. */
export function fractionOfWeekElapsed(ts: number = Date.now()): number {
  const today = startOfDay(ts);
  const dow = new Date(today).getDay(); // 0 = Sun
  const mondayOffset = (dow + 6) % 7;
  const monday = today - mondayOffset * DAY_MS;
  const elapsed = ts - monday;
  return Math.min(1, Math.max(0, elapsed / (7 * DAY_MS)));
}

/** "MON JUL 1 – SUN JUL 7" for the current week header. */
export function formatWeekRange(ts: number = Date.now()): string {
  const today = startOfDay(ts);
  const dow = new Date(today).getDay();
  const mondayOffset = (dow + 6) % 7;
  const monday = today - mondayOffset * DAY_MS;
  const sunday = monday + 6 * DAY_MS;
  const fmt = (t: number) => {
    const d = new Date(t);
    return `${WEEKDAYS[d.getDay()]} ${MONTHS[d.getMonth()]} ${d.getDate()}`;
  };
  return `${fmt(monday)} – ${fmt(sunday)}`;
}

/** "7:42 PM" time label. */
export function formatTime(ts: number): string {
  const d = new Date(ts);
  let h = d.getHours();
  const m = d.getMinutes().toString().padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${m} ${ampm}`;
}
