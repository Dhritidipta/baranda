import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays } from '../src/core/days.js';
import { byThirst, growthOf, hasLearned, needsWater, rhythmOf, statusOf, slippingOf } from '../src/core/rhythm.js';

const TODAY = '2026-12-29';
const daysAgo = (...days) => days.map((n) => addDays(TODAY, -n)).sort();
const thing = (props) => ({ id: 'a', name: 'A', every: 7, fixed: false, planted: TODAY, log: [], restUntil: null, ...props });

test('goes by your guess until there is something to learn from', () => {
  assert.equal(rhythmOf(thing({})), 7);
  assert.equal(rhythmOf(thing({ log: daysAgo(20, 0) })), 7);
});

test('learns the usual gap and shrugs off one long absence', () => {
  assert.equal(rhythmOf(thing({ log: daysAgo(0, 10, 20, 31, 90, 100) })), 10);
  assert.equal(hasLearned(thing({ log: daysAgo(0, 10, 20, 31, 90) })), true);
});

test('only the recent gaps count, so it follows you when your pace changes', () => {
  const log = daysAgo(0, 3, 6, 9, 12, 15, 18, 48, 78, 108, 138, 168, 198);
  assert.equal(rhythmOf(thing({ log })), 3);
});

test('a fixed number is never overruled', () => {
  assert.equal(rhythmOf(thing({ fixed: true, log: daysAgo(0, 30, 60, 90, 120, 150) })), 7);
});

test('mood goes from happy to parched', () => {
  const mood = (n) => statusOf(thing({ log: daysAgo(n) }), TODAY).mood;
  assert.deepEqual([0, 5, 6, 7, 10, 12, 40].map(mood), ['happy', 'happy', 'soon', 'thirsty', 'thirsty', 'parched', 'parched']);
});

test('droop never goes down as days pass, and stays between 0 and 1', () => {
  for (const every of [1, 2, 7, 30, 365]) {
    let before = 0;
    for (let n = 0; n < every * 4; n += 1) {
      const { droop } = statusOf(thing({ every, fixed: true, log: daysAgo(n) }), TODAY);
      assert.ok(droop >= before && droop <= 1, `every ${every}, day ${n}: ${droop}`);
      before = droop;
    }
  }
});

test('a daily thing done yesterday is due today, not already parched', () => {
  const status = statusOf(thing({ every: 1, fixed: true, log: daysAgo(1) }), TODAY);
  assert.equal(status.daysLeft, 0);
  assert.equal(status.mood, 'thirsty');
});

test('something never done counts from the day it was planted', () => {
  assert.equal(statusOf(thing({ planted: addDays(TODAY, -3) }), TODAY).daysLeft, 4);
});

test('resting quiets a thirsty plant until the day it ends', () => {
  const resting = thing({ log: daysAgo(30), restUntil: addDays(TODAY, 3) });
  assert.equal(statusOf(resting, TODAY).mood, 'happy');
  assert.equal(statusOf(resting, TODAY).daysLeft, 3);
  assert.equal(needsWater(statusOf(resting, addDays(TODAY, 3))), true);
});

test('a rest that ends before the thing is due changes nothing', () => {
  const status = statusOf(thing({ every: 30, log: daysAgo(0), restUntil: addDays(TODAY, 3) }), TODAY);
  assert.equal(status.due, addDays(TODAY, 30));
  assert.equal(status.resting, false);
});

test('sorts the most overdue for its own rhythm first', () => {
  const list = [
    thing({ id: 'fresh', log: daysAgo(0) }),
    thing({ id: 'yearly', every: 365, log: daysAgo(370) }),
    thing({ id: 'weekly', log: daysAgo(12) }),
    thing({ id: 'soon', log: daysAgo(6) }),
  ];
  assert.deepEqual(list.sort(byThirst(TODAY)).map((t) => t.id), ['weekly', 'yearly', 'soon', 'fresh']);
});

test('plants grow with every watering and never past full size', () => {
  const sizes = [0, 1, 5, 20, 200].map((n) => growthOf({ log: Array(n) }));
  assert.deepEqual([...sizes].sort((a, b) => a - b), sizes);
  assert.ok(sizes[0] >= 0.4 && sizes.at(-1) <= 1);
});

test('notices a habit that is slipping, which the learned pace alone would hide', () => {
  const after = (...waits) => waits.reduce((log, wait) => [...log, addDays(log.at(-1), wait)], ['2026-06-01']);
  const slipping = (log, more = {}) => slippingOf({ log, every: 3, fixed: false, ...more });
  assert.deepEqual(slipping(after(3, 3, 4, 3, 6, 7, 6)), { was: 3, now: 6 });
  assert.equal(slipping(after(3, 3, 4, 3, 3, 30, 4)), null, 'one month away is not a slip');
  assert.equal(slipping(after(6, 6, 6, 6, 3, 3, 3)), null, 'getting more frequent is not a slip');
  assert.equal(slipping(after(1, 1, 1, 1, 2, 2, 2)), null, 'a day more is too little to mention');
  assert.equal(slipping(after(3, 3, 6, 7, 6)), null, 'too few times to know');
  assert.equal(slipping(after(3, 3, 4, 3, 6, 7, 6), { fixed: true }), null);
});
