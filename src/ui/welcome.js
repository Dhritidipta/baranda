import { IDEAS } from '../core/ideas.js';
import { SPECIES } from '../core/species.js';
import { drawPlant, VIEW } from '../core/plants.js';
import { POTS } from '../core/garden.js';
import { h, svg } from './dom.js';

const STARTERS = ['Call Ma', 'Haircut', 'Change bedsheets', 'New gas cylinder', 'Long walk', 'Meet an old friend', 'Finish a book', 'Bike service', 'Biryani'];

const SINCE = [
  { label: 'Today', days: 0 },
  { label: 'This week', days: 4 },
  { label: 'Weeks ago', days: 18 },
  { label: 'No idea', days: null },
];

export function welcomeScreen({ actions }) {
  const ideas = IDEAS.flatMap((g) => g.things);
  const chosen = new Map();
  const start = h('button', { class: 'button big', disabled: true, onclick: () => actions.plantMany([...chosen.values()]) }, 'Pick a few to begin');

  const refresh = () => {
    start.disabled = !chosen.size;
    start.textContent = chosen.size ? `Plant ${chosen.size === 1 ? 'it' : `these ${chosen.size}`}` : 'Pick a few to begin';
  };

  const cards = STARTERS.map((name, i) => {
    const idea = { ...ideas.find((x) => x.name === name), pot: POTS[i % POTS.length], daysAgo: null };
    const since = h('div', { class: 'since', hidden: true },
      h('span', {}, 'Last time?'),
      SINCE.map(({ label, days }) => h('button', {
        class: 'chip', 'aria-pressed': String(days === null),
        onclick: (event) => {
          idea.daysAgo = days;
          for (const chip of since.querySelectorAll('.chip')) chip.setAttribute('aria-pressed', String(chip === event.currentTarget));
        },
      }, label)));
    const toggle = h('button', {
      class: 'starter', 'aria-pressed': 'false',
      onclick: () => {
        const on = !chosen.has(name);
        if (on) chosen.set(name, idea); else chosen.delete(name);
        toggle.setAttribute('aria-pressed', String(on));
        since.hidden = !on;
        refresh();
      },
    },
    svg(`0 34 ${VIEW.width} ${VIEW.height - 34}`, drawPlant({ species: idea.species, pot: idea.pot, seed: name }, { growth: 0.7, droop: 0 }), 'plant'),
    h('span', {}, h('strong', {}, name), h('small', {}, SPECIES[idea.species].name)));
    return h('div', { class: 'starter-row' }, toggle, since);
  });

  return h('section', { class: 'welcome' },
    h('p', { class: 'lead' }, 'When did you last call Ma? Get a haircut? Change the gas cylinder? Give each one a plant. It stays fresh while you keep up and droops when it has been a while.'),
    h('button', { class: 'button quiet', onclick: actions.showSample }, 'Look around a sample balcony'),
    h('h2', {}, 'What should live here?'),
    h('div', { class: 'starters' }, cards),
    h('button', { class: 'button quiet', onclick: () => actions.add() }, 'Something of my own'),
    h('div', { class: 'welcome-foot' }, start));
}
