// When the Mountain Calls — hand-in program (Node 22, standard library only).
//
// The game itself is plain static files under game/ (open game/index.html in a
// desktop browser; it plays offline and asks the network for nothing). This
// program only delivers the entry: it copies game/ and screenshots/ from
// beside this file into the output directory (/output in the grader, or
// MAKEFUN_OUTPUT_DIR when run locally) and writes dossier.json there with
// make.fun's vendored buildDossier, unchanged, under the gate's caps.
//
// Local check:  MAKEFUN_OUTPUT_DIR=out-test node main.ts
// The screenshots beside this file are real headless-Chrome renders of the
// game (cover first: 1-cover.jpg), taken from its ?shot= states.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the gate scorer applies; text_max_bytes is the one that shapes
// the dossier bytes, the rest make buildDossier refuse what the gate would.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(output, { recursive: true });
cpSync(join(root, 'game'), join(output, 'game'), { recursive: true });
mkdirSync(join(output, 'screenshots'), { recursive: true });
if (existsSync(join(root, 'screenshots'))) {
  cpSync(join(root, 'screenshots'), join(output, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(output, 'dossier.json'), buildDossier(output, caps));
  console.log('When the Mountain Calls: dossier.json written to ' + output);
} catch (err) {
  console.error('main.ts: no dossier.json written: ' + (err instanceof Error ? err.message : String(err)));
  process.exitCode = 1;
}
