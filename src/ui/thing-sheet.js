import { MAX_DAY_NOTE, MAX_NOTE } from '../core/garden.js';
import { gaps, slippingOf, statusOf } from '../core/rhythm.js';
import { addDays, longDay, span } from '../core/days.js';
import { dueText, historyText, rhythmText, slippingText } from '../core/words.js';
import { rupees, spentOn } from '../core/money.js';
import { h, icon } from './dom.js';
import { plantView } from './plant-view.js';

const RESTS = [[3, '3 days'], [7, 'A week'], [30, 'A month']];
const HISTORY_SHOWN = 6;

export function thingSheet({ thing, today, actions }) {
  const status = statusOf(thing, today);
  const doneToday = status.last === today;
  const slipping = slippingOf(thing);
  return h('div', { class: 'thing' },
    h('div', { class: 'thing-stage' }, h('span', { class: 'plant-holder', 'data-id': thing.id }, plantView(thing, status))),
    h('h2', { tabindex: -1 }, thing.name),
    h('p', { class: `mood ${status.mood}` }, `${dueText(status)[0].toUpperCase()}${dueText(status).slice(1)}`),
    h('p', { class: 'facts' }, `${historyText(status, today)} ${rhythmText(thing, status)}`),
    slipping && h('p', { class: 'slipping' }, slippingText(slipping),
      h('button', { class: 'chip', onclick: () => actions.holdTo(thing.id, slipping.was) }, `Hold me to ${span(slipping.was)}`)),
    doneToday
      ? h('button', { class: 'button big quiet', onclick: () => actions.unwater(thing.id, today) }, 'Not today after all')
      : h('button', { class: 'button big did-it', onclick: () => actions.water(thing.id) }, icon('drop'), 'Did it today'),
    doneToday && dayNote(thing, today, today, actions),
    otherDay(thing, today, actions),
    resting(thing, status, today, actions),
    pace(thing, status),
    history(thing, today, actions),
    moving(thing, actions),
    h('label', { for: 'note' }, 'Note'),
    h('textarea', { id: 'note', rows: 2, maxlength: MAX_NOTE, placeholder: 'A phone number, a size, a price…', value: thing.note, onchange: (e) => actions.note(thing.id, e.target.value) }),
    h('div', { class: 'thing-foot' },
      h('button', { class: 'button quiet', onclick: () => actions.edit(thing.id) }, 'Change'),
      h('button', { class: 'button quiet', onclick: () => actions.give(thing.id) }, 'Give a cutting'),
      h('button', { class: 'button quiet', onclick: () => actions.pack(thing.id) }, 'Pack away'),
      h('button', { class: 'button quiet danger', onclick: () => actions.remove(thing.id) }, 'Remove')));
}

/** What to remember about one time. Today's appears twice, so what is typed in one goes to the other. */
function dayNote(thing, day, today, actions) {
  return h('input', {
    class: 'day-note', 'data-day': day, maxlength: MAX_DAY_NOTE, autocomplete: 'off', value: thing.dayNotes[day] ?? '',
    placeholder: day === today ? 'A note about today: price, place, who…' : 'Add a note', 'aria-label': `Note for ${longDay(day, today)}`,
    onchange: ({ target }) => {
      actions.noteDay(thing.id, day, target.value);
      for (const twin of target.closest('.thing').querySelectorAll(`[data-day="${day}"]`)) twin.value = target.value;
    },
  });
}

function moving(thing, actions) {
  return h('details', { 'data-stays-open': 'moving' }, h('summary', {}, 'Move its pot'),
    h('div', { class: 'chips' },
      h('button', { class: 'chip', onclick: () => actions.move(thing.id, -1) }, 'One place earlier'),
      h('button', { class: 'chip', onclick: () => actions.move(thing.id, 1) }, 'One place later')));
}

function otherDay(thing, today, actions) {
  const day = h('input', { type: 'date', id: 'other-day', max: today, min: addDays(today, -3650), value: addDays(today, -1) });
  return h('details', {}, h('summary', {}, 'I did it another day'),
    h('div', { class: 'inline' }, h('label', { class: 'sr-only', for: 'other-day' }, 'Which day'), day,
      h('button', { class: 'button small', onclick: () => day.value && day.value <= today && actions.water(thing.id, day.value) }, 'Add this day')));
}

function resting(thing, status, today, actions) {
  if (status.resting) {
    return h('p', { class: 'inline' }, `Resting until ${longDay(thing.restUntil, today)}.`,
      h('button', { class: 'chip', onclick: () => actions.wake(thing.id) }, 'Wake it'));
  }
  return h('details', {}, h('summary', {}, 'Let it rest a while'),
    h('div', { class: 'chips' }, RESTS.map(([days, label]) => h('button', { class: 'chip', onclick: () => actions.rest(thing.id, days) }, label))));
}

/** Bars for the last few gaps against the current rhythm. */
function pace(thing, status) {
  const recent = gaps(thing.log).slice(-10);
  if (recent.length < 3) return null;
  const top = Math.max(...recent, status.rhythm) * 1.1;
  return h('figure', { class: 'pace' },
    h('figcaption', {}, 'Days between, oldest to newest'),
    h('div', { class: 'bars' },
      h('span', { class: 'rhythm-line', style: `bottom:${(status.rhythm / top) * 100}%` }),
      recent.map((gap) => h('span', { class: 'bar', style: `height:${(gap / top) * 100}%`, title: span(gap) }, h('span', {}, String(gap))))),
    h('p', { class: 'hint' }, `The line is ${thing.fixed ? 'the pace you set' : 'the pace the plant goes by'}: ${span(status.rhythm)}.`));
}

function history(thing, today, actions) {
  if (!thing.log.length) return null;
  const days = [...thing.log].reverse();
  const spent = spentOn(thing);
  const row = (day) => h('li', {}, h('div', {}, h('span', {}, longDay(day, today)), dayNote(thing, day, today, actions)),
    h('button', { class: 'icon-button', 'aria-label': `Remove ${longDay(day, today)}`, onclick: () => actions.unwater(thing.id, day) }, icon('close')));
  return h('details', { class: 'history', 'data-stays-open': 'history' },
    h('summary', {}, `All ${days.length === 1 ? 'one time' : `${days.length} times`}${spent ? `, ${rupees(spent)}` : ''}`),
    h('ul', {}, days.slice(0, HISTORY_SHOWN).map(row)),
    days.length > HISTORY_SHOWN && h('button', {
      class: 'chip',
      onclick: (e) => { e.target.previousElementSibling.append(...days.slice(HISTORY_SHOWN).map(row)); e.target.remove(); },
    }, 'Show the rest'));
}
