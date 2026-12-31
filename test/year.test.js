import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyGarden, plant, water } from '../src/core/garden.js';
import { yearRows } from '../src/core/year.js';

test('a year has a row for each thing done in it, the most frequent first', () => {
  const add = (garden, id, days) => days.reduce((g, day) => water(g, id, day),
    plant(garden, { id, name: id, every: 3, species: 'jaba', pot: 'clay' }, '2026-01-01'));
  let garden = add(emptyGarden(), 'haircut', ['2025-12-30', '2026-02-10']);
  garden = add(garden, 'walk', ['2026-01-05', '2026-01-09', '2026-12-31', '2027-01-01']);
  garden = add(garden, 'never', []);

  const rows = yearRows(garden, '2026');
  assert.deepEqual(rows.map(({ thing, count, longestWait }) => [thing.id, count, longestWait]), [['walk', 3, 356], ['haircut', 1, null]]);
  assert.deepEqual(rows[0].months, [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
});
