const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function dayNumber(date: string): number {
  return Math.floor(Date.parse(`${date}T00:00:00.000Z`) / MS_PER_DAY);
}

export function dateFromDay(day: number): string {
  return new Date(day * MS_PER_DAY).toISOString().slice(0, 10);
}

export function addDays(date: string, delta: number): string {
  return dateFromDay(dayNumber(date) + delta);
}

export function todayCalendarDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns the upcoming calendar date matching an ISO weekday (1=Mon..7=Sun).
 * If today already matches, returns today.
 */
export function nextWeekdayDate(isoWeekday: number, fromDate = todayCalendarDate()): string {
  const parsed = new Date(`${fromDate}T00:00:00.000Z`);
  const jsDay = parsed.getUTCDay(); // 0=Sun..6=Sat
  const currentIso = jsDay === 0 ? 7 : jsDay;
  const diff = (isoWeekday - currentIso + 7) % 7;
  return addDays(fromDate, diff);
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAY_NAMES = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];

export function formatReadableDate(date: string): string {
  if (!isCalendarDate(date)) return date;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  const weekday = WEEKDAY_NAMES[parsed.getUTCDay()] ?? '';
  const month = MONTH_NAMES[parsed.getUTCMonth()] ?? '';
  const day = parsed.getUTCDate();
  const year = parsed.getUTCFullYear();
  return `${weekday}, ${month} ${day}, ${year}`;
}

export function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function createId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const time = Date.now().toString(36);
  return `${prefix}_${time}_${rand}`;
}
