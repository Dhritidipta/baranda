import { daysInMonth, longDay, monthName, monthOf, shiftMonth, weekday } from '../core/days.js';
import { harvest } from '../core/garden.js';
import { drawFlower } from '../core/plants.js';
import { h, icon, svg } from './dom.js';

const flower = (species, className = 'flower') => svg('-14 -14 28 28', drawFlower(species), className);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export function garlandScreen({ garden, today, month, selected, actions }) {
  const days = harvest(garden);
  const inMonth = [...days].filter(([day]) => monthOf(day) === month).sort(([a], [b]) => (a < b ? -1 : 1));
  const count = inMonth.reduce((n, [, things]) => n + things.length, 0);
  const first = [...days.keys()].sort()[0];

  return h('div', { class: 'garland page' },
    h('h1', {}, 'Garland'),
    h('p', { class: 'lead' }, 'A flower for everything you did.'),
    h('div', { class: 'month-bar' },
      h('button', { class: 'icon-button', 'aria-label': 'Month before', disabled: !first || month <= monthOf(first), onclick: () => actions.month(shiftMonth(month, -1)) }, icon('left')),
      h('h2', { 'aria-live': 'polite' }, monthName(month)),
      h('button', { class: 'icon-button', 'aria-label': 'Month after', disabled: month >= monthOf(today), onclick: () => actions.month(shiftMonth(month, 1)) }, icon('right'))),
    string(inMonth.flatMap(([, things]) => things)),
    h('p', { class: 'month-total' }, count
      ? `${plural(count, 'flower', 'flowers')} over ${plural(inMonth.length, 'day', 'days')}.`
      : 'Nothing strung this month yet.'),
    calendar(month, days, today, selected, actions),
    selected && monthOf(selected) === month && h('div', { class: 'day-detail', 'aria-live': 'polite' },
      h('h3', {}, longDay(selected, today)),
      days.has(selected)
        ? h('ul', {}, days.get(selected).map((t) => h('li', {}, flower(t.species), t.name)))
        : h('p', {}, 'A quiet day.')),
    tally(inMonth));
}

const MOST_PER_LOOP = 12;
const SWAG = { width: 340, depth: 34, height: 62 };

/** The month's flowers threaded along hanging loops. */
function string(things) {
  if (!things.length) return null;
  const loops = [];
  const perLoop = Math.ceil(things.length / Math.ceil(things.length / MOST_PER_LOOP));
  for (let i = 0; i < things.length; i += perLoop) loops.push(things.slice(i, i + perLoop));
  const drawn = loops.map((loop, row) => {
    const y = 12 + row * 30;
    const at = (t) => [20 + t * (SWAG.width - 40), y + Math.sin(t * Math.PI) * SWAG.depth];
    const thread = Array.from({ length: 21 }, (_, i) => at(i / 20).map((n) => n.toFixed(1)).join(' ')).join('L');
    const flowers = loop.map((thing, i) => {
      const [x, fy] = at(loop.length === 1 ? 0.5 : i / (loop.length - 1));
      return `<g transform="translate(${x.toFixed(1)} ${fy.toFixed(1)})scale(1.05)">${drawFlower(thing.species)}</g>`;
    }).join('');
    return `<path d="M${thread}" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".6"/>${flowers}`;
  }).join('');
  return svg(`0 0 ${SWAG.width} ${SWAG.height + (loops.length - 1) * 30}`, drawn, 'garland-string');
}

function calendar(month, days, today, selected, actions) {
  const cells = Array.from({ length: weekday(`${month}-01`) }, () => h('span', {}));
  for (let d = 1; d <= daysInMonth(month); d += 1) {
    const day = `${month}-${String(d).padStart(2, '0')}`;
    const things = days.get(day) ?? [];
    cells.push(h('button', {
      class: `day${day === today ? ' is-today' : ''}`, disabled: day > today, 'aria-pressed': String(day === selected),
      'aria-label': `${longDay(day, today)}, ${plural(things.length, 'flower', 'flowers')}`,
      onclick: () => actions.selectDay(day === selected ? null : day),
    }, h('span', { class: 'day-number' }, String(d)), h('span', { class: 'day-flowers' }, things.slice(0, 4).map((t) => flower(t.species)))));
  }
  return h('div', { class: 'calendar' }, ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d) => h('span', { class: 'weekday', 'aria-hidden': 'true' }, d)), cells);
}

function tally(inMonth) {
  const counts = new Map();
  for (const [, things] of inMonth) for (const t of things) counts.set(t, (counts.get(t) ?? 0) + 1);
  if (!counts.size) return null;
  return h('ul', { class: 'tally' }, [...counts].sort((a, b) => b[1] - a[1]).map(([thing, n]) => h('li', {},
    flower(thing.species), h('span', {}, thing.name), h('strong', { 'aria-label': plural(n, 'time', 'times') }, `${n}×`))));
}
