// Days are 'YYYY-MM-DD' strings in the phone's own time zone. Counting in whole
// days keeps "yesterday" right across midnight, travel and clock changes.

const MS_PER_DAY = 86_400_000;
const PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const pad = (n) => String(n).padStart(2, '0');

export function toDay(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function isDay(value) {
  if (typeof value !== 'string' || !PATTERN.test(value)) return false;
  return fromIndex(toIndex(value)) === value;
}

function toIndex(day) {
  const [, y, m, d] = PATTERN.exec(day);
  return Math.round(Date.UTC(+y, +m - 1, +d) / MS_PER_DAY);
}

function fromIndex(index) {
  return new Date(index * MS_PER_DAY).toISOString().slice(0, 10);
}

export const addDays = (day, count) => fromIndex(toIndex(day) + count);

/** Whole days from `from` to `to`; negative when `to` is earlier. */
export const daysBetween = (from, to) => toIndex(to) - toIndex(from);

/** 0 is Monday. 1 January 1970 was a Thursday. */
export const weekday = (day) => (((toIndex(day) + 3) % 7) + 7) % 7;

export const monthOf = (day) => day.slice(0, 7);

export function shiftMonth(month, count) {
  const [y, m] = month.split('-').map(Number);
  const total = y * 12 + (m - 1) + count;
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}`;
}

export function daysInMonth(month) {
  return daysBetween(`${month}-01`, `${shiftMonth(month, 1)}-01`);
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function monthName(month) {
  const [y, m] = month.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

export function longDay(day, today) {
  const [y, m, d] = day.split('-').map(Number);
  const year = today && today.slice(0, 4) === day.slice(0, 4) ? '' : ` ${y}`;
  return `${WEEKDAYS[weekday(day)].slice(0, 3)}, ${d} ${MONTHS[m - 1]}${year}`;
}

/** A length of time in the unit a person would use: "9 days", "6 weeks", "4 months". */
export function span(days) {
  const say = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'}`;
  if (days < 21) return say(days, 'day');
  if (days < 60) return say(Math.round(days / 7), 'week');
  if (days < 700) return say(Math.round(days / 30.4), 'month');
  return say(Math.round(days / 365), 'year');
}

export function ago(day, today) {
  const n = daysBetween(day, today);
  if (n <= 0) return 'today';
  if (n === 1) return 'yesterday';
  return `${span(n)} ago`;
}
