import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  dueBefore, edit, emptyGarden, find, harvest, move, needsCopy, noteDay, parseGarden, plant, rest, restUntilBack, unwater, water,
} from '../src/core/garden.js';
import { sampleGarden } from '../src/core/sample.js';
import { addDays } from '../src/core/days.js';
import { snapshot } from '../src/core/snapshot.js';
import { IDEAS } from '../src/core/ideas.js';
import { SPECIES_IDS } from '../src/core/species.js';

const TODAY = '2026-12-29';
const one = () => plant(emptyGarden(), { id: 'a', name: '  Call Ma ', every: 3, species: 'jaba', pot: 'clay' }, TODAY);

test('watering keeps days in order, counts a day once and ends a rest', () => {
  let garden = rest(one(), 'a', 5, TODAY);
  garden = water(garden, 'a', TODAY);
  garden = water(garden, 'a', '2026-12-01');
  garden = water(garden, 'a', TODAY);
  assert.deepEqual(find(garden, 'a').log, ['2026-12-01', TODAY]);
  assert.equal(find(garden, 'a').restUntil, null);
  assert.deepEqual(find(unwater(garden, 'a', TODAY), 'a').log, ['2026-12-01']);
});

test('a rest starts from the due date, or from today when it is late', () => {
  assert.equal(find(rest(one(), 'a', 7, TODAY), 'a').restUntil, '2027-01-08');
  assert.equal(find(rest(water(one(), 'a', '2026-12-01'), 'a', 7, TODAY), 'a').restUntil, '2027-01-05');
});

test('logging an old day does not end a rest', () => {
  const garden = rest(water(one(), 'a', '2026-12-20'), 'a', 7, TODAY);
  assert.equal(find(water(garden, 'a', '2026-12-10'), 'a').restUntil, '2027-01-05');
  assert.equal(find(water(garden, 'a', '2026-12-28'), 'a').restUntil, null);
});

test('a note belongs to one time and goes when that time is removed', () => {
  let garden = noteDay(water(one(), 'a', TODAY), 'a', TODAY, '  ₹905 ');
  assert.deepEqual(find(garden, 'a').dayNotes, { [TODAY]: '₹905' });
  assert.deepEqual(find(noteDay(garden, 'a', TODAY, ' '), 'a').dayNotes, {});
  garden = unwater(garden, 'a', TODAY);
  assert.deepEqual(find(garden, 'a').dayNotes, {});
});

test('before a trip, lists what gets thirsty meanwhile and lets it wait', () => {
  let garden = plant(one(), { id: 'rare', name: 'Dentist', every: 180, species: 'cactus', pot: 'blue' }, TODAY);
  garden = plant(garden, { id: 'late', name: 'Walk', every: 2, species: 'genda', pot: 'blue', last: '2026-12-01' }, TODAY);
  garden = edit(plant(garden, { id: 'packed', name: 'Old', every: 2, species: 'fern', pot: 'clay' }, TODAY), 'packed', { packed: true });
  const back = '2027-01-10';
  assert.deepEqual(dueBefore(garden, back, TODAY).map(({ thing }) => thing.id), ['late', 'a']);
  garden = restUntilBack(garden, back, TODAY);
  assert.deepEqual(garden.things.map((t) => t.restUntil), [back, null, back, null]);
  assert.deepEqual(dueBefore(garden, back, TODAY), []);
});

test('a pot swaps with its neighbour, skipping packed ones, and stops at the ends', () => {
  let garden = one();
  for (const id of ['b', 'c']) garden = plant(garden, { id, name: id, every: 2, species: 'genda', pot: 'blue' }, TODAY);
  garden = edit(garden, 'b', { packed: true });
  const order = (g) => g.things.map((t) => t.id).join('');
  assert.equal(order(move(garden, 'c', -1)), 'cba');
  assert.equal(move(garden, 'a', -1), garden);
  assert.equal(move(garden, 'c', 1), garden);
});

test('asks for a copy once there is much to lose, and again after three months', () => {
  const logged = (count, garden = one()) => Array.from({ length: count }).reduce((g, _, i) => water(g, 'a', addDays(TODAY, -i)), garden);
  assert.equal(needsCopy(logged(19), TODAY), false);
  assert.equal(needsCopy(logged(20), TODAY), true);
  const copied = { ...logged(60), copiedOn: addDays(TODAY, -40) };
  assert.equal(needsCopy(copied, TODAY), false);
  assert.equal(needsCopy(copied, addDays(TODAY, 50)), true);
  assert.equal(needsCopy({ ...copied, copiedOn: TODAY }, addDays(TODAY, 200)), false, 'nothing new since the copy');
});

test('changes never touch the garden they started from', () => {
  const garden = one();
  const copy = structuredClone(garden);
  water(garden, 'a', TODAY);
  edit(garden, 'a', { name: 'B' });
  assert.deepEqual(garden, copy);
});

test('a tick for a plant that is gone is ignored', () => {
  const garden = one();
  assert.equal(water(garden, 'gone', TODAY), garden);
});

test('a backup comes back as it was', () => {
  const garden = sampleGarden(TODAY);
  assert.deepEqual(parseGarden(JSON.stringify(garden)), garden);
});

test('a backup from before notes had days still opens', () => {
  const { dayNotes, ...old } = find(water(one(), 'a', TODAY), 'a');
  assert.deepEqual(parseGarden(JSON.stringify({ things: [old] })).things[0].dayNotes, {});
  const edited = { ...old, dayNotes: { [TODAY]: 'x'.repeat(500), '2020-01-01': 'not logged', constructor: 3 } };
  const cleaned = parseGarden(JSON.stringify({ things: [edited] })).things[0].dayNotes;
  assert.deepEqual(Object.keys(cleaned), [TODAY]);
  assert.equal(cleaned[TODAY].length, 120);
});

test('refuses files that are not backups, or are from the future', () => {
  for (const text of ['', 'hello', 'null', '[]', '{"things":3}']) assert.throws(() => parseGarden(text), /not a Baranda backup/);
  assert.throws(() => parseGarden('{"format":99,"things":[]}'), /newer version/);
});

test('repairs a hand-edited backup instead of trusting it', () => {
  const { things, reminder } = parseGarden(JSON.stringify({
    things: [
      { id: 'a', name: 'x'.repeat(200), every: -4, species: '<img>', pot: 7, log: ['2026-02-30', '2026-03-02', '2026-03-01', '2026-03-01', 5], note: {}, restUntil: 'soon' },
      { id: 'a', name: 'Same id' }, { id: 'b', name: ' ' }, null,
    ],
    reminder: { on: 'yes', hour: 30 },
  }));
  assert.equal(things.length, 1);
  assert.deepEqual(things[0].log, ['2026-03-01', '2026-03-02']);
  assert.equal(things[0].name.length, 40);
  assert.equal(things[0].every, 7);
  assert.ok(SPECIES_IDS.includes(things[0].species));
  assert.equal(things[0].restUntil, null);
  assert.deepEqual(reminder, { on: false, hour: 9 });
});

test('the garland groups what was done by day', () => {
  let garden = plant(one(), { id: 'b', name: 'Walk', every: 2, species: 'genda', pot: 'blue', last: TODAY }, TODAY);
  garden = water(garden, 'a', TODAY);
  assert.deepEqual(harvest(garden).get(TODAY).map((t) => t.id), ['a', 'b']);
});

test('the phone side gets due dates, and nothing about packed plants or notes', () => {
  let garden = water(one(), 'a', '2026-12-27');
  garden = edit(garden, 'a', { note: 'secret' });
  garden = edit(plant(garden, { id: 'b', name: 'Old', every: 2, species: 'genda', pot: 'blue' }, TODAY), 'b', { packed: true });
  assert.deepEqual(snapshot(garden, TODAY), {
    reminder: { on: false, hour: 9 },
    items: [{ id: 'a', name: 'Call Ma', rhythm: 3, last: '2026-12-27', due: '2026-12-30' }],
  });
});

test('every idea has a plant that exists', () => {
  for (const idea of IDEAS.flatMap((g) => g.things)) assert.ok(SPECIES_IDS.includes(idea.species) && idea.every > 0, idea.name);
});
