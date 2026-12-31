import { IDEAS } from '../core/ideas.js';
import { MAX_EVERY, MAX_NAME, POTS } from '../core/garden.js';
import { SPECIES, SPECIES_IDS } from '../core/species.js';
import { drawPlant, VIEW } from '../core/plants.js';
import { addDays } from '../core/days.js';
import { h, svg } from './dom.js';

const PACES = [[1, 'Day'], [7, 'Week'], [14, '2 weeks'], [30, 'Month'], [90, '3 months'], [180, '6 months'], [365, 'Year']];

/** The form for a new plant, which can start from a cutting, or for changing one. Calls `onSave` with the answers. */
export function thingForm({ thing = null, cutting = null, seed, today, onSave }) {
  const start = thing ?? cutting;
  const picked = {
    species: start?.species ?? SPECIES_IDS[seed.charCodeAt(0) % SPECIES_IDS.length],
    pot: start?.pot ?? POTS[seed.charCodeAt(1) % POTS.length],
  };
  const preview = h('div', { class: 'form-preview' });
  const name = h('input', { id: 'thing-name', maxlength: MAX_NAME, required: true, autocomplete: 'off', placeholder: 'Call Ma', value: start?.name ?? '' });
  const every = h('input', { id: 'thing-every', type: 'number', inputmode: 'numeric', min: 1, max: MAX_EVERY, required: true, value: String(start?.every ?? 7) });
  const fixed = h('input', { type: 'checkbox', role: 'switch', id: 'thing-fixed' });
  fixed.checked = thing?.fixed ?? false;
  const last = h('input', { type: 'date', id: 'thing-last', max: today, min: addDays(today, -3650) });

  const draw = () => preview.replaceChildren(svg(`0 0 ${VIEW.width} ${VIEW.height}`, drawPlant({ ...picked, seed }, { growth: 0.85, droop: 0 }), 'plant'));

  const picker = (label, key, options, render) => {
    const buttons = options.map((option) => h('button', {
      type: 'button', class: `pick pick-${key}`, 'aria-pressed': String(picked[key] === option), 'data-value': option,
      onclick: () => { picked[key] = option; press(); draw(); },
    }, render(option)));
    const press = () => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === picked[key])));
    return { press, node: h('fieldset', { class: 'picker' }, h('legend', {}, label), h('div', { class: 'picker-row' }, buttons)) };
  };

  const species = picker('Plant', 'species', SPECIES_IDS, (id) => [
    svg(`0 0 ${VIEW.width} ${VIEW.height}`, drawPlant({ species: id, pot: 'clay', seed: id }, { growth: 0.75, droop: 0 }), 'plant'),
    h('span', {}, SPECIES[id].name),
  ]);
  const pots = picker('Pot', 'pot', POTS, (id) => h('span', { class: `swatch pot-${id}` }, h('span', { class: 'sr-only' }, id)));

  const ideas = !start && h('details', { class: 'ideas' },
    h('summary', {}, 'Need an idea?'),
    IDEAS.map(({ group, things }) => h('div', {},
      h('h3', {}, group),
      h('div', { class: 'chips' }, things.map((idea) => h('button', {
        type: 'button', class: 'chip',
        onclick: () => {
          name.value = idea.name;
          every.value = idea.every;
          picked.species = idea.species;
          species.press();
          draw();
          name.scrollIntoView({ block: 'center', behavior: 'smooth' });
        },
      }, idea.name))))));

  draw();
  return h('form', {
    class: 'thing-form',
    onsubmit: (event) => {
      event.preventDefault();
      if (!name.value.trim()) {
        name.value = '';
        name.reportValidity();
        return;
      }
      onSave({ name: name.value.trim(), every: Number(every.value), fixed: fixed.checked, ...picked, ...(thing ? {} : { last: last.value || null }) });
    },
  },
  preview,
  h('label', { for: 'thing-name' }, 'What is it?'), name,
  ideas,
  h('label', { for: 'thing-every' }, 'About how often?'),
  h('div', { class: 'every' }, h('span', {}, 'Every'), every, h('span', {}, 'days')),
  h('div', { class: 'chips' }, PACES.map(([days, label]) => h('button', { type: 'button', class: 'chip', onclick: () => { every.value = days; } }, label))),
  h('label', { class: 'switch-row', for: 'thing-fixed' },
    h('span', {}, h('strong', {}, 'Hold me to this number'), h('small', {}, 'Off, the plant learns how often you really do it.')), fixed),
  !thing && [h('label', { for: 'thing-last' }, 'When did you last do it?'), last, h('p', { class: 'hint' }, 'Leave it empty if you don’t remember.')],
  species.node,
  pots.node,
  h('button', { class: 'button big' }, thing ? 'Save changes' : 'Plant it'));
}
