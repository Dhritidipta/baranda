// Prices written into notes, such as "₹2,140, new brake pads" or "Rs 905".
const AMOUNT = /(?:₹|\brs\.?|\binr)\s*(\d[\d,]*(?:\.\d{1,2})?)/i;

/** The first price in a note, in rupees, or 0. A second one is more often a comparison than a sum. */
export function priceIn(note) {
  const [, digits] = AMOUNT.exec(note) ?? [];
  return digits ? Number(digits.replaceAll(',', '')) : 0;
}

/** What the notes for these days of one thing add up to. */
export const spentOn = (thing, days = thing.log) => days.reduce((sum, day) => sum + priceIn(thing.dayNotes[day] ?? ''), 0);

export const rupees = (amount) => `₹${Math.round(amount).toLocaleString('en-IN')}`;
