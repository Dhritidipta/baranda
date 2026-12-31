// One year of the garden: what was done, in which months.
import { daysBetween } from './days.js';
import { spentOn } from './money.js';

export const yearOf = (day) => day.slice(0, 4);

/** Each thing done that year with its count per month, the most frequent first. */
export function yearRows(garden, year) {
  return garden.things
    .map((thing) => ({ thing, log: thing.log.filter((day) => yearOf(day) === year) }))
    .filter(({ log }) => log.length)
    .map(({ thing, log }) => ({ thing, count: log.length, months: perMonth(log), longestWait: longestWait(log), spent: spentOn(thing, log) }))
    .sort((a, b) => b.count - a.count);
}

function perMonth(log) {
  const months = Array(12).fill(0);
  for (const day of log) months[Number(day.slice(5, 7)) - 1] += 1;
  return months;
}

/** The longest wait between two times, in days, or null if it happened once. */
function longestWait(log) {
  const waits = log.slice(1).map((day, i) => daysBetween(log[i], day));
  return waits.length ? Math.max(...waits) : null;
}
