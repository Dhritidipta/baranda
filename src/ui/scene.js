// The view past the railing: rooftops under a sky that follows the clock.
import { seeded } from '../core/random.js';
import { svg } from './dom.js';

const WIDTH = 400;
const HEIGHT = 210;

export const PHASES = {
  dawn: { sky: ['#f6c9a4', '#fbe6c5'], far: '#d9a78c', near: '#b17a68', lit: 0.25, bar: '#f6c9a4' },
  day: { sky: ['#7dbdd6', '#d8ecdf'], far: '#a9c2bd', near: '#7d9a98', lit: 0, bar: '#7dbdd6' },
  dusk: { sky: ['#5b4a78', '#f08a55'], far: '#a1546a', near: '#5e3558', lit: 0.4, bar: '#5b4a78' },
  night: { sky: ['#0f1830', '#2c3a5e'], far: '#1f2b4b', near: '#121a31', lit: 0.5, bar: '#0f1830' },
};

export function phaseAt(hour) {
  if (hour >= 5 && hour < 7) return 'dawn';
  if (hour >= 7 && hour < 17) return 'day';
  if (hour >= 17 && hour < 19) return 'dusk';
  return 'night';
}

/** @param {{hour: number, monsoon: boolean}} now */
export function drawScene({ hour, monsoon }) {
  const name = phaseAt(hour);
  const phase = PHASES[name];
  const view = svg(`0 0 ${WIDTH} ${HEIGHT}`, [
    `<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${phase.sky[0]}"/><stop offset="1" stop-color="${phase.sky[1]}"/></linearGradient></defs>`,
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#sky)"/>`,
    name === 'night' ? stars() : '',
    monsoon && name !== 'night' ? '' : sunOrMoon(name, hour),
    (name === 'day' || name === 'dusk') && !monsoon ? kites() : '',
    roofs('far', phase.far, 128, phase.lit * 0.6),
    roofs('near', phase.near, 156, phase.lit),
    crows(name),
    monsoon ? rain() : '',
  ].join(''), 'scene');
  view.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  return view;
}

function rain() {
  const random = seeded('rain');
  const drops = Array.from({ length: 46 }, () => `M${(random() * 430).toFixed(0)} ${(random() * HEIGHT).toFixed(0)}l-4 15`).join('');
  // Two copies, one screen apart, so the fall can loop without a seam.
  return `<rect width="${WIDTH}" height="${HEIGHT}" fill="#4a5b6b" opacity=".32"/><g class="rain" stroke="#e8f3f7" stroke-opacity=".55" stroke-width="1.1" stroke-linecap="round"><path d="${drops}"/><path d="${drops}" transform="translate(56 ${-HEIGHT})"/></g>`;
}

function stars() {
  const random = seeded('stars');
  // Kept to the right, clear of the words.
  return Array.from({ length: 26 }, () => `<circle cx="${(215 + random() * 185).toFixed(0)}" cy="${(random() * 105).toFixed(0)}" r="${(0.5 + random() * 0.8).toFixed(1)}" fill="#fff" opacity="${(0.4 + random() * 0.6).toFixed(1)}"/>`).join('');
}

function sunOrMoon(name, hour) {
  if (name === 'night') return '<circle cx="318" cy="52" r="19" fill="#f7eccb"/><circle cx="326" cy="46" r="17" fill="#18223f"/>';
  if (name === 'dawn') return '<circle cx="312" cy="112" r="26" fill="#f2784b"/>';
  if (name === 'dusk') return '<circle cx="312" cy="116" r="30" fill="#ffd27a"/>';
  const t = (hour - 7) / 10;
  return `<circle cx="${(298 + t * 36).toFixed(0)}" cy="${(70 - Math.sin(t * Math.PI) * 28).toFixed(0)}" r="20" fill="#fff3c4"/>`;
}

function kites() {
  const kite = (x, y, size, a, b, delay) => `<g class="kite" style="animation-delay:${delay}s"><path d="M${x} ${y}l${size} ${size * 1.2}l${-size} ${size * 1.2}l${-size} ${-size * 1.2}z" fill="${a}"/><path d="M${x} ${y}v${size * 2.4}l${-size} ${-size * 1.2}z" fill="${b}"/><path d="M${x} ${y + size * 2.4}q14 26 ${-size} 62" stroke="#fff" stroke-opacity=".5" stroke-width=".7" fill="none"/></g>`;
  return kite(268, 74, 7, '#d8322f', '#f0b42f', 0) + kite(322, 88, 4.5, '#2f6f5b', '#f3dcc0', -3);
}

/** Flat North Kolkata roofs: parapets, water tanks, aerials and a palm. */
function roofs(seed, color, base, lit) {
  const random = seeded(seed);
  const windows = seeded(`${seed} windows`);
  const parts = [];
  for (let x = -6; x < WIDTH;) {
    const w = 38 + random() * 40;
    const top = base - random() * 34;
    parts.push(`<path d="M${x.toFixed(1)} ${HEIGHT}V${top.toFixed(1)}h${w.toFixed(1)}V${HEIGHT}z" fill="${color}"/>`);
    parts.push(`<rect x="${(x - 1.5).toFixed(1)}" y="${top.toFixed(1)}" width="${(w + 3).toFixed(1)}" height="3" fill="${color}"/>`);
    for (let p = x + 2; p < x + w - 3; p += 6) parts.push(`<rect x="${p.toFixed(1)}" y="${(top - 5).toFixed(1)}" width="2.5" height="5" fill="${color}"/>`);
    parts.push(`<rect x="${x.toFixed(1)}" y="${(top - 7).toFixed(1)}" width="${w.toFixed(1)}" height="2.2" fill="${color}"/>`);
    const extra = random();
    const mid = x + w * (0.3 + random() * 0.4);
    if (extra < 0.38) {
      parts.push(`<path d="M${mid - 8} ${top - 6}v-6h16v6M${mid - 9} ${top - 12}v-12q9-5 18 0v12z" fill="${color}"/>`);
    } else if (extra < 0.62) {
      parts.push(`<path d="M${mid} ${top - 6}v-24M${mid - 8} ${top - 28}h16M${mid - 6} ${top - 24}h12M${mid - 4} ${top - 20}h8" stroke="${color}" stroke-width="1.2" fill="none"/>`);
    } else if (extra < 0.8) {
      const fronds = [-2.7, -2.1, -1.5, -0.9, -0.4, 0.1, -3.2].map((a) => `M${mid} ${top - 34}q${Math.cos(a) * 12} ${Math.sin(a) * 12 - 3} ${Math.cos(a) * 20} ${Math.sin(a) * 12 + 6}`).join('');
      parts.push(`<path d="M${mid + 3} ${top}q-5-18-3-34" stroke="${color}" stroke-width="2.6" fill="none"/><path d="${fronds}" stroke="${color}" stroke-width="3" fill="none" stroke-linecap="round"/>`);
    }
    for (let wy = top + 10; wy < HEIGHT - 10; wy += 17) {
      for (let wx = x + 7; wx < x + w - 9; wx += 13) {
        const glow = windows() < lit;
        parts.push(`<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="5" height="8" rx="2.5" fill="${glow ? '#ffd277' : '#000'}" opacity="${glow ? 0.9 : 0.12}"/>`);
      }
    }
    x += w + 1 + random() * 6;
  }
  return `<g>${parts.join('')}</g>`;
}

function crows(name) {
  const wire = name === 'night' ? '#0b1124' : '#3c3a44';
  const crow = (x, y) => `<path d="M${x} ${y}c-1-4 1-7 5-7 1-3 5-3 6 0l3 1-3 1c0 4-3 6-7 6l-6 4z" fill="${wire}"/>`;
  return `<path d="M0 86Q190 116 400 78" stroke="${wire}" stroke-width="1" fill="none"/>${crow(92, 98)}${name === 'night' ? '' : crow(116, 100)}`;
}

const BULBS = ['#ffd257', '#ff7a59', '#7fd18b', '#ffd257', '#ff8fc0', '#76c7f2'];

/** Festival lights looped along the rail. */
export function lights() {
  const loop = 75;
  const parts = Array.from({ length: 16 }, (_, i) => {
    const x = i * loop;
    const bulbs = [0.17, 0.39, 0.61, 0.83].map((t, k) => {
      const y = 4 + 4 * 17 * t * (1 - t);
      const color = BULBS[(i * 4 + k) % BULBS.length];
      return `<g class="bulb" style="animation-delay:${-((i + k) % 4) * 0.6}s"><circle cx="${x + t * loop}" cy="${(y + 4).toFixed(1)}" r="8" fill="${color}" opacity=".28"/><circle cx="${x + t * loop}" cy="${(y + 4).toFixed(1)}" r="3" fill="${color}"/></g>`;
    });
    return `<path d="M${x} 4q${loop / 2} 34 ${loop} 0" fill="none" stroke="#1b1414" stroke-width="1.2"/>${bulbs.join('')}`;
  });
  return svg('0 0 1200 40', parts.join(''), 'lights');
}

/** The neighbourhood cat, who only visits when nothing is thirsty. */
export const cat = () => svg('0 0 80 92', [
  '<path class="cat-tail" d="M57 53q13 3 11 18t6 17" fill="none" stroke="#c96f2b" stroke-width="6" stroke-linecap="round"/>',
  '<path d="M24 58c-3-14 1-28 14-30 16-1 24 14 22 30z" fill="#dd8538"/>',
  '<path d="M52 36l7 2M54 43l7 1M54 50l6 0" stroke="#b55f20" stroke-width="2.6" stroke-linecap="round"/>',
  '<path d="M29 58c-1-9 1-17 6-20 5 3 7 11 6 20z" fill="#f8e3c4"/>',
  '<path d="M18 8l8 7q6-2 12 0l8-7 1 14q0 14-15 14T17 22z" fill="#dd8538"/>',
  '<path d="M21 13l4 4-3 3zM43 13l-4 4 3 3z" fill="#f3b7a0"/>',
  '<path d="M32 15v5M27.5 15.5l1 4M36.5 15.5l-1 4" stroke="#b55f20" stroke-width="1.8" stroke-linecap="round"/>',
  '<ellipse cx="32" cy="30" rx="6" ry="4.2" fill="#f8e3c4"/><path d="M30.5 28h3L32 29.8z" fill="#a34a3a"/>',
  '<path d="M22 24q3 3 6 0M36 24q3 3 6 0" fill="none" stroke="#33201a" stroke-width="1.8" stroke-linecap="round"/>',
  '<path d="M26 58v-8M38 58v-8" stroke="#b55f20" stroke-width="1.2"/>',
].join(''), 'cat');

/** Cast-iron railing, one repeat wide; tiled along the balcony by CSS. */
export const railing = () => {
  const iron = 'fill="none" stroke="currentColor" stroke-linecap="round"';
  const tile = `<pattern id="iron" width="48" height="58" patternUnits="userSpaceOnUse"><path d="M0 0v58M48 0v58" ${iron} stroke-width="3.4"/><path d="M24 7c-11 0-15 9-11 15 3 4 9 2 8-3M24 7c11 0 15 9 11 15-3 4-9 2-8-3M24 51c-11 0-15-9-11-15 3-4 9-2 8 3M24 51c11 0 15-9 11-15-3-4-9-2-8 3M24 7v44" ${iron} stroke-width="2.2"/><circle cx="24" cy="29" r="3.6" fill="currentColor"/><path d="M4 29h9M35 29h9" ${iron} stroke-width="2"/></pattern>`;
  const node = svg('0 0 1200 70', `<defs>${tile}</defs><rect y="8" width="1200" height="58" fill="url(#iron)"/><rect width="1200" height="8" rx="3" fill="currentColor"/><rect y="64" width="1200" height="6" fill="currentColor"/>`, 'railing');
  node.setAttribute('preserveAspectRatio', 'xMinYMin slice');
  return node;
};
