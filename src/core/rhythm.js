// Works out how often a thing really happens, and how its plant feels about it.
import { addDays, daysBetween } from './days.js';

const RECENT_GAPS = 6;
// Your first guess counts as two gaps, until there are enough real ones.
const GUESS_WEIGHT = 2;
const ENOUGH_GAPS = 4;

// How many gaps count as "lately", and how much longer they must be to call it slipping.
const LATELY = 3;
const SLIPPING_RATIO = 1.5;
const SLIPPING_DAYS = 2;

const DROOP_STARTS = 0.85;
const DROOP_FULL = 2.2;

export const MOODS = ['happy', 'soon', 'thirsty', 'parched'];

export function gaps(log) {
  return log.slice(1).map((day, i) => daysBetween(log[i], day));
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Days between waterings: the number you set, or the one you live by. */
export function rhythmOf(thing) {
  if (thing.fixed) return thing.every;
  const recent = gaps(thing.log).slice(-RECENT_GAPS);
  const guesses = recent.length >= ENOUGH_GAPS ? 0 : GUESS_WEIGHT;
  // The median shrugs off the one time you were away for a month.
  return Math.max(1, Math.round(median([...recent, ...Array(guesses).fill(thing.every)])));
}

export const hasLearned = (thing) => !thing.fixed && thing.log.length > ENOUGH_GAPS;

/**
 * A plant that learns your pace gets used to being neglected, and stays fresh all the way from every
 * three days to every ten. This notices: it returns the pace before and lately, or null if nothing slipped.
 */
export function slippingOf(thing) {
  if (thing.fixed) return null;
  const all = gaps(thing.log);
  const before = all.slice(0, -LATELY).slice(-RECENT_GAPS);
  if (before.length < ENOUGH_GAPS) return null;
  const [was, now] = [before, all.slice(-LATELY)].map((some) => Math.max(1, Math.round(median(some))));
  return now >= was * SLIPPING_RATIO && now - was >= SLIPPING_DAYS ? { was, now } : null;
}

export function statusOf(thing, today) {
  const rhythm = rhythmOf(thing);
  const last = thing.log.at(-1) ?? null;
  const natural = addDays(last ?? thing.planted, rhythm);
  // A rest can only put the date off, never bring it closer.
  const putOff = Boolean(thing.restUntil && thing.restUntil > natural);
  const due = putOff ? thing.restUntil : natural;
  const resting = putOff && due > today;
  const daysLeft = daysBetween(today, due);
  const ratio = (rhythm - daysLeft) / rhythm;

  let mood = 'happy';
  if (!resting) {
    if (ratio >= 1.6 && daysLeft <= -2) mood = 'parched';
    else if (daysLeft <= 0) mood = 'thirsty';
    else if (ratio >= 0.75 && daysLeft <= 7) mood = 'soon';
  }
  const droop = resting ? 0 : clamp((ratio - DROOP_STARTS) / (DROOP_FULL - DROOP_STARTS));
  return { rhythm, last, due, daysLeft, ratio, mood, droop: daysLeft > 0 ? Math.min(droop, 0.12) : Math.max(droop, 0.3), resting };
}

export const needsWater = (status) => status.mood === 'thirsty' || status.mood === 'parched';

/** Plants start as sturdy cuttings and fill out over their first dozen waterings. */
export function growthOf(thing) {
  return 0.4 + 0.6 * (1 - Math.exp(-thing.log.length / 5));
}

/** Most overdue first, measured against each thing's own rhythm. */
export function byThirst(today) {
  return (a, b) => {
    const [x, y] = [statusOf(a, today), statusOf(b, today)];
    return needsWater(y) - needsWater(x) || (needsWater(x) ? y.ratio - x.ratio : x.daysLeft - y.daysLeft);
  };
}

function clamp(value) {
  return Math.min(1, Math.max(0, value));
}
