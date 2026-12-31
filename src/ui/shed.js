import { addDays, ago, longDay } from '../core/days.js';
import { dueBefore } from '../core/garden.js';
import { dueText } from '../core/words.js';
import { h, icon } from './dom.js';
import { isApp } from './native.js';

const clock = (hour) => `${hour % 12 || 12} ${hour < 12 ? 'am' : 'pm'}`;

export function shedScreen({ garden, today, back, isSample, actions }) {
  const packed = garden.things.filter((t) => t.packed);
  const { on, hour } = garden.reminder;
  const toggle = h('input', { type: 'checkbox', role: 'switch', id: 'reminder', onchange: (e) => actions.remind(e.target.checked) });
  toggle.checked = on;
  const hours = h('select', { id: 'hour', onchange: (e) => actions.remindAt(Number(e.target.value)) },
    Array.from({ length: 24 }, (_, i) => h('option', { value: String(i), selected: i === hour }, clock(i))));

  return h('div', { class: 'shed page' },
    h('h1', {}, 'Shed'),
    h('section', {},
      h('h2', {}, 'Reminder'),
      isApp
        ? [
          h('label', { class: 'switch-row', for: 'reminder' }, h('span', {}, h('strong', {}, 'One nudge a day'), h('small', {}, 'Only on days when something is thirsty.')), toggle),
          on && h('div', { class: 'switch-row' }, h('label', { for: 'hour' }, 'Around'), hours),
          h('p', { class: 'hint' }, 'There is also a widget. Touch and hold your home screen, choose Widgets, then Baranda.'),
        ]
        : [
          h('p', {}, 'Reminders and the home screen widget come with the Android app. This page works without them.'),
          h('p', { class: 'hint' }, 'You can also add this page to your home screen from the browser’s menu, or Share on an iPhone. It opens without internet.'),
        ]),
    garden.things.length > 0 && goingAway({ garden, today, back, actions }),
    !isSample && h('section', {},
      h('h2', {}, 'Backup'),
      h('p', {}, 'Your plants live only on this phone. Save a copy now and then, or to move to a new one.'),
      h('p', { class: 'hint' }, garden.copiedOn ? `You last saved one ${ago(garden.copiedOn, today)}.` : 'You have not saved one yet.'),
      h('div', { class: 'thing-foot' },
        h('button', { class: 'button quiet', onclick: actions.backup }, 'Save a copy'),
        h('button', { class: 'button quiet', onclick: actions.restore }, 'Open a copy'))),
    packed.length > 0 && h('section', {},
      h('h2', {}, 'Packed away'),
      h('ul', { class: 'packed' }, packed.map((t) => h('li', {}, h('span', {}, t.name),
        h('button', { class: 'chip', onclick: () => actions.unpack(t.id) }, 'Bring back'))))),
    h('section', {},
      h('h2', {}, 'How it works'),
      h('p', {}, 'Each plant goes by its own pace. At first that is the number you gave. After a few times it becomes the usual gap between them, so a plant droops when it has been long for you, not for anyone else.'),
      h('p', {}, 'Plants here never die. However long it has been, once is enough to bring one back.')));
}

const LONGEST_TRIP = 365;

/** Shows what gets thirsty before the day you are back, to do now or to let wait. */
function goingAway({ garden, today, back, actions }) {
  const list = h('div', { class: 'away', 'aria-live': 'polite' });
  const day = h('input', { type: 'date', id: 'back', min: addDays(today, 1), max: addDays(today, LONGEST_TRIP), value: back ?? '' });
  const draw = () => list.replaceChildren(...whileAway({ garden, today, back: day.value, actions }));
  // Only the list is redrawn, because a new date field would lose its place while someone types in it.
  day.addEventListener('change', () => {
    actions.planToBeBack(day.validity.valid ? day.value : null);
    draw();
  });
  if (back) draw();
  return h('section', {},
    h('h2', {}, 'Going away?'),
    h('p', {}, 'See what will get thirsty while you are gone. Do it before you leave, or let it wait.'),
    h('label', { for: 'back' }, 'Back on'), day,
    list);
}

function whileAway({ garden, today, back, actions }) {
  if (!back || back <= today || back > addDays(today, LONGEST_TRIP)) return [];
  const due = dueBefore(garden, back, today);
  if (!due.length) return [h('p', {}, 'Nothing gets thirsty before then. Have a good trip.')];
  return [
    h('ul', {}, due.map(({ thing, status }) => h('li', {},
        h('span', {}, h('strong', {}, thing.name), h('small', {}, dueText(status))),
        status.last !== today && h('button', { class: 'button small did-it', 'aria-label': `Did it: ${thing.name}`, onclick: () => actions.water(thing.id) }, icon('drop'), 'Did it')))),
    h('button', { class: 'button', onclick: () => actions.goAway(back) }, `Let everything wait until ${longDay(back, today)}`),
  ];
}
