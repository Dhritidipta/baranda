// A cutting is a plant without its history, written into a link for a friend. The part of a link
// after # never leaves the browser, so the website doesn't get to see it either.
import { MAX_EVERY, MAX_NAME, POTS } from './garden.js';
import { rhythmOf } from './rhythm.js';
import { SPECIES_IDS } from './species.js';

export const SITE = 'https://dhritidipta.github.io/baranda/';
const MARK = '#cutting?';

export function cuttingQuery({ species, pot, name, ...thing }) {
  return new URLSearchParams({ name, every: rhythmOf(thing), species, pot }).toString();
}

export const cuttingLink = (thing) => `${SITE}${MARK}${cuttingQuery(thing)}`;

/** The query in the address of a page that was opened from such a link, or null. */
export const queryFrom = (hash) => (hash.startsWith(MARK) ? hash.slice(MARK.length) : null);

/** Reads a cutting. Anyone can write such a link, so what makes no sense in it is replaced. Null without a name. */
export function readCutting(query) {
  const given = new URLSearchParams(query);
  const name = (given.get('name') ?? '').trim().slice(0, MAX_NAME);
  if (!name) return null;
  const every = Number(given.get('every'));
  const oneOf = (allowed, value) => (allowed.includes(value) ? value : allowed[0]);
  return {
    name,
    every: Number.isInteger(every) && every >= 1 && every <= MAX_EVERY ? every : 7,
    species: oneOf(SPECIES_IDS, given.get('species')),
    pot: oneOf(POTS, given.get('pot')),
  };
}
