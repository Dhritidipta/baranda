import { drawPlant, VIEW } from '../core/plants.js';
import { growthOf } from '../core/rhythm.js';
import { svg } from './dom.js';

const REVIVE_MS = 1100;
const lookOf = (thing) => ({ species: thing.species, pot: thing.pot, seed: thing.id });

// Each change redraws the whole balcony, but usually only one plant looks different.
const drawings = new Map();

export function plantView(thing, status) {
  const condition = { growth: growthOf(thing), droop: status.droop };
  const key = [thing.species, thing.pot, condition.growth, condition.droop].join();
  if (drawings.get(thing.id)?.key !== key) {
    drawings.set(thing.id, { key, node: svg(`0 0 ${VIEW.width} ${VIEW.height}`, drawPlant(lookOf(thing), condition), 'plant') });
  }
  return drawings.get(thing.id).node.cloneNode(true);
}

/** Lets a plant that is already on screen stand up from one droop to another. */
export function revive(node, thing, from, to) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const growth = growthOf(thing);
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / REVIVE_MS);
    // Overshoots a little, the way a stem springs back.
    const ease = 1 - Math.cos(t * Math.PI * 2.5) * (1 - t) ** 2;
    const droop = Math.max(0, from + (to - from) * ease);
    node.innerHTML = drawPlant(lookOf(thing), { growth, droop });
    if (t < 1 && node.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function splash(node) {
  const drops = svg('0 0 120 156', [28, 44, 60, 76, 92].map((x, i) => `<path class="splash-drop" style="animation-delay:${i % 2 ? 90 : 0}ms" d="M${x} ${14 + (i % 3) * 8}c4 6 5 8 5 10a5 5 0 0 1-10 0c0-2 1-4 5-10z"/>`).join(''), 'splash');
  node.parentElement.append(drops);
  setTimeout(() => drops.remove(), 1000);
}
