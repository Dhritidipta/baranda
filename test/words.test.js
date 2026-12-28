import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, ago, daysBetween, daysInMonth, isDay, longDay, shiftMonth, span, toDay, weekday } from '../src/core/days.js';
import { dueText, greeting, summary } from '../src/core/words.js';

test('knows real days from impossible ones', () => {
  assert.ok(isDay('2028-02-29'));
  for (const bad of ['2027-02-29', '2027-13-01', '2027-1-1', '', null, 5]) assert.equal(isDay(bad), false);
});

test('counts across years and leap days', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(daysBetween('2028-02-28', '2028-03-01'), 2);
  assert.equal(daysInMonth('2028-02'), 29);
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.equal(weekday('2026-12-29'), 1);
});

test('uses the phone’s own date, not UTC', () => {
  assert.equal(toDay(new Date(2026, 11, 29, 0, 5)), '2026-12-29');
  assert.equal(toDay(new Date(2026, 11, 29, 23, 55)), '2026-12-29');
});

test('says lengths the way people do', () => {
  assert.deepEqual([1, 2, 20, 21, 45, 60, 365, 800].map(span), ['1 day', '2 days', '20 days', '3 weeks', '6 weeks', '2 months', '12 months', '2 years']);
  assert.equal(ago('2026-12-28', '2026-12-29'), 'yesterday');
  assert.equal(longDay('2025-12-29', '2026-12-29'), 'Mon, 29 December 2025');
});

test('says when things are due', () => {
  assert.deepEqual([-3, -1, 0, 1, 5].map((daysLeft) => dueText({ daysLeft })), ['3 days late', '1 day late', 'due today', 'due tomorrow', 'due in 5 days']);
  assert.equal(dueText({ daysLeft: 3, resting: true }), 'resting, 3 days left');
});

test('sums up the balcony', () => {
  const entries = (...moods) => moods.map((mood) => ({ status: { mood } }));
  assert.equal(summary([]), 'An empty balcony, for now.');
  assert.equal(summary(entries('happy', 'soon')), 'Everyone is happy.');
  assert.equal(summary(entries('thirsty', 'happy')), 'One plant is thirsty.');
  assert.equal(summary(entries('thirsty', 'parched', 'happy')), 'Two plants are thirsty.');
  assert.equal(summary(entries('thirsty', 'parched', 'thirsty')), 'Everyone is thirsty.');
});

test('greets at every hour', () => {
  for (let hour = 0; hour < 24; hour += 1) assert.ok(greeting(hour));
});
