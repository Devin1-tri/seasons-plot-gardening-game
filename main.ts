// Season's Plot — entry hand-off program (Node 22, standard library only).
//
// The game is this repository's game/ directory: plain static files, no build step, no network
// request, opened from game/index.html in a desktop browser. This program does the hand-off the
// bounty asks for: it copies game/ and screenshots/ beside it into /output, then writes
// /output/dossier.json with the kit's own buildDossier, so the dossier the judge reads is exactly
// what the library produces from the same files.
//
// Run it locally with MAKEFUN_OUTPUT_DIR standing in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it locally with:
//   node serve.ts   then open http://localhost:8080
//
// Where the game lives, in game/src/:
//   config.js  every tuning number and colour, in one place
//   world.js   the simulation: beds, crops, water, soil, the day clock, the four seasons
//   crops.js   the crop art, one drawing per growth stage
//   render.js  the frame: sky, beds, the gardener and the can, the panels, the season calendar
//   input.js   the keyboard and mouse verbs
//   shots.js   the scenes the three screenshots are captured from
//   main.js    the fixed-step loop tying the rest together

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

/** This repository's root, and the directory the grader's /output stands for. */
const repo = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GAME_DIR = 'game';
const SHOTS_DIR = 'screenshots';

/**
 * The caps this competition's scorer applies. Only text_max_bytes changes the dossier's bytes; the
 * rest make this program refuse the same entries the scorer would: more than four screenshots, one
 * over 256 KiB, more than 993 entries under game/, 48 MiB of game files, or a path over 1000 bytes.
 */
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  const gameSrc = join(repo, GAME_DIR);
  if (!existsSync(gameSrc)) {
    console.error(`no ${GAME_DIR}/ beside main.ts: the game is static files in a ${GAME_DIR}/ directory`);
    process.exitCode = 1;
    return;
  }

  // Rebuild the hand-off tree from scratch each run so a stale file from an earlier build cannot
  // ride along into the dossier the judge reads.
  rmSync(join(out, GAME_DIR), { recursive: true, force: true });
  rmSync(join(out, SHOTS_DIR), { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  cpSync(gameSrc, join(out, GAME_DIR), { recursive: true });

  const shots = join(repo, SHOTS_DIR);
  if (existsSync(shots)) cpSync(shots, join(out, SHOTS_DIR), { recursive: true });
  else console.warn(`no ${SHOTS_DIR}/ beside main.ts: the entry needs 3 or 4 screenshots of the game`);

  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    // buildDossier stops at its first refusal. The grader withholds a run's output, so this local
    // run is where the reason is readable before submitting.
    console.error(`dossier refused (no dossier.json written): ${err.message}`);
    process.exitCode = 1;
    return;
  }

  console.log(`wrote ${join(out, 'dossier.json')}`);
  console.log(`limits: index.html ${INDEX_HTML_MAX_BYTES} bytes, a path under ${GAME_PATH_MAX_BYTES} bytes, the dossier ${DOSSIER_MAX_BYTES} bytes`);
}

handIn();
