// world.js — builds the seeded pass: nine connected regions in a 3x3
// snake (Region 1 Pine Gate at the bottom-left up to Region 9 the summit),
// one quest chosen by the seed, gear placed before the danger it opens,
// beasts with telegraphed intents, and the changed pass for the way back.

import { makeRng, compass } from './rng.js';
import { GEAR, GEAR_ORDER } from './gear.js';

export const W = 48, H = 27, RW = 16, RH = 9;

// Snake order: 1-2-3 along the bottom, 4-5-6 back along the middle,
// 7-8-9 along the top. gx/gy are the region's cell in the 3x3 grid.
export const REGIONS = [
  { n: 1, name: 'Pine Gate', gx: 0, gy: 2, fill: ['T', 'T', ',', '.', ','] },
  { n: 2, name: 'Scree Slope', gx: 1, gy: 2, fill: ['%', ',', '.', '%', ','] },
  { n: 3, name: 'Goat Ledge', gx: 2, gy: 2, fill: ['/', ',', '.', '^', ','] },
  { n: 4, name: 'Icefall', gx: 2, gy: 1, fill: ['=', '=', '.', ',', '='] },
  { n: 5, name: 'Wind Col', gx: 1, gy: 1, fill: ['+', ',', '.', '%', ','] },
  { n: 6, name: 'Dark Hollow', gx: 0, gy: 1, fill: [':', ':', '.', 'T', ':'] },
  { n: 7, name: 'Salt Ridge', gx: 0, gy: 0, fill: ['+', '^', ',', '.', '+'] },
  { n: 8, name: 'Cursed Shrine', gx: 1, gy: 0, fill: ['x', ',', '.', '^', 'x'] },
  { n: 9, name: 'The Summit', gx: 2, gy: 0, fill: ['=', '^', '.', '+', ','] },
];

export const regionAt = (x, y) => {
  const gx = Math.min(2, Math.floor(x / RW)), gy = Math.min(2, Math.floor(y / RH));
  return REGIONS.find((r) => r.gx === gx && r.gy === gy);
};
export const centerOf = (r) => ({ x: r.gx * RW + 8, y: r.gy * RH + 4 });

const BEASTS = [
  { kind: 'wolf', glyph: 'w', hp: 7, dmg: 3 },
  { kind: 'ibex', glyph: 'i', hp: 8, dmg: 3 },
  { kind: 'lynx', glyph: 'l', hp: 6, dmg: 4 },
  { kind: 'boar', glyph: 'b', hp: 10, dmg: 3 },
  { kind: 'eagle', glyph: 'e', hp: 5, dmg: 3 },
  { kind: 'snow serpent', glyph: 's', hp: 6, dmg: 4 },
];

export function buildWorld(seed) {
  const rng = makeRng('mountain-' + seed);
  const tiles = [];
  for (let y = 0; y < H; y++) {
    tiles.push([]);
    for (let x = 0; x < W; x++) {
      const r = regionAt(x, y);
      let t = rng.pick(r.fill);
      if (x % RW === 0 || y % RH === 0) t = rng.chance(0.72) ? '^' : t; // region walls
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) t = '^';
      tiles[y].push(t);
    }
  }
  const set = (x, y, t) => { if (x > 0 && y > 0 && x < W - 1 && y < H - 1) tiles[y][x] = t; };

  // Carve the pass: an L-shaped trail through every region centre in order,
  // so all nine regions are always connected.
  const path = [];
  for (let i = 0; i < REGIONS.length - 1; i++) {
    let { x, y } = centerOf(REGIONS[i]);
    const end = centerOf(REGIONS[i + 1]);
    while (x !== end.x) { path.push([x, y]); x += Math.sign(end.x - x); }
    while (y !== end.y) { path.push([x, y]); y += Math.sign(end.y - y); }
    path.push([x, y]);
  }
  for (const [x, y] of path) if (tiles[y][x] !== 'v') set(x, y, '.');

  // Danger gates on the trail itself, each after its gear:
  // chasm into the Icefall (rope, Region 3), ice (crampons, Region 2),
  // dark hollow (lantern, Region 5), curse (ward, Region 7).
  const gateTiles = (region, ch, count) => {
    const c = centerOf(region);
    let placed = 0;
    for (let d = -5; d <= 5 && placed < count; d++) {
      const x = c.x + d, y = c.y;
      if (tiles[y][x] === '.') { set(x, y, ch); placed++; }
    }
  };
  // A full chasm line across Region 4's mouth: only rope crosses it.
  const r4 = REGIONS[3];
  for (let x = r4.gx * RW + 1; x < r4.gx * RW + RW - 1; x++) set(x, r4.gy * RH + 7, 'v');
  set(centerOf(r4).x, r4.gy * RH + 7, 'v');
  gateTiles(REGIONS[3], '=', 4);
  gateTiles(REGIONS[5], ':', 5);
  gateTiles(REGIONS[7], 'x', 4);
  // Tactical terrain patches: high ground +, scree %, narrow ledge /.
  for (const r of REGIONS) {
    const c = centerOf(r);
    set(c.x - 3, c.y - 2, '+'); set(c.x + 3, c.y + 2, '%');
    set(c.x + 2, c.y - 3, '/'); set(c.x - 4, c.y + 3, '%');
  }

  const start = centerOf(REGIONS[0]);
  set(start.x, start.y, '>');
  const summit = centerOf(REGIONS[8]);

  // Exactly one quest per seed.
  const questKind = ['relic', 'curse', 'beast'][Math.abs(Number(seed) || 0) % 3];
  const quest = {
    kind: questKind, x: summit.x + 2, y: summit.y - 1, done: false,
    title: questKind === 'relic' ? 'Recover the Star Relic *'
      : questKind === 'curse' ? 'Break the summit curse &'
      : 'Drive out the summit beast B',
    target: questKind === 'relic' ? 'the Star Relic *'
      : questKind === 'curse' ? 'the curse altar &'
      : 'the great beast B',
  };
  if (questKind !== 'beast') set(quest.x, quest.y, questKind === 'relic' ? '*' : '&');

  // Gear on or beside the trail, in its home region, before its gate.
  const items = GEAR_ORDER.map((id) => {
    const r = REGIONS[GEAR[id].region - 1];
    const c = centerOf(r);
    const x = c.x + rng.int(-2, 2), y = c.y + rng.int(-1, 1);
    set(x, y, '.');
    return { id, x, y, taken: false };
  });
  // Berry bushes: small heals, worth a detour.
  const berries = [];
  for (let i = 0; i < 6; i++) {
    const r = rng.pick(REGIONS), c = centerOf(r);
    const x = c.x + rng.int(-5, 5), y = c.y + rng.int(-3, 3);
    if (tiles[y][x] === ',' || tiles[y][x] === '.') { set(x, y, '!'); berries.push([x, y]); }
  }

  // One ordinary beast per region from Region 2 up, plus the quest beast.
  const enemies = [];
  for (let i = 1; i < 9; i++) {
    const c = centerOf(REGIONS[i]);
    const b = BEASTS[(i + rng.int(0, 2)) % BEASTS.length];
    enemies.push({
      id: i, kind: b.kind, glyph: b.glyph, hp: b.hp, maxHp: b.hp, dmg: b.dmg,
      x: c.x + rng.int(-4, 4), y: c.y + rng.int(-3, 3),
      intent: 'stalk', stunned: 0, quest: false,
    });
  }
  if (questKind === 'beast') {
    enemies.push({
      id: 99, kind: 'GREAT BEAST', glyph: 'B', hp: 14, maxHp: 14, dmg: 5,
      x: quest.x, y: quest.y, intent: 'charge', stunned: 0, quest: true,
    });
  }
  for (const e of enemies) if (tiles[e.y][e.x] === '^' || tiles[e.y][e.x] === 'v') set(e.x, e.y, ',');

  const dir = compass(quest.x - start.x, quest.y - start.y);
  const clue = 'A raven feather points ' + dir + ': ' + quest.target +
    ' waits in Region 9, The Summit. Gear first — the pass bites.';
  return { tiles, start, quest, clue, items, enemies, rng };
}

// The return journey: rockfall, flood and avalanche rewrite the pass.
export function changeThePass(state) {
  const rng = makeRng('changed-' + state.seed);
  const t = state.tiles;
  const put = (region, ch, count) => {
    const c = centerOf(region);
    let n = 0;
    for (let k = 0; k < 40 && n < count; k++) {
      const x = c.x + rng.int(-6, 6), y = c.y + rng.int(-3, 3);
      if (t[y][x] === '.' || t[y][x] === ',') { t[y][x] = ch; n++; }
    }
  };
  put(REGIONS[1], '~', 9);   // flood on the Scree Slope
  put(REGIONS[3], 'R', 7);   // rockfall in the Icefall
  put(REGIONS[4], 'R', 6);   // rockfall on the Wind Col
  put(REGIONS[6], '=', 8);   // avalanche ice on Salt Ridge
  put(REGIONS[5], '~', 6);   // meltwater in the Dark Hollow
  state.passChanged = true;
}

export const TILE_INFO = {
  '^': 'mountain (impassable)', 'T': 'pine', '.': 'trail', ',': 'grass',
  '%': 'scree (shove a beast here!)', '+': 'high ground (+1 strike)',
  '/': 'narrow ledge (shove = big fall)', '=': 'ice (crampons!)',
  'v': 'chasm (rope or no crossing)', ':': 'dark (lantern!)',
  'x': 'cursed ground (ward!)', '~': 'floodwater', 'R': 'rockfall',
  '>': 'the way home', '!': 'berries (+4 HP)', '*': 'the Star Relic',
  '&': 'curse altar',
};
export const HAZARDS = { '%': 3, '/': 5, '=': 2, 'v': 8, '~': 2, 'R': 2 };
export const BLOCKED = new Set(['^', 'R']);
