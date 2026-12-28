// Draws a potted plant as SVG. Nothing is a stored picture: each stem is walked
// segment by segment, and thirst bends the walk towards the ground, so a plant
// can be drawn at any stage between fresh and flopped.
import { seeded } from './random.js';

export const VIEW = { width: 120, height: 156 };
const SOIL = 114;
const SEGMENTS = 9;

const POT_STYLES = {
  clay: { body: '#b9573a', shade: '#93402a', mark: '#f3dcc0' },
  green: { body: '#2f6f5b', shade: '#215041', mark: '#cfe3c4' },
  blue: { body: '#2f5f94', shade: '#22476f', mark: '#f2ead8' },
  white: { body: '#ede4d0', shade: '#cdbf9f', mark: '#a33a2a' },
  black: { body: '#3b3532', shade: '#262120', mark: '#dcae4f' },
};

const f = (n) => Math.round(n * 10) / 10;
const lerp = (a, b, t) => a + (b - a) * t;

function mix(from, to, t) {
  const part = (hex, i) => parseInt(hex.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(lerp(part(from, i), part(to, i), t)).toString(16).padStart(2, '0')).join('')}`;
}

/**
 * @param {{species: string, pot: string, seed: string}} look
 * @param {{growth: number, droop: number}} condition both 0 to 1
 * @returns {string} the inside of an SVG with the size in VIEW
 */
export function drawPlant({ species, pot, seed }, { growth, droop }) {
  const pen = createPen(seeded(`${species}:${seed}`), growth, droop);
  GROWERS[species](pen);
  return `<ellipse cx="60" cy="152" rx="31" ry="3.5" fill="#000" opacity=".22"/>`
    + `<g class="leaves">${pen.back.join('')}</g>${drawPot(pot)}<g class="leaves">${pen.front.join('')}</g>`;
}

export function drawFlower(species) {
  const pen = createPen(seeded(species), 1, 0);
  FLOWERS[species](pen, 0, 0);
  return pen.back.join('');
}

function createPen(random, growth, droop) {
  const back = [];
  const front = [];
  let layer = back;
  const between = (a, b) => a + (b - a) * random();
  const dry = (color, amount = 0.72) => mix(color, '#b0914f', droop * amount);

  return {
    back, front, growth, droop, between, dry,
    count: (few, many) => Math.round(lerp(few, many, growth)),
    inFront(draw) { layer = front; draw(); layer = back; },
    add: (markup) => layer.push(markup),

    /** Walks a stem from (x, y). Angles are radians, 0 is straight up, positive leans right. */
    stem({ x, y = SOIL, angle, length, curl = 0, width = 2, color = '#4c7a3f', give = 1, hidden = false }) {
      const points = [{ x, y, angle }];
      const side = angle + curl * 0.5 >= 0 ? 1 : -1;
      const step = length / SEGMENTS;
      let a = angle;
      for (let i = 1; i <= SEGMENTS; i += 1) {
        a += curl / SEGMENTS + side * droop * give * 0.62 * (i / SEGMENTS);
        a = Math.max(-2.9, Math.min(2.9, a));
        const p = points[i - 1];
        points.push({ x: p.x + Math.sin(a) * step, y: p.y - Math.cos(a) * step, angle: a });
      }
      if (!hidden) {
        const d = points.map((p, i) => `${i ? 'L' : 'M'}${f(p.x)} ${f(p.y)}`).join('');
        layer.push(`<path d="${d}" fill="none" stroke="${dry(color)}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`);
      }
      return points;
    },

    leaf(x, y, angle, length, width, color, { belly = 0.45, vein = false } = {}) {
      // Thirsty leaves hang from the stalk and fold in on themselves.
      const hang = angle >= 0 ? 1 : -1;
      const a = angle + hang * droop * 0.75 * Math.max(0, Math.cos(angle / 2));
      const w = width * (1 - droop * 0.4);
      const d = `M0 0C${f(w)} ${f(-length * belly * 0.5)} ${f(w * 0.8)} ${f(-length * (belly + 0.3))} 0 ${f(-length)}C${f(-w * 0.8)} ${f(-length * (belly + 0.3))} ${f(-w)} ${f(-length * belly * 0.5)} 0 0Z`;
      const line = vein ? `<path d="M0 0V${f(-length * 0.8)}" stroke="#fff" stroke-opacity=".28" stroke-width=".7"/>` : '';
      layer.push(`<g transform="translate(${f(x)} ${f(y)})rotate(${f((a * 180) / Math.PI)})"><path d="${d}" fill="${dry(color)}"/>${line}</g>`);
    },

    dot: (x, y, r, color) => layer.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${dry(color, 0.5)}"/>`),
  };
}

/** Spreads n stems across the pot, leaning outwards. */
function fan(pen, n, lean, draw) {
  for (let i = 0; i < n; i += 1) {
    const t = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
    draw(60 + t * 13 + pen.between(-2, 2), t * lean + pen.between(-0.09, 0.09), t, i);
  }
}

const FLOWERS = {
  jaba(pen, x, y, r = 11) {
    const turn = pen.between(0, 72);
    for (let i = 0; i < 5; i += 1) {
      pen.add(`<ellipse cx="0" cy="${f(-r * 0.58)}" rx="${f(r * 0.44)}" ry="${f(r * 0.6)}" fill="${pen.dry(i % 2 ? '#d8322f' : '#c42429', 0.5)}" transform="translate(${f(x)} ${f(y)})rotate(${f(turn + i * 72)})"/>`);
    }
    pen.dot(x, y, r * 0.2, '#7d1118');
    pen.add(`<path d="M${f(x)} ${f(y)}q${f(r * 0.3)} ${f(-r * 0.3)} ${f(r * 0.75)} ${f(-r * 0.35)}" stroke="#f5c64a" stroke-width="${f(r * 0.17)}" stroke-linecap="round" fill="none"/>`);
  },
  genda(pen, x, y, r = 9) {
    const rings = [[r, 11, '#e07a08'], [r * 0.68, 9, '#f0920f'], [r * 0.34, 6, '#fbb12b']];
    for (const [reach, petals, color] of rings) {
      for (let i = 0; i < petals; i += 1) {
        const a = (i / petals) * Math.PI * 2 + reach;
        pen.dot(x + Math.cos(a) * reach * 0.66, y + Math.sin(a) * reach * 0.66, reach * 0.36, color);
      }
    }
    pen.dot(x, y, r * 0.3, '#ffc545');
  },
  tulsi(pen, x, y, r = 11) {
    for (let i = 0; i < 6; i += 1) {
      const w = (6 - i) * 0.32;
      pen.dot(x - w, y + r * 0.8 - i * r * 0.32, 1.7, '#8d6bb0');
      pen.dot(x + w, y + r * 0.7 - i * r * 0.32, 1.7, '#a98ac6');
    }
  },
  moneyplant(pen, x, y, r = 10) {
    heartLeaf(pen, x, y - r * 0.7, Math.PI, r * 1.7, '#7fb04a');
  },
  snake(pen, x, y, r = 10) {
    for (const lean of [-0.4, 0.4, 0]) blade(pen, x + lean * 6, y + r * 0.9, lean, r * 2, 2.6);
  },
  cactus(pen, x, y, r = 8) {
    for (let i = 0; i < 8; i += 1) {
      pen.add(`<ellipse cx="0" cy="${f(-r * 0.55)}" rx="${f(r * 0.24)}" ry="${f(r * 0.5)}" fill="${pen.dry(i % 2 ? '#ee6f9f' : '#f491b6', 0.5)}" transform="translate(${f(x)} ${f(y)})rotate(${i * 45})"/>`);
    }
    pen.dot(x, y, r * 0.26, '#ffd766');
  },
  fern(pen, x, y, r = 10) {
    frond(pen, x - r * 0.5, y + r, 0.25, r * 2.2, 0.9, 0.42);
  },
  bougainvillea(pen, x, y, r = 7) {
    const turn = pen.between(0, 120);
    for (let i = 0; i < 3; i += 1) {
      pen.add(`<path d="M0 0Q${f(r * 0.75)} ${f(-r * 0.5)} 0 ${f(-r)}Q${f(-r * 0.75)} ${f(-r * 0.5)} 0 0Z" fill="${pen.dry(['#d43f8d', '#c02c7b', '#e25ba1'][i], 0.5)}" transform="translate(${f(x)} ${f(y)})rotate(${f(turn + i * 120)})"/>`);
    }
    pen.dot(x, y, r * 0.16, '#fff3c9');
  },
  rajanigandha(pen, x, y, r = 8) {
    for (let i = 0; i < 6; i += 1) {
      pen.add(`<ellipse cx="0" cy="${f(-r * 0.55)}" rx="${f(r * 0.24)}" ry="${f(r * 0.5)}" fill="${pen.dry(i % 2 ? '#fffdf5' : '#efe6cd', 0.5)}" stroke="#b9a46c" stroke-width=".5" transform="translate(${f(x)} ${f(y)})rotate(${i * 60})"/>`);
    }
    pen.dot(x, y, r * 0.2, '#e9c96b');
  },
};

const GROWERS = {
  tulsi(pen) {
    fan(pen, pen.count(3, 7), 0.55, (x, angle, t) => {
      const points = pen.stem({ x: 60 + t * 6, angle, length: lerp(34, 68, pen.growth) * pen.between(0.82, 1.05) * (1 - Math.abs(t) * 0.2), color: '#6d5a3c', width: 1.8 });
      for (let i = 2; i < points.length; i += 1) {
        const p = points[i];
        for (const side of [-1, 1]) {
          pen.leaf(p.x, p.y, p.angle + side * pen.between(0.8, 1.25), pen.between(9, 13) * (1.15 - i * 0.05), 4, side > 0 ? '#4f8c46' : '#3f7a3c');
        }
      }
      const tip = points.at(-1);
      if (pen.growth > 0.5) FLOWERS.tulsi(pen, tip.x, tip.y - 6 * Math.cos(tip.angle), 9);
    });
  },
  jaba(pen) {
    fan(pen, pen.count(3, 6), 0.6, (x, angle, t, i) => {
      const points = pen.stem({ x: 60 + t * 8, angle, length: lerp(36, 72, pen.growth) * pen.between(0.8, 1), color: '#6b5236', width: 2.2 });
      points.slice(2).forEach((p, k) => {
        const side = k % 2 ? 1 : -1;
        pen.leaf(p.x, p.y, p.angle + side * pen.between(0.7, 1.2), pen.between(15, 20), 7.5, k % 3 ? '#2f7040' : '#3d8549', { vein: true });
      });
      const tip = points.at(-1);
      if (i % 2 === 0 || pen.growth > 0.8) FLOWERS.jaba(pen, tip.x, tip.y, lerp(8, 12, pen.growth) * (1 - pen.droop * 0.35));
    });
  },
  genda(pen) {
    fan(pen, pen.count(3, 8), 0.75, (x, angle) => {
      const points = pen.stem({ x, angle, length: lerp(28, 56, pen.growth) * pen.between(0.75, 1.1), width: 1.9 });
      for (let i = 1; i < points.length - 1; i += 1) {
        const p = points[i];
        for (const side of [-1, 1]) pen.leaf(p.x, p.y, p.angle + side * 1.05, pen.between(9, 13), 2.8, i % 2 ? '#4a8a3e' : '#3b7736');
      }
      const tip = points.at(-1);
      FLOWERS.genda(pen, tip.x, tip.y, lerp(6.5, 10, pen.growth) * pen.between(0.85, 1.1) * (1 - pen.droop * 0.25));
    });
  },
  moneyplant(pen) {
    const vine = (x, angle, length, curl) => {
      const points = pen.stem({ x, angle, length, curl, width: 1.7, color: '#7a8f45', give: 0.5 });
      points.slice(1).forEach((p, k) => {
        const side = k % 2 ? 1 : -1;
        heartLeaf(pen, p.x, p.y, p.angle + side * 1.1, pen.between(12, 17), k % 3 ? '#5f9c43' : '#8dbb4e');
      });
    };
    fan(pen, pen.count(3, 5), 0.7, (x, angle) => vine(x, angle, lerp(26, 52, pen.growth) * pen.between(0.85, 1.1), 0));
    pen.inFront(() => {
      vine(43, -0.9, lerp(18, 68, pen.growth), -2.6);
      if (pen.growth > 0.55) vine(77, 0.9, lerp(10, 60, pen.growth), 2.7);
    });
  },
  snake(pen) {
    const n = pen.count(4, 9);
    fan(pen, n, 0.36, (x, angle, t) => {
      blade(pen, 60 + t * 15, SOIL + 2, angle, lerp(42, 88, pen.growth) * pen.between(0.62, 1) * (1 - Math.abs(t) * 0.22), 5);
    });
  },
  cactus(pen) {
    const h = lerp(34, 66, pen.growth);
    const w = lerp(26, 36, pen.growth) * (1 - pen.droop * 0.28);
    const tilt = pen.droop * 13;
    const green = pen.dry('#4c8d57', 0.6);
    pen.add(`<g transform="rotate(${f(tilt)} 60 ${SOIL})">`);
    const column = (cx, bottom, width, height) => {
      pen.add(`<rect x="${f(cx - width / 2)}" y="${f(bottom - height)}" width="${f(width)}" height="${f(height + 4)}" rx="${f(width / 2)}" fill="${green}"/>`);
      const ribs = Math.max(2, Math.round(width / 7));
      for (let i = 1; i < ribs; i += 1) {
        const x = cx - width / 2 + (width * i) / ribs;
        const inset = Math.abs(i / ribs - 0.5) * width * 0.7;
        pen.add(`<path d="M${f(x)} ${f(bottom)}V${f(bottom - height + inset + 3)}" stroke="#fff" stroke-opacity=".5" stroke-width="1.1" stroke-dasharray=".1 5" stroke-linecap="round"/><path d="M${f(x + 2.4)} ${f(bottom)}V${f(bottom - height + inset + 5)}" stroke="#000" stroke-opacity=".13" stroke-width="1.6"/>`);
      }
    };
    column(60, SOIL, w, h);
    const arm = (side, y, height) => {
      const x = 60 + side * (w / 2 + 8);
      pen.add(`<path d="M${f(60 + side * (w / 2 - 3))} ${f(y)}H${f(x)}" stroke="${green}" stroke-width="10" stroke-linecap="round"/>`);
      column(x, y, 11, height);
      return x;
    };
    if (pen.growth > 0.55) {
      const x = arm(1, SOIL - h * 0.35, h * 0.38);
      FLOWERS.cactus(pen, x, SOIL - h * 0.35 - h * 0.4, 5);
    }
    if (pen.growth > 0.78) arm(-1, SOIL - h * 0.5, h * 0.3);
    if (pen.droop < 0.75) FLOWERS.cactus(pen, 60, SOIL - h - 1, lerp(7, 11, pen.growth));
    pen.add('</g>');
  },
  fern(pen) {
    fan(pen, pen.count(6, 13), 1.05, (x, angle, t) => {
      frond(pen, 60 + t * 9, SOIL, angle, lerp(34, 64, pen.growth) * pen.between(0.85, 1.08), t * 1.35, 0.2);
    });
  },
  bougainvillea(pen) {
    fan(pen, pen.count(3, 6), 0.5, (x, angle, t) => {
      const points = pen.stem({ x: 60 + t * 6, angle, length: lerp(44, 88, pen.growth) * pen.between(0.85, 1.05), curl: t * 0.8 + pen.between(-0.2, 0.2), color: '#76553a', width: 2 });
      points.slice(1).forEach((p, k) => {
        pen.leaf(p.x, p.y, p.angle + (k % 2 ? 1 : -1) * 1, pen.between(8, 12), 4.5, '#3f7f43');
        if (k < 3) return;
        for (let j = 0; j < pen.count(1, 3); j += 1) {
          FLOWERS.bougainvillea(pen, p.x + pen.between(-7, 7), p.y + pen.between(-6, 6), pen.between(5.5, 8) * (1 - pen.droop * 0.3));
        }
      });
    });
  },
  rajanigandha(pen) {
    fan(pen, pen.count(6, 11), 0.9, (x, angle, t) => {
      const points = pen.stem({ x, angle, length: lerp(26, 42, pen.growth) * pen.between(0.8, 1.1), curl: t * 0.8, hidden: true });
      ribbon(pen, points, 3.2, pen.between(0, 1) > 0.5 ? '#4f8f4a' : '#62a058');
    });
    fan(pen, pen.count(2, 5), 0.3, (x, angle) => {
      const points = pen.stem({ x: 60 + angle * 14, angle, length: lerp(54, 92, pen.growth) * pen.between(0.85, 1), width: 2, give: 0.8 });
      points.slice(5).forEach((p, k) => {
        const size = lerp(6.5, 3.6, k / 5) * (1 - pen.droop * 0.3);
        for (const side of [-1, 1]) FLOWERS.rajanigandha(pen, p.x + Math.cos(p.angle) * side * 4.5, p.y + Math.sin(p.angle) * side * 4.5, size);
      });
    });
  },
};

function heartLeaf(pen, x, y, angle, size, color) {
  const a = angle + (angle >= 0 ? 1 : -1) * pen.droop * 0.5;
  const s = size * (1 - pen.droop * 0.15);
  pen.add(`<g transform="translate(${f(x)} ${f(y)})rotate(${f((a * 180) / Math.PI)})scale(${f(s) / 10})"><path d="M0-1.5C-1.5 1-5 0-5-3.8C-5-7-1.6-8.4 0-11C1.6-8.4 5-7 5-3.8C5 0 1.5 1 0-1.5Z" fill="${pen.dry(color)}"/><path d="M0-1.5V-9M0-4 2.6-5.6M0-4-2.6-5.6" stroke="#fff" stroke-opacity=".3" stroke-width=".5" fill="none"/></g>`);
}

function blade(pen, x, y, angle, length, width) {
  const points = pen.stem({ x, y, angle, length, hidden: true, give: 0.75 });
  ribbon(pen, points, width + 1.6, '#c9bd55');
  ribbon(pen, points, width, '#3f7450');
  points.slice(1, -1).forEach((p, i) => {
    const w = (width / 2) * (1 - i / 9);
    const [dx, dy] = [Math.cos(p.angle) * w, Math.sin(p.angle) * w];
    pen.add(`<path d="M${f(p.x - dx)} ${f(p.y - dy)}l${f(dx)} ${f(dy - 1.4)}l${f(dx)} ${f(dy + 1.4)}" stroke="${pen.dry('#8fb58a')}" stroke-width="1" fill="none"/>`);
  });
}

/** A strip that follows a stem and tapers to a point. */
function ribbon(pen, points, width, color) {
  const edge = (side) => points.map((p, i) => {
    const t = i / (points.length - 1);
    const w = (width / 2) * Math.sin(Math.PI * (0.28 + 0.72 * t)) * side * 1.2;
    return `${f(p.x + Math.cos(p.angle) * w)} ${f(p.y + Math.sin(p.angle) * w)}`;
  });
  pen.add(`<path d="M${[...edge(-1), ...edge(1).reverse()].join('L')}Z" fill="${pen.dry(color)}"/>`);
}

function frond(pen, x, y, angle, length, curl, leafSize) {
  const points = pen.stem({ x, y, angle, length, curl, width: 1.2, color: '#5c8a45' });
  points.slice(1).forEach((p, i) => {
    const size = length * leafSize * (1.05 - i / 10);
    for (const side of [-1, 1]) pen.leaf(p.x, p.y, p.angle + side * 1.15, size, size * 0.36, i % 2 ? '#4f9552' : '#3f8347');
  });
}

function drawPot(name) {
  const { body, shade, mark } = POT_STYLES[name];
  const patterns = {
    clay: `<path d="M35 133q4-5 8 0t8 0 8 0 8 0 8 0 8 0" stroke="${mark}" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M37 140h46" stroke="${mark}" stroke-width="2" stroke-dasharray=".1 5" stroke-linecap="round"/>`,
    green: `<path d="M38 128v14M46 128v16M54 128v17M62 128v17M70 128v16M78 128v14" stroke="${mark}" stroke-opacity=".45" stroke-width="1.6"/>`,
    blue: `<g fill="${mark}"><path d="M60 129l3 5-3 5-3-5zM45 129l3 5-3 5-3-5zM75 129l3 5-3 5-3-5z"/><circle cx="52.5" cy="134" r="1.3"/><circle cx="67.5" cy="134" r="1.3"/></g>`,
    white: `<path d="M35.5 129h49M37 141h46" stroke="${mark}" stroke-width="1.8"/><path d="M38 135h44" stroke="${mark}" stroke-width="3" stroke-dasharray=".1 6.2" stroke-linecap="round"/>`,
    black: `<path d="M36 131l6 7 6-7 6 7 6-7 6 7 6-7 6 7 6-7" stroke="${mark}" stroke-width="1.5" fill="none" stroke-linejoin="round"/>`,
  };
  return `<path d="M34 122h52l-7 27q-.6 3-4 3H45q-3.4 0-4-3z" fill="${body}"/>${patterns[name]}`
    + `<path d="M70 122h16l-7 27q-.6 3-4 3h-9z" fill="${shade}" opacity=".45"/>`
    + `<rect x="30" y="112" width="60" height="11" rx="2.5" fill="${body}"/><path d="M30 121h60v.5q0 1.5-2.5 1.5h-55q-2.5 0-2.5-1.5z" fill="${shade}"/>`
    + `<ellipse cx="60" cy="112.5" rx="27" ry="2.2" fill="#3a2418"/>`;
}

