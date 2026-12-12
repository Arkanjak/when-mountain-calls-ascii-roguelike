// combat.js — the ordinary encounter, the heart of the game. Every beast
// telegraphs its next move (charge / brace / flee / stalk), the ground
// matters (high ground, scree, ice, ledge), and six actions answer it
// differently: strike, shove into a hazard, brace, throw a stone, use
// the gear you carry, or retreat. The forecast says what each choice
// buys, so the decision — not luck — decides how the fight ends.

import { HAZARDS, BLOCKED, TILE_INFO } from './world.js';

export const INTENTS = ['charge', 'brace', 'flee', 'stalk'];
export const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
export const tileAt = (state, x, y) => state.tiles[y]?.[x] ?? '^';

export function nearestBeast(state) {
  let best = null;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const d = dist(state.player, e);
    if (d <= 3 && (!best || d < best.d)) best = { e, d };
  }
  return best?.e ?? null;
}

// What the ground under a fighter is worth, in words and numbers.
export function groundNote(state, who) {
  const t = tileAt(state, who.x, who.y);
  if (t === '+') return 'high ground + (strike +1)';
  if (t === '%') return 'scree % (shove = 3 dmg + stun)';
  if (t === '/') return 'narrow ledge / (shove = 5 dmg fall)';
  if (t === '=') return 'ice = (shove = slide + stun)';
  if (t === 'v') return 'chasm edge v';
  return TILE_INFO[t] ?? t;
}

export function forecast(state, e) {
  const p = state.player;
  const shoveTile = tileAt(state, e.x + Math.sign(e.x - p.x), e.y + Math.sign(e.y - p.y));
  const shoveDmg = 1 + (HAZARDS[shoveTile] ?? 0);
  const strikeDmg = 3 + (tileAt(state, p.x, p.y) === '+' ? 1 : 0) +
    (state.gear.includes('crampons') && tileAt(state, p.x, p.y) === '=' ? 1 : 0);
  const chargeDmg = e.dmg + 1;
  const gearName = state.gear.includes('lantern') ? 'lantern flare: blind + flee'
    : state.gear.includes('rope') ? 'rope snare: it loses a turn'
    : state.gear.includes('ward') ? 'ward-pulse: push back + 2 dmg'
    : state.gear.includes('crampons') ? 'spiked kick: 5 dmg'
    : 'no gear yet — bare hands, 1 dmg';
  return {
    strikeDmg, shoveDmg, shoveTile, chargeDmg, gearName,
    lines: [
      '[1] Strike ' + strikeDmg + ' dmg' + (e.intent === 'brace' ? ' (halved: it braces!)' : '') +
        (e.intent === 'charge' ? ', eat charge ' + chargeDmg : ''),
      '[2] Shove -> ' + shoveTile + ' ' + shoveDmg + ' dmg' +
        (HAZARDS[shoveTile] ? ' + stun, no charge' : ' (plain ground)'),
      '[3] Brace: charge ' + chargeDmg + '->' + Math.ceil(chargeDmg / 2) + ', +3 stamina',
      '[4] Throw stone (' + state.stones + '): 2 dmg + knockback',
      '[5] Gear: ' + gearName,
      '[6] Retreat: step away, may follow',
    ],
  };
}

function hurtBeast(state, e, dmg, why, log) {
  e.hp -= dmg;
  log('You ' + why + ' the ' + e.kind + ' for ' + dmg + ' (HP ' + Math.max(0, e.hp) + '/' + e.maxHp + ').');
  if (e.hp <= 0) {
    log('The ' + e.kind + ' is driven off the pass!');
    state.kills++;
    if (e.quest) state.questDoneByCombat = true;
  }
}

// Resolve one encounter action. Returns true if the turn was spent.
export function encounterAction(state, n, log) {
  const e = nearestBeast(state);
  const p = state.player;
  if (!e) { log('No beast close enough.'); return false; }
  const f = forecast(state, e);
  let braced = false;

  if (n === 1) {
    if (dist(p, e) > 1) { log('Too far to strike — close in or throw a stone.'); return false; }
    let dmg = f.strikeDmg;
    if (e.intent === 'brace') dmg = Math.ceil(dmg / 2);
    if (e.intent === 'flee') dmg += 2;
    hurtBeast(state, e, dmg, 'strike', log);
  } else if (n === 2) {
    if (dist(p, e) > 1) { log('Too far to shove.'); return false; }
    const dx = Math.sign(e.x - p.x), dy = Math.sign(e.y - p.y);
    const nx = e.x + dx, ny = e.y + dy;
    const t = tileAt(state, nx, ny);
    if (!BLOCKED.has(t) && t !== 'v') { e.x = nx; e.y = ny; }
    if (HAZARDS[t]) e.stunned = 1;
    hurtBeast(state, e, f.shoveDmg, 'shove it onto ' + t + ' —', log);
    if (e.hp > 0 && HAZARDS[t]) log('It scrambles in the ' + (TILE_INFO[t] ?? t) + ': stunned, no charge!');
  } else if (n === 3) {
    braced = true;
    p.stamina = Math.min(p.maxStamina, p.stamina + 3);
    log('You brace behind your pack, breathing slow. (+3 stamina)');
  } else if (n === 4) {
    if (state.stones <= 0) { log('No stones left — scree % has more.'); return false; }
    state.stones--;
    const dx = Math.sign(e.x - p.x), dy = Math.sign(e.y - p.y);
    const t = tileAt(state, e.x + dx, e.y + dy);
    if (!BLOCKED.has(t) && t !== 'v') { e.x += dx; e.y += dy; }
    hurtBeast(state, e, 2, 'crack with a thrown stone —', log);
  } else if (n === 5) {
    if (state.gear.includes('lantern')) {
      hurtBeast(state, e, 1, 'flare the lantern at', log);
      e.intent = 'flee'; e.stunned = 1;
      log('Blinded! It will flee next turn.');
    } else if (state.gear.includes('rope')) {
      e.stunned = 2;
      log('Your rope snares its legs — it loses two turns. Strike now!');
    } else if (state.gear.includes('ward')) {
      const dx = Math.sign(e.x - p.x), dy = Math.sign(e.y - p.y);
      if (!BLOCKED.has(tileAt(state, e.x + dx, e.y + dy))) { e.x += dx; e.y += dy; }
      hurtBeast(state, e, 2, 'pulse the salt ward at', log);
    } else if (state.gear.includes('crampons')) {
      hurtBeast(state, e, 5, 'spiked-kick', log);
    } else {
      hurtBeast(state, e, 1, 'wave bare hands at', log);
    }
  } else if (n === 6) {
    const dx = Math.sign(p.x - e.x), dy = Math.sign(p.y - e.y);
    const nx = p.x + dx, ny = p.y + dy;
    if (!BLOCKED.has(tileAt(state, nx, ny)) && tileAt(state, nx, ny) !== 'v') {
      p.x = nx; p.y = ny;
      log('You retreat a step, eyes on the ' + e.kind + '.');
    } else log('No room to retreat!');
  } else return false;

  state.braced = braced;
  return true;
}

// Beasts act after you: telegraphed intent first, then movement.
export function beastsTurn(state, log) {
  const p = state.player;
  for (const e of state.enemies) {
    if (e.hp <= 0 || state.over) continue;
    const d = dist(p, e);
    if (d > 6) continue;
    if (e.stunned > 0) { e.stunned--; e.intent = 'stalk'; continue; }
    if (e.intent === 'charge' && d <= 2) {
      let dmg = e.dmg + 1;
      if (state.braced) dmg = Math.ceil(dmg / 2);
      if (tileAt(state, p.x, p.y) === '+') dmg = Math.max(1, dmg - 1);
      p.hp -= dmg;
      log('The ' + e.kind + ' CHARGES for ' + dmg + (state.braced ? ' (braced!)' : '') + '. HP ' + Math.max(0, p.hp) + '.');
      e.intent = 'stalk';
    } else if (e.intent === 'flee') {
      const nx = e.x + Math.sign(e.x - p.x), ny = e.y + Math.sign(e.y - p.y);
      if (!BLOCKED.has(tileAt(state, nx, ny)) && tileAt(state, nx, ny) !== 'v') { e.x = nx; e.y = ny; }
      e.intent = 'stalk';
    } else if (d === 1 && e.intent !== 'brace') {
      let dmg = e.dmg;
      if (state.braced) dmg = Math.ceil(dmg / 2);
      p.hp -= dmg;
      log('The ' + e.kind + ' bites for ' + dmg + '. HP ' + Math.max(0, p.hp) + '.');
      e.intent = INTENTS[(state.turn + e.id) % INTENTS.length];
    } else if (d > 1) {
      const nx = e.x + Math.sign(p.x - e.x), ny = e.y + Math.sign(p.y - e.y);
      const t = tileAt(state, nx, ny);
      if (!BLOCKED.has(t) && t !== 'v' && !(nx === p.x && ny === p.y)) { e.x = nx; e.y = ny; }
      e.intent = INTENTS[(state.turn + e.id) % INTENTS.length];
    } else {
      e.intent = INTENTS[(state.turn + e.id + 1) % INTENTS.length];
    }
  }
  state.braced = false;
}
