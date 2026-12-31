import { daysInMonth, longDay, monthName, monthOf, shiftMonth, span, weekday } from '../core/days.js';
import { harvest } from '../core/garden.js';
import { drawFlower } from '../core/plants.js';
import { rupees } from '../core/money.js';
import { yearOf, yearRows } from '../core/year.js';
import { h, icon, svg } from './dom.js';

const flower = (species, className = 'flower') => svg('-14 -14 28 28', drawFlower(species), className);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export function garlandScreen({ wholeYear, ...props }) {
  const choice = (label, isYear) => h('button', {
    class: 'chip', 'aria-pressed': String(wholeYear === isYear), onclick: () => props.actions.showYear(isYear),
  }, label);
  return h('div', { class: 'garland page' },
    h('h1', {}, 'Garland'),
    h('p', { class: 'lead' }, 'A flower for everything you did.'),
    h('div', { class: 'chips' }, choice('Month', false), choice('Year', true)),
    wholeYear ? yearView(props) : monthView(props));
}

/** The heading with an arrow on each side. `earlier` and `later` are null where there is nothing more. */
function stepper(label, unit, earlier, later) {
  const arrow = (which, name, go) => h('button', { class: 'icon-button', 'aria-label': `${unit} ${which}`, disabled: !go, onclick: go }, icon(name));
  return h('div', { class: 'month-bar' },
    arrow('before', 'left', earlier), h('h2', { 'aria-live': 'polite' }, label), arrow('after', 'right', later));
}

const firstDay = (garden) => [...harvest(garden).keys()].sort()[0];

function yearView({ garden, today, month, actions }) {
  const year = yearOf(month);
  const rows = yearRows(garden, year);
  const first = firstDay(garden);
  const sum = (key) => rows.reduce((n, row) => n + row[key], 0);
  const [total, spent] = [sum('count'), sum('spent')];
  const go = (months) => () => {
    const to = shiftMonth(month, months);
    actions.month(to < monthOf(today) ? to : monthOf(today));
  };
  return [
    stepper(year, 'Year', first && yearOf(first) < year ? go(-12) : null, year < yearOf(today) ? go(12) : null),
    h('p', { class: 'month-total' }, total ? `${plural(total, 'flower', 'flowers')} from ${plural(rows.length, 'plant', 'plants')}.` : 'Nothing strung this year yet.'),
    spent > 0 && h('p', { class: 'hint' }, `${rupees(spent)} went into them, going by the prices in your notes.`),
    total > 0 && h('div', { class: 'year' },
      h('div', { class: 'year-months', 'aria-hidden': 'true' }, [...'JFMAMJJASOND'].map((letter) => h('span', {}, letter))),
      h('ul', {}, rows.map(yearRow))),
  ];
}

/** Twelve flowers, each as big as its month was busy for this plant. */
function yearRow({ thing, count, months, longestWait, spent }) {
  const busiest = Math.max(...months);
  const cell = (n) => {
    const holder = h('span', {}, n > 0 && flower(thing.species));
    if (n) holder.firstChild.style.transform = `scale(${(0.45 + 0.55 * (n / busiest)).toFixed(2)})`;
    return holder;
  };
  return h('li', {},
    h('p', {}, h('strong', {}, thing.name), h('span', {}, [
      plural(count, 'time', 'times'), longestWait && `longest wait ${span(longestWait)}`, spent && rupees(spent),
    ].filter(Boolean).join(', '))),
    h('div', { class: 'year-months', 'aria-hidden': 'true' }, months.map(cell)));
}

function monthView({ garden, today, month, selected, actions }) {
  const days = harvest(garden);
  const inMonth = [...days].filter(([day]) => monthOf(day) === month).sort(([a], [b]) => (a < b ? -1 : 1));
  const count = inMonth.reduce((n, [, things]) => n + things.length, 0);
  const first = firstDay(garden);

  return [
    stepper(monthName(month), 'Month',
      first && month > monthOf(first) ? () => actions.month(shiftMonth(month, -1)) : null,
      month < monthOf(today) ? () => actions.month(shiftMonth(month, 1)) : null),
    string(inMonth.flatMap(([, things]) => things)),
    h('p', { class: 'month-total' }, count
      ? `${plural(count, 'flower', 'flowers')} over ${plural(inMonth.length, 'day', 'days')}.`
      : 'Nothing strung this month yet.'),
    calendar(month, days, today, selected, actions),
    selected && monthOf(selected) === month && h('div', { class: 'day-detail', 'aria-live': 'polite' },
      h('h3', {}, longDay(selected, today)),
      days.has(selected)
        ? h('ul', {}, days.get(selected).map((t) => h('li', {}, flower(t.species), h('span', {}, t.name, t.dayNotes[selected] && h('small', {}, t.dayNotes[selected])))))
        : h('p', {}, 'A quiet day.')),
    tally(inMonth),
  ];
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
