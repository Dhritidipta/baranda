// What the Android side needs to draw the widget and send reminders while the
// app is closed: finished answers, so the rules live in one language only.
import { onBalcony } from './garden.js';
import { byThirst, statusOf } from './rhythm.js';

export function snapshot(garden, today) {
  return {
    reminder: garden.reminder,
    items: onBalcony(garden).sort(byThirst(today)).map((thing) => {
      const { rhythm, last, due } = statusOf(thing, today);
      return { id: thing.id, name: thing.name, rhythm, last, due };
    }),
  };
}
