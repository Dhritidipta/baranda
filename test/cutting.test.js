import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cuttingLink, queryFrom, readCutting } from '../src/core/cutting.js';
import { IDEAS } from '../src/core/ideas.js';

const thing = { name: 'Ma & “chai” #1', every: 3, fixed: true, species: 'jaba', pot: 'blue', log: ['2026-01-01'], note: 'secret', dayNotes: {} };
const open = (link) => readCutting(queryFrom(new URL(link).hash));

test('a cutting arrives as it was given, without its history', () => {
  const link = cuttingLink(thing);
  assert.deepEqual(open(link), { name: thing.name, every: 3, species: 'jaba', pot: 'blue' });
  assert.doesNotMatch(link, /secret|2026/);
  assert.equal(new URL(link).search, '', 'nothing of it is sent to the website');
});

test('a link made by hand cannot plant nonsense', () => {
  assert.deepEqual(readCutting(`name=${'x'.repeat(200)}&every=-4&species=<img>&pot=gold`), {
    name: 'x'.repeat(40), every: 7, species: 'tulsi', pot: 'clay',
  });
  assert.equal(readCutting('name=%20'), null);
  assert.equal(queryFrom('#other'), null);
});

test('every idea can be given away', () => {
  for (const idea of IDEAS.flatMap((g) => g.things)) {
    assert.equal(open(cuttingLink({ ...thing, ...idea })).name, idea.name);
  }
});
