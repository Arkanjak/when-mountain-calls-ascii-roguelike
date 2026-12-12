// gear.js — the four pieces of gear hidden in the pass. Each one opens a
// danger that would otherwise hurt or stop you, and each one is also a
// weapon in an encounter (action [5] Use gear), so what you carry changes
// how you fight, not just where you can walk.

export const GEAR = {
  crampons: {
    id: 'crampons', name: 'Crampons', glyph: 'c', region: 2,
    gate: 'ice = : walk it safely instead of slipping',
    fight: 'spiked kick: +2 damage, sure footing on ice',
  },
  rope: {
    id: 'rope', name: 'Climbing rope', glyph: 'o', region: 3,
    gate: 'chasm v : cross the void (impassable without it)',
    fight: 'snare: enemy is tied up and loses its next turn',
  },
  lantern: {
    id: 'lantern', name: 'Storm lantern', glyph: 'L', region: 5,
    gate: 'dark : : no stamina drain, beasts cannot hide',
    fight: 'flare: blind the beast, it flees or misses',
  },
  ward: {
    id: 'ward', name: 'Salt ward', glyph: 'W', region: 7,
    gate: 'curse x : the hex cannot bite you',
    fight: 'ward-pulse: shove every beast back and burn 2 HP',
  },
};

export const GEAR_ORDER = ['crampons', 'rope', 'lantern', 'ward'];

export function gearLine(state, id) {
  const g = GEAR[id];
  const held = state.gear.includes(id);
  return (held ? '[x] ' : '[ ] ') + g.glyph + ' ' + g.name +
    (held ? '' : '  (in R' + g.region + ')');
}
