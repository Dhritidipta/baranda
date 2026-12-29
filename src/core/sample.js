// A lived-in balcony to look around before starting your own.
import { addDays } from './days.js';
import { emptyGarden, noteDay, plant, water } from './garden.js';

const THINGS = [
  // name, species, pot, planned days, days ago it was done
  ['Call Ma', 'jaba', 'clay', 3, [1, 4, 6, 9, 13, 15, 18, 21, 25, 28, 31, 33, 37, 40]],
  ['Haircut', 'fern', 'green', 30, [38, 72, 104, 139]],
  ['Long walk', 'genda', 'blue', 3, [1, 7, 12, 17, 19, 21, 22, 26, 29, 31, 34, 36]],
  ['Change bedsheets', 'rajanigandha', 'white', 10, [21, 32, 41, 53, 62]],
  ['Water filter', 'moneyplant', 'black', 180, [96, 281, 460]],
  ['New gas cylinder', 'cactus', 'clay', 45, [38, 84, 131, 175, 222]],
  ['Finish a book', 'tulsi', 'blue', 30, [12, 45, 71, 108]],
  ['Go somewhere new', 'bougainvillea', 'green', 60, [24, 80, 151, 199]],
  ['Bike service', 'snake', 'black', 120, [51, 176, 290]],
];

const NOTES = [
  // place in THINGS, days ago, note
  [1, 72, '₹250, ask for Raju'],
  [5, 38, '₹905'],
  [8, 51, '₹2,140, new brake pads'],
];

export function sampleGarden(today) {
  const garden = THINGS.reduce((garden, [name, species, pot, every, days], i) => {
    const id = `sample-${i}`;
    const planted = plant(garden, { id, name, species, pot, every }, today);
    return days.reduce((g, n) => water(g, id, addDays(today, -n)), planted);
  }, emptyGarden());
  return NOTES.reduce((g, [i, n, text]) => noteDay(g, `sample-${i}`, addDays(today, -n), text), garden);
}
