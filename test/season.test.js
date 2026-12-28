import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasLights, isMonsoon } from '../src/core/season.js';

test('it rains from June to September', () => {
  assert.deepEqual(['2027-05-31', '2027-06-01', '2027-09-30', '2027-10-01'].map(isMonsoon), [false, true, true, false]);
});

test('the lights are up for Diwali and across the new year', () => {
  for (const day of ['2026-11-08', '2027-10-29', '2026-12-29', '2027-01-01']) assert.ok(hasLights(day), day);
  for (const day of ['2026-10-01', '2026-12-01', '2027-01-03', '2027-06-01']) assert.equal(hasLights(day), false, day);
});
