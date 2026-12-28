// Every sentence the app says about a thing lives here, so they can be tested.
import { ago, longDay, span } from './days.js';
import { hasLearned, needsWater } from './rhythm.js';

export function dueText({ daysLeft, resting }) {
  if (resting) return `resting, ${span(daysLeft)} left`;
  if (daysLeft === 0) return 'due today';
  if (daysLeft === 1) return 'due tomorrow';
  if (daysLeft > 0) return `due in ${span(daysLeft)}`;
  return `${span(-daysLeft)} late`;
}

export const lastText = ({ last }, today) => (last ? ago(last, today) : 'not yet');

export function historyText({ last }, today) {
  if (!last) return 'You have not logged this one yet.';
  if (last === today) return 'You did this today.';
  return `Last done ${ago(last, today)}, on ${longDay(last, today)}.`;
}

export function rhythmText(thing, { rhythm }) {
  const every = rhythm === 1 ? 'every day' : `every ${span(rhythm)}`;
  if (thing.fixed) return `You want to do it ${every}.`;
  if (hasLearned(thing)) return `You usually do it ${every}.`;
  return `Going by ${every} for now. It learns your own pace as you log it.`;
}

const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

export function summary(entries) {
  if (!entries.length) return 'An empty balcony, for now.';
  const thirsty = entries.filter((e) => needsWater(e.status)).length;
  if (!thirsty) return 'Everyone is happy.';
  if (thirsty === entries.length && thirsty > 2) return 'Everyone is thirsty.';
  return `${NUMBERS[thirsty] ?? thirsty} ${thirsty === 1 ? 'plant is' : 'plants are'} thirsty.`;
}

export function greeting(hour) {
  if (hour < 5) return 'Still up?';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Good night';
}
