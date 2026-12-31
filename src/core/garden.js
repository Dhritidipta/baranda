// The garden is one plain object. Every change returns a new one, which is what
// makes undo a matter of keeping the old one.
import { addDays, daysBetween, isDay } from './days.js';
import { statusOf } from './rhythm.js';
import { SPECIES_IDS } from './species.js';

export const FORMAT = 1;
export const MAX_NAME = 40;
export const MAX_NOTE = 500;
export const MAX_DAY_NOTE = 120;
export const MAX_EVERY = 1000;
export const POTS = ['clay', 'green', 'blue', 'white', 'black'];

/** `copiedOn` is the day a copy was last saved as a file. */
export const emptyGarden = () => ({ format: FORMAT, things: [], reminder: { on: false, hour: 9 }, copiedOn: null });

export function plant(garden, { id, name, every, species, pot, last = null, fixed = false }, today) {
  const thing = {
    id, name: name.trim().slice(0, MAX_NAME), every, fixed, species, pot,
    planted: today, log: last ? [last] : [], dayNotes: {}, restUntil: null, note: '', packed: false,
  };
  return { ...garden, things: [...garden.things, thing] };
}

export function edit(garden, id, changes) {
  return { ...garden, things: garden.things.map((t) => (t.id === id ? { ...t, ...changes } : t)) };
}

export function water(garden, id, day) {
  const thing = find(garden, id);
  if (!thing || thing.log.includes(day)) return garden;
  // Filling in an old day says nothing about now, so a rest goes on.
  const isLatest = !thing.log.length || day > thing.log.at(-1);
  return edit(garden, id, { log: [...thing.log, day].sort(), restUntil: isLatest ? null : thing.restUntil });
}

export function unwater(garden, id, day) {
  const { log, dayNotes } = find(garden, id);
  const { [day]: dropped, ...kept } = dayNotes;
  return edit(garden, id, { log: log.filter((d) => d !== day), dayNotes: kept });
}

/** Remembers something about one time: what it cost, who came, where it was. Empty text forgets it. */
export function noteDay(garden, id, day, text) {
  const { [day]: old, ...others } = find(garden, id).dayNotes;
  const note = text.trim().slice(0, MAX_DAY_NOTE);
  return edit(garden, id, { dayNotes: note ? { ...others, [day]: note } : others });
}

/** Puts a thing off for some days, counted from when it is due, or from today if it is late. */
export function rest(garden, id, days, today) {
  const { due } = statusOf(find(garden, id), today);
  return edit(garden, id, { restUntil: addDays(due > today ? due : today, days) });
}

/** What gets thirsty before the day you are back, so it can be done before you go. Soonest first. */
export function dueBefore(garden, back, today) {
  return onBalcony(garden)
    .map((thing) => ({ thing, status: statusOf(thing, today) }))
    .filter(({ status }) => status.due < back)
    .sort((a, b) => (a.status.due < b.status.due ? -1 : 1));
}

/** Lets everything that would get thirsty wait until the day you are back. */
export function restUntilBack(garden, back, today) {
  return dueBefore(garden, back, today).reduce((g, { thing }) => edit(g, thing.id, { restUntil: back }), garden);
}

/** Swaps a pot with its neighbour on the balcony: -1 is the one before, 1 the one after. */
export function move(garden, id, step) {
  const visible = onBalcony(garden);
  const neighbour = visible[visible.findIndex((t) => t.id === id) + step];
  if (!neighbour) return garden;
  const thing = find(garden, id);
  const swapped = new Map([[thing, neighbour], [neighbour, thing]]);
  return { ...garden, things: garden.things.map((t) => swapped.get(t) ?? t) };
}

const COPY_EVERY_DAYS = 90;
const WORTH_COPYING = 20;

/** True when losing the phone would lose a lot: many days logged, and no copy of them for three months. */
export function needsCopy(garden, today) {
  const since = garden.things.flatMap((t) => t.log).filter((day) => !garden.copiedOn || day > garden.copiedOn);
  return since.length >= WORTH_COPYING && (!garden.copiedOn || daysBetween(garden.copiedOn, today) >= COPY_EVERY_DAYS);
}

export const remove = (garden, id) => ({ ...garden, things: garden.things.filter((t) => t.id !== id) });

export const find = (garden, id) => garden.things.find((t) => t.id === id);

export const onBalcony = (garden) => garden.things.filter((t) => !t.packed);

/** Everything done, as day -> things, for the garland. */
export function harvest(garden) {
  const days = new Map();
  for (const thing of garden.things) {
    for (const day of thing.log) {
      if (!days.has(day)) days.set(day, []);
      days.get(day).push(thing);
    }
  }
  return days;
}

export function parseGarden(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('This file is not a Baranda backup.');
  }
  if (!data || typeof data !== 'object' || !Array.isArray(data.things)) {
    throw new Error('This file is not a Baranda backup.');
  }
  if (data.format > FORMAT) throw new Error('This backup is from a newer version of Baranda.');
  const seen = new Set();
  const things = data.things.map(cleanThing).filter((t) => t && !seen.has(t.id) && seen.add(t.id));
  const hour = data.reminder?.hour;
  return {
    format: FORMAT,
    things,
    reminder: {
      on: data.reminder?.on === true,
      hour: Number.isInteger(hour) && hour >= 0 && hour < 24 ? hour : 9,
    },
    copiedOn: isDay(data.copiedOn) ? data.copiedOn : null,
  };
}

// Backups can be edited by hand, so nothing in them is taken on trust.
function cleanThing(raw) {
  if (!raw || typeof raw.id !== 'string' || typeof raw.name !== 'string' || !raw.name.trim()) return null;
  const log = Array.isArray(raw.log) ? [...new Set(raw.log.filter(isDay))].sort() : [];
  const every = Math.round(Number(raw.every));
  return {
    id: raw.id,
    name: raw.name.trim().slice(0, MAX_NAME),
    every: every >= 1 && every <= MAX_EVERY ? every : 7,
    fixed: raw.fixed === true,
    species: SPECIES_IDS.includes(raw.species) ? raw.species : SPECIES_IDS[0],
    pot: POTS.includes(raw.pot) ? raw.pot : POTS[0],
    planted: isDay(raw.planted) ? raw.planted : log[0] ?? '2026-01-01',
    log,
    dayNotes: cleanDayNotes(raw.dayNotes, log),
    restUntil: isDay(raw.restUntil) ? raw.restUntil : null,
    note: typeof raw.note === 'string' ? raw.note.slice(0, MAX_NOTE) : '',
    packed: raw.packed === true,
  };
}

function cleanDayNotes(raw, log) {
  const isNote = ([day, text]) => log.includes(day) && typeof text === 'string' && text.trim();
  return Object.fromEntries(Object.entries(raw ?? {}).filter(isNote)
    .map(([day, text]) => [day, text.trim().slice(0, MAX_DAY_NOTE)]));
}
