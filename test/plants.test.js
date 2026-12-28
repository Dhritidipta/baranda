import assert from 'node:assert/strict';
import { test } from 'node:test';
import { POTS } from '../src/core/garden.js';
import { drawFlower, drawPlant } from '../src/core/plants.js';
import { SPECIES_IDS } from '../src/core/species.js';

test('every plant draws in every condition without a broken number', () => {
  for (const species of SPECIES_IDS) {
    for (const pot of POTS) {
      for (const growth of [0.4, 0.7, 1]) {
        for (const droop of [0, 0.5, 1]) {
          const svg = drawPlant({ species, pot, seed: 'seed' }, { growth, droop });
          assert.doesNotMatch(svg, /NaN|undefined|Infinity/, `${species} ${growth} ${droop}`);
        }
      }
    }
    assert.doesNotMatch(drawFlower(species), /NaN|undefined/);
  }
});

test('a plant looks the same each time, and different from its neighbour', () => {
  const draw = (seed) => drawPlant({ species: 'jaba', pot: 'clay', seed }, { growth: 0.8, droop: 0.2 });
  assert.equal(draw('one'), draw('one'));
  assert.notEqual(draw('one'), draw('two'));
});

test('thirst makes a plant shorter', () => {
  const top = (droop) => {
    const svg = drawPlant({ species: 'rajanigandha', pot: 'clay', seed: 's' }, { growth: 1, droop });
    return Math.min(...[...svg.matchAll(/translate\([\d.-]+ ([\d.-]+)\)/g)].map((m) => Number(m[1])));
  };
  assert.ok(top(1) > top(0.4) && top(0.4) > top(0));
});
