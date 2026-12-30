import { cuttingLink, cuttingQuery, queryFrom, readCutting } from '../core/cutting.js';
import { addDays, monthOf } from '../core/days.js';
import {
  edit, find, move, needsCopy, noteDay, onBalcony, parseGarden, plant, remove, rest, restUntilBack, unwater, water,
} from '../core/garden.js';
import { byThirst, statusOf } from '../core/rhythm.js';
import * as native from './native.js';
import { balconyScreen } from './balcony.js';
import { h, icon } from './dom.js';
import { garlandScreen } from './garland.js';
import { revive, splash } from './plant-view.js';
import { workOffline } from './offline.js';
import { PHASES, phaseAt } from './scene.js';
import { shedScreen } from './shed.js';
import { createStore } from './store.js';
import { thingForm } from './thing-form.js';
import { thingSheet } from './thing-sheet.js';
import { welcomeScreen } from './welcome.js';

const screen = document.querySelector('main');
const nav = document.querySelector('nav');
const sheet = document.querySelector('dialog');
const toastArea = document.querySelector('#toast');

const TOAST_MS = 6000;
const TABS = [['balcony', 'Balcony'], ['add', 'Add'], ['garland', 'Garland'], ['shed', 'Shed']];

const view = { tab: 'balcony', month: null, day: null, wholeYear: false, back: null, openThing: null };
// Undo puts back everything as it was, so it is only offered until the next change.
const store = createStore(() => {
  clearToast();
  render();
});
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const actions = {
  open: openThing,
  add: openForm,

  water(id, day = store.today()) {
    const thing = find(store.garden, id);
    const before = statusOf(thing, store.today());
    const undo = store.update((g) => water(g, id, day));
    native.buzz();
    const after = find(store.garden, id);
    for (const holder of document.querySelectorAll(`.plant-holder[data-id="${CSS.escape(id)}"], .spot[data-id="${CSS.escape(id)}"] .plant-holder`)) {
      revive(holder.firstElementChild, after, before.droop, statusOf(after, store.today()).droop);
      splash(holder.firstElementChild);
    }
    toast(`${thing.name}: done.`, undo);
  },
  unwater: (id, day) => toast('Day removed.', store.update((g) => unwater(g, id, day))),
  rest: (id, days) => toast('Resting. No reminders until then.', store.update((g) => rest(g, id, days, store.today()))),
  wake: (id) => store.update((g) => edit(g, id, { restUntil: null })),
  goAway: (back) => toast('Everything waits until you are back.', store.update((g) => restUntilBack(g, back, store.today()))),
  planToBeBack(day) { view.back = day; },
  holdTo: (id, days) => toast('It droops on time again from now on.', store.update((g) => edit(g, id, { every: days, fixed: true }))),
  note(id, note) {
    clearToast();
    // The field already shows it. Redrawing here would swallow the tap that left the field.
    store.update((g) => edit(g, id, { note }), { redraw: false });
  },
  noteDay(id, day, text) {
    clearToast();
    store.update((g) => noteDay(g, id, day, text), { redraw: false });
  },
  move: (id, step) => store.update((g) => move(g, id, step)),
  edit: (id) => openForm(id),
  async give(id) {
    const thing = find(store.garden, id);
    const message = await native.share(`A cutting of “${thing.name}” for your balcony: ${cuttingLink(thing)}`);
    if (message) toast(message);
  },
  pack(id) {
    closeSheet();
    toast('Packed away. It’s in the shed.', store.update((g) => edit(g, id, { packed: true })));
  },
  unpack: (id) => store.update((g) => edit(g, id, { packed: false })),
  remove(id) {
    const { name } = find(store.garden, id);
    closeSheet();
    toast(`${name} removed.`, store.update((g) => remove(g, id)));
  },

  plantMany(ideas) {
    const today = store.today();
    store.update((garden) => ideas.reduce((g, { daysAgo, ...idea }) => plant(g, {
      ...idea, id: newId(), last: daysAgo === null ? null : addDays(today, -daysAgo),
    }, today), garden));
    scrollTo(0, 0);
  },
  showSample() { store.showSample(); scrollTo(0, 0); },
  leaveSample() { store.leaveSample(); go('balcony'); },

  month(month) { view.month = month; view.day = null; render(); },
  showYear(wholeYear) { view.wholeYear = wholeYear; view.day = null; render(); },
  selectDay(day) { view.day = day; render(); },

  async remind(on) {
    const allowed = on && await native.askToNotify();
    store.update((g) => ({ ...g, reminder: { ...g.reminder, on: allowed } }));
    if (on && !allowed) toast('Notifications are off for Baranda. Turn them on in Android settings.');
    render();
  },
  remindAt: (hour) => store.update((g) => ({ ...g, reminder: { ...g.reminder, hour } })),
  async backup() {
    if (await native.saveBackup(`baranda-${store.today()}.json`, JSON.stringify(store.garden, null, 2))) {
      store.update((g) => ({ ...g, copiedOn: store.today() }));
      toast('Copy saved.');
    }
  },
  async restore() {
    const text = await native.openBackup();
    if (!text) return;
    try {
      const garden = parseGarden(text);
      toast(`Opened ${garden.things.length} plants from the copy.`, store.update(() => garden));
    } catch (error) {
      toast(error.message);
    }
  },
};

// The day and hour on screen. Either one changing means the balcony looks different.
let drawnFor = '';
const momentOf = (now) => `${now.toDateString()} ${now.getHours()}`;

function render() {
  const now = new Date();
  const today = store.today();
  drawnFor = momentOf(now);
  const phase = phaseAt(now.getHours());
  document.documentElement.dataset.phase = phase;
  native.setBarColors(view.tab === 'balcony' ? PHASES[phase].bar : getComputedStyle(document.body).backgroundColor,
    getComputedStyle(nav).backgroundColor);

  const { garden, isSample } = store;
  const entries = onBalcony(garden)
    .map((thing, place) => ({ thing, place, status: statusOf(thing, today) }))
    .sort((a, b) => byThirst(today)(a.thing, b.thing));

  nav.replaceChildren(...TABS.map(([id, label]) => h('button', {
    'aria-current': id === view.tab ? 'page' : null, onclick: () => (id === 'add' ? openForm() : go(id)),
  }, icon(id), label)));

  const screens = {
    balcony: () => [
      balconyScreen({ entries, today, now, isSample, wantsCopy: !isSample && needsCopy(garden, today), actions }),
      garden.things.length ? null : welcomeScreen({ actions }),
    ],
    garland: () => [garlandScreen({
      garden, today, month: view.month ?? monthOf(today), wholeYear: view.wholeYear, selected: view.day, actions,
    })],
    shed: () => [shedScreen({ garden, today, back: view.back, isSample, actions })],
  };
  screen.replaceChildren(...(store.damaged ? [damagedScreen()] : screens[view.tab]()).filter(Boolean));

  if (sheet.open && view.openThing) showThing(view.openThing);
}

function go(tab) {
  view.tab = tab;
  view.day = null;
  render();
  scrollTo(0, 0);
}

function openThing(id) {
  if (!find(store.garden, id)) return;
  view.openThing = id;
  showThing(id);
  if (!sheet.open) sheet.showModal();
  sheet.querySelector('h2').focus();
  sheet.scrollTop = 0;
}

function showThing(id) {
  const thing = find(store.garden, id);
  if (!thing) {
    closeSheet();
    return;
  }
  // Redrawing would snap shut whatever the person had unfolded.
  const unfolded = [...sheet.querySelectorAll('details[data-stays-open][open]')].map((d) => d.dataset.staysOpen);
  fillSheet(thingSheet({ thing, today: store.today(), actions }));
  for (const part of sheet.querySelectorAll('details[data-stays-open]')) part.open = unfolded.includes(part.dataset.staysOpen);
}

const RELEASES = 'https://github.com/Dhritidipta/baranda/releases/latest';

/** Opens the form with a plant that a friend sent. Nothing is planted before the person says so. */
function receiveCutting(query) {
  const cutting = readCutting(query);
  if (!cutting || store.damaged) return;
  if (store.isSample) store.leaveSample();
  openForm(null, cutting);
}

/** On an Android phone the link opens this website, though the person may keep their plants in the app. */
function appLink(cutting) {
  if (native.isApp || !/Android/.test(navigator.userAgent)) return null;
  const href = `intent://cutting?${cuttingQuery({ ...cutting, log: [] })}#Intent;scheme=baranda;package=in.dhritidipta.baranda;S.browser_fallback_url=${encodeURIComponent(RELEASES)};end`;
  return h('a', { class: 'button quiet', href }, 'Plant it in the app instead');
}

function openForm(id = null, cutting = null) {
  const thing = typeof id === 'string' ? find(store.garden, id) : null;
  view.openThing = null;
  fillSheet(h('div', {},
    h('h2', { tabindex: -1 }, thing ? 'Change this plant' : cutting ? 'A cutting for you' : 'A new plant'),
    cutting && appLink(cutting),
    thingForm({
      thing,
      cutting,
      seed: thing?.id ?? newId().split('').reverse().join(''),
      today: store.today(),
      onSave(answers) {
        if (thing) {
          store.update((g) => edit(g, thing.id, answers));
          openThing(thing.id);
          return;
        }
        const newThing = { ...answers, id: newId() };
        closeSheet();
        view.tab = 'balcony';
        toast(`${answers.name} is on the balcony.`, store.update((g) => plant(g, newThing, store.today())));
        document.querySelector(`.spot[data-id="${newThing.id}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      },
    })));
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}

function fillSheet(content) {
  sheet.replaceChildren(h('button', { class: 'icon-button sheet-close', 'aria-label': 'Close', onclick: closeSheet }, icon('close')), content);
  // A modal dialog covers the page, so the message has to travel with it.
  sheet.append(toastArea);
}

function closeSheet() {
  if (sheet.open) sheet.close();
}

sheet.addEventListener('close', () => {
  view.openThing = null;
  document.body.append(toastArea);
});
sheet.addEventListener('click', (event) => {
  if (event.target === sheet) closeSheet();
});

let toastTimer;
function toast(message, undo) {
  clearToast();
  toastArea.replaceChildren(h('div', { class: 'toast' }, h('span', {}, message),
    undo && h('button', { onclick: undo }, 'Undo')));
  toastTimer = setTimeout(clearToast, TOAST_MS);
}

function clearToast() {
  clearTimeout(toastTimer);
  toastArea.replaceChildren();
}

function damagedScreen() {
  return h('div', { class: 'page' },
    h('h1', {}, 'Your plants could not be opened'),
    h('p', {}, 'The saved file is damaged. Save it somewhere safe first, then start a new balcony or open an older copy from the shed.'),
    h('div', { class: 'thing-foot' },
      h('button', { class: 'button', onclick: () => native.saveBackup('baranda-damaged.txt', store.damaged) }, 'Save the damaged file'),
      h('button', { class: 'button quiet', onclick: store.startOver }, 'Start a new balcony')));
}

/** Redraws when the app comes back, in case the day or the light has changed. */
function wakeUp() {
  if (document.hidden) {
    // Leaving the field is what saves a note, and the app may not come back.
    document.activeElement?.blur();
    return;
  }
  store.collect();
  if (momentOf(new Date()) === drawnFor) return;
  // Never pull a half-filled form out from under someone.
  if (!sheet.open || view.openThing) render();
}
document.addEventListener('visibilitychange', wakeUp);

/** A link with a cutting can open the page, or arrive while it is open already. */
function readAddress() {
  const query = queryFrom(location.hash);
  if (query === null) return;
  // Taken out of the address, so that coming back to the page does not offer it again.
  history.replaceState(null, '', location.pathname);
  receiveCutting(query);
}
addEventListener('hashchange', readAddress);

/** What the Android side can call. */
globalThis.baranda = {
  answer: native.receiveAnswer,
  wakeUp,
  receiveCutting,
  open(id) {
    if (view.tab !== 'balcony') go('balcony');
    openThing(id);
  },
  /** True if the back button closed something, false if the app should close. */
  back() {
    if (sheet.open) {
      closeSheet();
      return true;
    }
    if (view.tab !== 'balcony') {
      go('balcony');
      return true;
    }
    return false;
  },
};

store.open();
render();
native.onChangeElsewhere(store.reload);
readAddress();
workOffline();
