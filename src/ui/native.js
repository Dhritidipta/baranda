// The Android app adds `BarandaNative` to the page. In a browser it is missing,
// and the same jobs are done with what a web page can do.
const app = globalThis.BarandaNative;
const KEY = 'baranda';

export const isApp = Boolean(app);

// Previews and some file viewers have no storage, and even looking for it throws.
const storage = (() => {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
})();

export const canSave = isApp || Boolean(storage);

export function load() {
  return app ? app.load() : storage?.getItem(KEY) ?? '';
}

export function save(text) {
  if (app) app.save(text);
  else storage?.setItem(KEY, text);
}

/** Calls back when another tab has saved, so that an old tab never writes over newer plants. */
export function onChangeElsewhere(callback) {
  if (app) return;
  globalThis.addEventListener('storage', (event) => {
    if (event.key === KEY) callback();
  });
}

export const sync = (snapshot) => app?.sync(JSON.stringify(snapshot));

/** Things ticked off on the widget or a reminder while the app was closed. */
export const takePending = () => (app ? JSON.parse(app.takePending()) : []);

/** Android wants #rrggbb, while the browser reports colours as rgb(r, g, b). */
const toHex = (color) => (color.startsWith('#') ? color
  : `#${color.match(/\d+/g).slice(0, 3).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`);

export const setBarColors = (top, bottom) => app?.setBarColors(toHex(top), toHex(bottom));

/** Hands a text to another app. Resolves to what to tell the person, or null if nothing needs saying. */
export async function share(text) {
  if (app) {
    app.share(text);
    return null;
  }
  if (navigator.share) {
    // It also rejects when the person changes their mind.
    await navigator.share({ text }).catch(() => {});
    return null;
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'Copied. Paste it to a friend.';
  } catch {
    return text;
  }
}

export const buzz = () => (app ? app.buzz() : navigator.vibrate?.(18));

let answer = null;
const waitForApp = (start) => new Promise((resolve) => {
  answer = resolve;
  start();
});
/** The Android side calls this when a system dialog has been answered. */
export function receiveAnswer(value) {
  answer?.(value);
  answer = null;
}

export const askToNotify = () => (app ? waitForApp(() => app.askToNotify()) : Promise.resolve(false));

/** Resolves to true once saved, false if the person backed out. */
export async function saveBackup(name, text) {
  if (app) return waitForApp(() => app.saveBackup(name, text));
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
  return true;
}

/** Resolves to the file's text, or null if the person backed out. */
export function openBackup() {
  if (app) return waitForApp(() => app.openBackup());
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.addEventListener('change', async () => resolve(input.files[0] ? input.files[0].text() : null));
    input.addEventListener('cancel', () => resolve(null));
    input.click();
  });
}
