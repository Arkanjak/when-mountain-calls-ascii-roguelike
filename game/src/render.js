// render.js — draws the whole screen as coloured ASCII: the 48x27 pass
// with its nine regions, the @ adventurer, and a side panel that always
// names the seed, region, quest, true clue, gear and — when a beast is
// close — the telegraphed encounter choice with its forecast.

import { W, H, REGIONS, regionAt } from './world.js';
import { GEAR_ORDER, gearLine } from './gear.js';
import { nearestBeast, forecast, groundNote } from './combat.js';

const TILE_CLASS = {
  '^': 't-mtn', 'T': 't-pine', '.': 't-trail', ',': 't-grass', '%': 't-scree',
  '+': 't-high', '/': 't-ledge', '=': 't-ice', 'v': 't-chasm', ':': 't-dark',
  'x': 't-curse', '~': 't-flood', 'R': 't-rock', '>': 't-home', '!': 't-berry',
  '*': 't-relic', '&': 't-altar',
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const bar = (v, max, ch) => ch.repeat(Math.max(0, Math.round(10 * v / max))) +
  '-'.repeat(Math.max(0, 10 - Math.round(10 * v / max)));

function mapHtml(state) {
  const itemAt = new Map(state.items.filter((i) => !i.taken).map((i) => [i.x + ',' + i.y, i]));
  const beastAt = new Map(state.enemies.filter((e) => e.hp > 0).map((e) => [e.x + ',' + e.y, e]));
  let html = '';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const key = x + ',' + y;
      if (x === state.player.x && y === state.player.y) {
        html += '<span class="t-player">@</span>';
      } else if (beastAt.has(key)) {
        const e = beastAt.get(key);
        html += '<span class="' + (e.quest ? 't-beastq' : 't-beast') + '">' + e.glyph + '</span>';
      } else if (itemAt.has(key)) {
        const it = itemAt.get(key);
        html += '<span class="t-gear">' + ({ crampons: 'c', rope: 'o', lantern: 'L', ward: 'W' })[it.id] + '</span>';
      } else {
        const t = state.tiles[y][x];
        html += '<span class="' + (TILE_CLASS[t] ?? 't-grass') + '">' + esc(t) + '</span>';
      }
    }
    html += '\n';
  }
  return html;
}

function minimap(state) {
  const here = regionAt(state.player.x, state.player.y).n;
  let rows = '';
  for (let gy = 0; gy < 3; gy++) {
    let row = '';
    for (let gx = 0; gx < 3; gx++) {
      const r = REGIONS.find((q) => q.gx === gx && q.gy === gy);
      const mark = r.n === here ? '@' : r.n === 9 ? '!' : String(r.n);
      row += '<span class="mini' + (r.n === here ? ' mini-here' : '') + '">' + mark + '</span>';
      if (gx < 2) row += '<span class="mini-link">-</span>';
    }
    rows += '<div>' + row + '</div>';
  }
  return rows;
}

export function render(state, els) {
  const region = regionAt(state.player.x, state.player.y);
  els.map.innerHTML = mapHtml(state);
  const e = nearestBeast(state);
  let encounter = '';
  if (e && !state.over) {
    const f = forecast(state, e);
    encounter = '<div class="encounter"><div class="enc-title">ENCOUNTER: ' +
      esc(e.kind) + ' ' + e.glyph + ' HP ' + e.hp + '/' + e.maxHp +
      ' — it will <b>' + e.intent.toUpperCase() + '</b>' +
      (e.intent === 'charge' ? ' for ' + f.chargeDmg : '') + '</div>' +
      '<div class="enc-ground">You: ' + esc(groundNote(state, state.player)) +
      '<br>Beast: ' + esc(groundNote(state, e)) + '</div>' +
      f.lines.map((l, i) => '<button class="choice" data-action="' + (i + 1) + '">' + esc(l) + '</button>').join('') +
      '</div>';
  }
  els.panel.innerHTML =
    '<div class="p-row"><span>Seed <b>' + esc(state.seed) + '</b></span><span>Turn <b>' + state.turn + '</b></span></div>' +
    '<div class="p-region">Region ' + region.n + '/9 — ' + esc(region.name) + '</div>' +
    '<div class="p-quest">Quest: <b>' + esc(state.quest.title) + '</b>' +
    (state.quest.done ? ' <span class="done">DONE — get home to &gt;</span>' : '') + '</div>' +
    '<div class="p-clue">Clue: ' + esc(state.clue) + '</div>' +
    '<div class="p-bars">HP <span class="hp">' + bar(state.player.hp, state.player.maxHp, '#') + '</span> ' +
    Math.max(0, state.player.hp) + '/' + state.player.maxHp +
    '<br>Stamina <span class="st">' + bar(state.player.stamina, state.player.maxStamina, '=') + '</span> ' +
    state.player.stamina + '/' + state.player.maxStamina +
    ' &nbsp; Stones ' + state.stones + '</div>' +
    '<div class="p-gear">Gear carried:<div class="gear-grid">' +
    GEAR_ORDER.map((id) => '<span>' + esc(gearLine(state, id)) + '</span>').join('') + '</div></div>' +
    encounter +
    '<div class="p-controls">Move: arrows / WASD / vi-keys (hjkl yubn)<br>' +
    'Wait/rest: . or Space &nbsp; Encounter: 1-6 or click<br>' +
    'New run: N &nbsp; Restart seed: R</div>' +
    '<div class="p-mini"><div class="p-mini-title">The pass — 9 regions</div>' + minimap(state) + '</div>' +
    '<div class="p-log">' + state.log.slice(-2).map((l) => '<div>' + esc(l) + '</div>').join('') + '</div>';

  els.banner.textContent = state.banner ?? '';
  els.banner.style.display = state.banner ? 'block' : 'none';

  if (state.over) {
    els.outcome.style.display = 'flex';
    els.outcome.innerHTML = '<div class="outcome-card"><div class="outcome-title">' +
      (state.won ? 'THE MOUNTAIN LETS YOU GO' : 'THE MOUNTAIN KEEPS YOU') + '</div>' +
      '<div class="outcome-art">' + (state.won
        ? '   /\\      *\n  /  \\    @&gt;\n /____\\  home'
        : '   /\\ \n  /  \\   x\n /____\\  @ fell') + '</div>' +
      '<div>Outcome: <b>' + (state.won ? 'VICTORY' : 'DEATH') + '</b> — ' + esc(state.outcomeText) + '</div>' +
      '<div>Seed ' + esc(state.seed) + ' &nbsp; Turns ' + state.turn +
      ' &nbsp; Beasts driven off ' + state.kills + '</div>' +
      '<div>Quest: ' + esc(state.quest.title) + ' — ' + (state.quest.done ? 'completed' : 'unfinished') + '</div>' +
      '<div>Gear carried: ' + (state.gear.join(', ') || 'none') + '</div>' +
      '<button id="againBtn">New run (N)</button></div>';
    const btn = els.outcome.querySelector('#againBtn');
    if (btn) btn.addEventListener('click', () => state.onNewRun?.());
  } else {
    els.outcome.style.display = 'none';
  }
}
