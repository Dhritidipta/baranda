import assert from 'node:assert/strict';
import { test } from 'node:test';
import { priceIn, rupees, spentOn } from '../src/core/money.js';

test('finds the price in a note, and nothing in other numbers', () => {
  const prices = { '₹2,140, new brake pads': 2140, 'Rs 905': 905, 'rs.1,02,500 for both': 102500, 'INR 12.50': 12.5, 'gave ₹250, asked ₹300': 250 };
  for (const [note, price] of Object.entries(prices)) assert.equal(priceIn(note), price, note);
  for (const note of ['', 'size 42', 'chairs 4', 'ask for Raju at 5', '₹ later']) assert.equal(priceIn(note), 0, note);
});

test('adds up one thing and writes it the Indian way', () => {
  const thing = { log: ['2026-01-01', '2026-06-01'], dayNotes: { '2026-01-01': '₹1,00,000', '2026-06-01': '₹2,345.60' } };
  assert.equal(rupees(spentOn(thing)), '₹1,02,346');
  assert.equal(spentOn(thing, ['2026-01-01']), 100000);
});
