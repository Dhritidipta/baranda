/** Builds an element. Text always goes in as text, so names can hold any character. */
export function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'class') node.className = value;
    else if (key === 'value') node.value = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

/** For drawings made by this app only, never for anything a person typed. */
export function svg(viewBox, markup, className = '') {
  const holder = document.createElement('div');
  holder.innerHTML = `<svg viewBox="${viewBox}" class="${className}" aria-hidden="true" focusable="false">${markup}</svg>`;
  return holder.firstChild;
}

const ICONS = {
  balcony: '<path d="M3 20h18M3 13h18M6 13v7M10 13v7M14 13v7M18 13v7M12 13V8M12 9C9 9 8 7 8 4c3 0 4 2 4 5zM12 10c0-3 1-4 4-4 0 3-1.5 4-4 4z"/>',
  add: '<path d="M7 14h10l-1.5 7h-7zM12 14V5M8 9h8"/>',
  garland: '<path d="M3 5c1 9 5 13 9 13s8-4 9-13"/><g fill="currentColor"><circle cx="3.5" cy="8" r="1.8"/><circle cx="6.5" cy="14" r="1.8"/><circle cx="12" cy="18" r="1.8"/><circle cx="17.5" cy="14" r="1.8"/><circle cx="20.5" cy="8" r="1.8"/></g>',
  shed: '<path d="M4 21V10l8-6 8 6v11zM9 21v-7h6v7"/>',
  drop: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>',
  tick: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
};

export const icon = (name) => svg('0 0 24 24', ICONS[name], 'icon');
