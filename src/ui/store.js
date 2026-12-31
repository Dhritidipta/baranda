import { emptyGarden, parseGarden, water } from '../core/garden.js';
import { toDay } from '../core/days.js';
import { sampleGarden } from '../core/sample.js';
import { snapshot } from '../core/snapshot.js';
import * as native from './native.js';

/** Holds the garden, saves each change and tells the screens to redraw. */
export function createStore(onChange) {
  let garden = emptyGarden();
  let isSample = false;
  let damaged = null;

  const today = () => toDay(new Date());

  function persist() {
    if (isSample) return;
    native.save(JSON.stringify(garden));
    native.sync(snapshot(garden, today()));
  }

  const store = {
    get garden() { return garden; },
    get isSample() { return isSample; },
    /** The unreadable text, if what was saved could not be opened. */
    get damaged() { return damaged; },
    today,

    /** Applies a change and returns a function that puts the old garden back. */
    update(change, { redraw = true } = {}) {
      const before = garden;
      garden = change(garden);
      if (garden !== before) {
        persist();
        if (redraw) onChange();
      }
      return () => store.update(() => before);
    },

    open() {
      const text = native.load();
      if (text) {
        try {
          garden = parseGarden(text);
        } catch {
          damaged = text;
        }
      }
      store.collect();
    },

    /** Brings in what was ticked off outside the app, and refreshes the widget. */
    collect() {
      if (isSample || damaged) return;
      const before = garden;
      for (const { id, day } of native.takePending()) garden = water(garden, id, day);
      persist();
      if (garden !== before) onChange();
    },

    /** Takes over what another tab saved. */
    reload() {
      if (isSample || damaged) return;
      garden = emptyGarden();
      store.open();
      onChange();
    },

    startOver() {
      damaged = null;
      persist();
      onChange();
    },

    showSample() {
      isSample = true;
      garden = sampleGarden(today());
      onChange();
    },

    leaveSample() {
      isSample = false;
      garden = emptyGarden();
      store.open();
      onChange();
    },
  };
  return store;
}
