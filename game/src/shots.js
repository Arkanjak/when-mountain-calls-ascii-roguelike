// shots.js — deterministic screenshot setups (?shot=start|encounter|
// return|end). Each one puts the real game state into a moment worth
// showing — mid-pass encounter, the tactical choice up close, the changed
// pass on the way home, the run's outcome — then the normal renderer
// draws it. No mock screens: these are states a player can reach.

import { REGIONS, centerOf, changeThePass } from './world.js';

function place(state, region, dx, dy) {
  const c = centerOf(REGIONS[region - 1]);
  state.player.x = c.x + dx;
  state.player.y = c.y + dy;
  return c;
}
function give(state, ids) {
  state.gear = [...ids];
  for (const item of state.items) if (ids.includes(item.id)) item.taken = true;
}
function beastNear(state, region, dx, dy, intent) {
  const c = centerOf(REGIONS[region - 1]);
  const e = state.enemies.find((q) => !q.quest && q.hp > 0);
  e.x = c.x + dx; e.y = c.y + dy; e.intent = intent; e.stunned = 0;
  return e;
}

export function applyShot(state, shot, log) {
  if (shot === 'start') {
    // Cover: Wind Col, high ground, wolf on scree about to charge.
    place(state, 5, -1, 0);
    state.tiles[state.player.y][state.player.x] = '+';
    state.tiles[state.player.y][state.player.x + 1] = '%';
    state.tiles[state.player.y][state.player.x + 2] = '%';
    const e = beastNear(state, 5, 0, 0, 'charge');
    e.kind = 'wolf'; e.glyph = 'w'; e.hp = 7; e.maxHp = 7;
    give(state, ['crampons', 'rope', 'lantern']);
    state.player.hp = 17; state.player.stamina = 8; state.turn = 84; state.stones = 4;
    state.furthestRegion = 5;
    log('Region 5/9 — Wind Col. Wolf on the scree %.');
    log('It will CHARGE — shove, brace, or strike first?');
  } else if (shot === 'encounter') {
    // The choice up close: ice, a lynx bracing, every answer priced.
    place(state, 4, -1, -1);
    state.tiles[state.player.y][state.player.x] = '+';
    state.tiles[state.player.y + 1][state.player.x + 1] = '/';
    state.tiles[state.player.y + 2][state.player.x + 2] = '/';
    const e = beastNear(state, 4, 0, 0, 'brace');
    e.kind = 'lynx'; e.glyph = 'l'; e.hp = 6; e.maxHp = 6; e.dmg = 4;
    give(state, ['crampons', 'rope']);
    state.player.hp = 14; state.player.stamina = 6; state.turn = 57; state.stones = 3;
    state.furthestRegion = 4;
    log('Region 4/9 — Icefall. The lynx braces on the narrow ledge /.');
    log('Striking a braced beast wastes half — shove, stone or snare?');
  } else if (shot === 'return') {
    // Quest done, pass changed, flood and rockfall on the way home.
    give(state, ['crampons', 'rope', 'lantern', 'ward']);
    state.quest.done = true;
    changeThePass(state);
    place(state, 3, 0, 0);
    state.player.hp = 12; state.player.stamina = 7; state.turn = 163; state.kills = 3;
    state.furthestRegion = 9;
    state.banner = 'THE PASS HAS CHANGED — rockfall, flood and avalanche behind you. Get home to > !';
    log('Quest done. The pass has changed: rockfall R, flood ~, avalanche ice =.');
    log('Region 3/9 — Goat Ledge, heading home. The rope still crosses the chasm v.');
  } else if (shot === 'end') {
    give(state, ['crampons', 'rope', 'lantern', 'ward']);
    state.quest.done = true;
    changeThePass(state);
    place(state, 1, 0, 0);
    state.player.hp = 9; state.turn = 211; state.kills = 4; state.furthestRegion = 9;
    state.over = true;
    state.won = true;
    state.outcomeText = 'You came home through the changed pass, quest settled.';
    log(state.outcomeText);
  }
}
