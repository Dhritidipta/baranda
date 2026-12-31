import { needsWater, slippingOf } from '../core/rhythm.js';
import { dueText, greeting, lastText, slippingText, summary } from '../core/words.js';
import { hasLights, isMonsoon } from '../core/season.js';
import { cat, drawScene, lights, phaseAt, railing } from './scene.js';
import { canSave } from './native.js';
import { h, icon, svg } from './dom.js';
import { plantView } from './plant-view.js';

const PER_STEP = 3;
const TODAY_LIMIT = 4;

export function balconyScreen({ entries, today, now, isSample, wantsCopy, actions }) {
  const hour = now.getHours();
  const allHappy = entries.length > 0 && !entries.some((e) => needsWater(e.status));
  const lit = hasLights(today) && ['dusk', 'night'].includes(phaseAt(hour));
  return h('div', { class: 'balcony' },
    h('header', { class: 'view' },
      drawScene({ hour, monsoon: isMonsoon(today) }),
      h('div', { class: 'view-words' },
        h('p', {}, greeting(hour)),
        h('h1', {}, summary(entries))),
      railing(),
      lit && lights(),
      allHappy && cat()),
    !canSave && !isSample && h('p', { class: 'next-up' }, 'This viewer can’t keep your plants. Open the page in Chrome, or use the app.'),
    isSample && h('div', { class: 'sample-bar' },
      h('span', {}, 'This is a sample balcony. Touch anything.'),
      h('button', { class: 'button small', onclick: actions.leaveSample }, 'Start mine')),
    entries.length ? todayPanel(entries, today, wantsCopy, actions) : null,
    entries.length ? steps(entries, today, actions) : null);
}

function todayPanel(entries, today, wantsCopy, actions) {
  const thirsty = entries.filter((e) => needsWater(e.status));
  if (!thirsty.length) {
    const next = entries.find((e) => !e.status.resting);
    const slipping = entries.find((e) => slippingOf(e.thing));
    return h('div', { class: 'next-up' },
      next && h('p', {}, `Next is ${next.thing.name}, ${dueText(next.status)}.`),
      slipping && h('button', { class: 'slipping-up', onclick: () => actions.open(slipping.thing.id) },
        h('strong', {}, slipping.thing.name), ` is slipping. ${slippingText(slippingOf(slipping.thing))}`),
      wantsCopy && h('p', { class: 'copy-up' }, 'Your plants live only here. If this were lost, so would they be.',
        h('button', { class: 'chip', onclick: actions.backup }, 'Save a copy')));
  }
  return h('section', { class: 'today', 'aria-label': 'Needs doing' },
    h('ul', {}, thirsty.slice(0, TODAY_LIMIT).map(({ thing, status }) => h('li', {},
      h('button', { class: 'today-name', onclick: () => actions.open(thing.id) },
        h('strong', {}, thing.name),
        h('span', {}, `${dueText(status)}, last ${lastText(status, today)}`)),
      h('button', { class: 'button small did-it', 'aria-label': `Did it: ${thing.name}`, onclick: () => actions.water(thing.id) }, icon('drop'), 'Did it')))),
    thirsty.length > TODAY_LIMIT && h('p', { class: 'more' }, `and ${thirsty.length - TODAY_LIMIT} more below`));
}

function steps(entries, today, actions) {
  // Pots keep the place they were put in, so you learn where each one lives.
  const placed = [...entries].sort((a, b) => a.place - b.place);
  const pots = placed.map(({ thing, status }) => h('button', {
    class: `spot ${status.mood}`, 'data-id': thing.id, onclick: () => actions.open(thing.id),
  },
  h('span', { class: 'plant-holder' }, plantView(thing, status)),
  h('span', { class: 'label' },
    h('strong', {}, thing.name),
    h('span', { class: 'when' }, needsWater(status) && icon('drop'), needsWater(status) || status.resting ? dueText(status) : lastText(status, today)))));
  pots.push(h('button', { class: 'spot empty', onclick: actions.add },
    h('span', { class: 'plant-holder' }, emptyPot()),
    h('span', { class: 'label' }, h('strong', {}, 'Add a plant'))));

  const rows = [];
  for (let i = 0; i < pots.length; i += PER_STEP) rows.push(h('div', { class: 'step' }, pots.slice(i, i + PER_STEP)));
  return h('section', { class: 'steps', 'aria-label': 'Your plants' }, rows);
}

function emptyPot() {
  return svg('0 0 120 156', '<path d="M34 122h52l-7 27q-.6 3-4 3H45q-3.4 0-4-3zM30 112h60v10H30z" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="4 4" stroke-linejoin="round"/><path d="M60 100V80M50 90h20" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>', 'plant');
}
