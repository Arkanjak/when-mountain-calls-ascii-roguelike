// main.js — run state and turn flow: move the @, pick up gear, suffer or
// shrug off the danger gates, settle the seed's one quest, then cross the
// changed pass home. Death ends the run; so does reaching the gate with
// the quest done. Every turn, the beasts answer.

import { buildWorld, changeThePass, regionAt, BLOCKED } from './world.js';
import { GEAR } from './gear.js';
import { encounterAction, beastsTurn, tileAt } from './combat.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { applyShot } from './shots.js';

const els = {
  map: document.getElementById('map'),
  panel: document.getElementById('panel'),
  banner: document.getElementById('banner'),
  outcome: document.getElementById('outcome'),
  seedInput: document.getElementById('seedInput'),
};

let state;

function log(msg) { state.log.push(msg); }

export function newRun(seed) {
  const world = buildWorld(seed);
  state = {
    seed, tiles: world.tiles, quest: world.quest, clue: world.clue,
    items: world.items, enemies: world.enemies,
    player: { x: world.start.x, y: world.start.y, hp: 20, maxHp: 20, stamina: 10, maxStamina: 10 },
    gear: [], stones: 5, turn: 0, kills: 0, log: [], banner: '',
    over: false, won: false, outcomeText: '', passChanged: false,
    furthestRegion: 1, questDoneByCombat: false, braced: false,
    onNewRun: () => newRun(String(Math.floor(Math.random() * 90000) + 1000)),
  };
  log('The mountain calls. ' + state.quest.title + '.');
  log(state.clue);
  els.seedInput.value = seed;
  draw();
}

function draw() { render(state, els); }

function finish(won, text) {
  state.over = true;
  state.won = won;
  state.outcomeText = text;
  log(text);
}

function completeQuest(how) {
  if (state.quest.done) return;
  state.quest.done = true;
  log(how);
  changeThePass(state);
  state.banner = 'THE PASS HAS CHANGED — rockfall, flood and avalanche behind you. Get home to > !';
  log('The pass has changed! Rockfall R, flood ~ and avalanche ice = rewrite the way back.');
}

function endTurn() {
  state.turn++;
  if (state.questDoneByCombat && !state.quest.done) {
    completeQuest('The great beast is driven from the summit. Quest done!');
  }
  beastsTurn(state, log);
  if (state.player.hp <= 0 && !state.over) {
    finish(false, 'You died in Region ' + regionAt(state.player.x, state.player.y).n +
      ' after ' + state.turn + ' turns.');
  }
  draw();
}

function move(dx, dy) {
  if (state.over) return;
  const p = state.player;
  const nx = p.x + dx, ny = p.y + dy;
  const t = tileAt(state, nx, ny);
  const beast = state.enemies.find((e) => e.hp > 0 && e.x === nx && e.y === ny);
  if (beast) { // bumping a beast is a strike
    if (encounterAction(state, 1, log)) endTurn();
    return;
  }
  if (BLOCKED.has(t)) { log(t === 'R' ? 'Rockfall blocks the way — go around.' : 'Solid mountain.'); draw(); return; }
  if (t === 'v' && !state.gear.includes('rope')) {
    log('A chasm v yawns here. Without the climbing rope (Region 3) there is no crossing.');
    draw(); return;
  }
  p.x = nx; p.y = ny;
  const region = regionAt(nx, ny);
  if (region.n > state.furthestRegion) {
    state.furthestRegion = region.n;
    log('Region ' + region.n + '/9 — ' + region.name + '.');
    state.banner = '';
  } else if (!state.passChanged && state.furthestRegion >= 6 && region.n <= state.furthestRegion - 2) {
    changeThePass(state);
    state.banner = 'THE PASS HAS CHANGED — the way back is not the way you came.';
    log('The pass has changed behind you: rockfall, flood, avalanche ice.');
  }

  // Danger gates: gear turns a wound into a walk.
  if (t === '=' && !state.gear.includes('crampons')) {
    p.hp -= 2; log('You slip on the ice = (-2 HP). Crampons (Region 2) would bite.');
  } else if (t === '=' ) log('Crampons bite the ice. Sure footing.');
  if (t === ':' && !state.gear.includes('lantern')) {
    p.stamina = Math.max(0, p.stamina - 2);
    log('Darkness : drains you (-2 stamina). A lantern (Region 5) would hold it back.');
  }
  if (t === 'x' && !state.gear.includes('ward')) {
    p.hp -= 2; log('The curse x bites (-2 HP). A salt ward (Region 7) would silence it.');
  } else if (t === 'x') log('Your salt ward hums; the curse cannot bite.');
  if (t === 'v') { p.stamina = Math.max(0, p.stamina - 1); log('Rope over the chasm v. (-1 stamina)'); }
  if (t === '~') { p.stamina = Math.max(0, p.stamina - 1); log('Floodwater ~ soaks your boots. (-1 stamina)'); }
  if (t === '%') state.stones = Math.min(9, state.stones + 1);
  if (t === '!') { p.hp = Math.min(p.maxHp, p.hp + 4); state.tiles[ny][nx] = ','; log('Berries! +4 HP.'); }

  for (const item of state.items) {
    if (!item.taken && item.x === nx && item.y === ny) {
      item.taken = true;
      state.gear.push(item.id);
      log('You take the ' + GEAR[item.id].name + ' ' + GEAR[item.id].glyph + ' — ' + GEAR[item.id].gate + '.');
      state.banner = 'GEAR: ' + GEAR[item.id].name + ' — ' + GEAR[item.id].gate;
    }
  }
  if (state.quest.kind === 'relic' && nx === state.quest.x && ny === state.quest.y) {
    state.tiles[ny][nx] = '.';
    completeQuest('You lift the Star Relic *. It is warm as a held breath.');
  }
  if (state.quest.kind === 'curse' && nx === state.quest.x && ny === state.quest.y) {
    state.tiles[ny][nx] = '.';
    if (!state.gear.includes('ward')) { p.hp -= 4; log('The curse lashes out as it breaks (-4 HP, no ward).'); }
    completeQuest('You smash the curse altar &. The summit air clears.');
  }
  if (t === '>' && state.quest.done) {
    finish(true, 'You came home through the changed pass, quest settled.');
    draw(); return;
  }
  if (p.stamina <= 0) { p.hp -= 1; p.stamina = 3; log('Exhausted! (-1 HP, catch your breath)'); }
  endTurn();
}

function wait() {
  if (state.over) return;
  state.player.stamina = Math.min(state.player.maxStamina, state.player.stamina + 3);
  log('You rest a turn, watching the weather. (+3 stamina)');
  endTurn();
}

function action(n) {
  if (state.over) return;
  if (encounterAction(state, n, log)) endTurn();
  else draw();
}

bindInput({
  move, wait, action,
  newRun: () => newRun(String(Math.floor(Math.random() * 90000) + 1000)),
  restart: () => newRun(state.seed),
});
document.getElementById('seedBtn').addEventListener('click', () => newRun(els.seedInput.value.trim() || '7'));
document.getElementById('newBtn').addEventListener('click', () =>
  newRun(String(Math.floor(Math.random() * 90000) + 1000)));

const params = new URLSearchParams(location.search);
newRun(params.get('seed') || '7');
const shot = params.get('shot');
if (shot) { applyShot(state, shot, log); draw(); }
