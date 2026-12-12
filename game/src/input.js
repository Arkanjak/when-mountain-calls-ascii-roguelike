// input.js — keyboard turns: arrows, WASD and vi-keys move the @ one
// tile per turn; 1-6 answer an encounter; . waits; N/R start over.

const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1],
};

export function bindInput(handlers) {
  window.addEventListener('keydown', (ev) => {
    const key = ev.key;
    if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
    if (MOVES[key] && !(key === 'n' && ev.shiftKey)) {
      ev.preventDefault();
      handlers.move(MOVES[key][0], MOVES[key][1]);
    } else if (key === '.' || key === ' ') {
      ev.preventDefault();
      handlers.wait();
    } else if (key >= '1' && key <= '6') {
      handlers.action(Number(key));
    } else if (key === 'N') {
      handlers.newRun();
    } else if (key === 'R') {
      handlers.restart();
    }
  });
  document.addEventListener('click', (ev) => {
    const btn = ev.target.closest?.('[data-action]');
    if (btn) handlers.action(Number(btn.dataset.action));
  });
}
