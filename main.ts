// The Last Lamp of Pulau Sarang — entry harvester.
//
// The game itself lives in game/: index.html and six ES modules that paint the harbour with their
// own brush, so a desktop browser opens the page offline with no build step, no library and no
// request off the machine. This file's whole job is to hand that game in.
//
// A run does two things and nothing else:
//   1. mirror game/ and screenshots/ beside this file into the output directory,
//   2. read the mirrored tree back and write dossier.json, the judge's summary, from it.
//
// The mirror is deliberate rather than clever: the dossier is built from what actually landed on
// disk after copying, so a file the copy dropped cannot be described in the dossier as if it were
// there.
//
// Run it from the kit directory (inside the grader /output is the directory; elsewhere set
// MAKEFUN_OUTPUT_DIR to stand in for it):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Play it without handing it in:
//   node serve.ts     # then open http://localhost:8080

import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { DossierError, buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

/** Where this file sits: the repository root, the game and the screenshots beside it. */
const ROOT = fileURLToPath(new URL('.', import.meta.url));

/** The directory this run hands in: /output under the grader, whatever MAKEFUN_OUTPUT_DIR names elsewhere. */
const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/**
 * The scorer's own numbers for this competition, as its gate states them. text_max_bytes caps the
 * dossier's prose; the rest describe the game and the shots so a tree the scorer would reject is
 * rejected here first, where the reasons can be read, instead of after a submit costs a round trip.
 */
const GATE: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Mirror one directory tree into the output, one plain file at a time, and say how many landed. */
function mirror(from: string, to: string): number {
  mkdirSync(to, { recursive: true });
  let landed = 0;
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const source = join(from, entry.name);
    const target = join(to, entry.name);
    if (entry.isDirectory()) {
      landed += mirror(source, target);
    } else if (entry.isFile()) {
      copyFileSync(source, target);
      landed += 1;
    }
    // Anything else (a link, a socket) is not part of a static game and is left behind on purpose:
    // the dossier walk below refuses it by name if it ever reaches the output some other way.
  }
  return landed;
}

/** Every reason the tree at `dir` cannot be handed in, measured here, ahead of buildDossier's first stop. */
function shortfalls(dir: string): string[] {
  const problems: string[] = [];
  const show = (n: number): string => n.toLocaleString('en-US');

  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');

  if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) {
    problems.push('game/ is not there: the page and its modules belong in game/, its index.html at the root of it');
  }
  if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) {
    problems.push('screenshots/ is not there: it holds the entry\'s 3 or 4 images, the first by name the cover');
  }

  // game/: every file and directory counts toward the caps, as the scorer counts them.
  if (existsSync(gameDir) && statSync(gameDir).isDirectory()) {
    let files = 0;
    let directories = 0;
    let bytes = 0;
    let hasIndex = false;
    const walk = (at: string, depth: number): void => {
      for (const entry of readdirSync(at, { withFileTypes: true })) {
        const path = join(at, entry.name);
        if (entry.isDirectory()) {
          directories += 1;
          walk(path, depth + 1);
        } else if (entry.isFile()) {
          files += 1;
          bytes += statSync(path).size;
          if (depth === 0 && entry.name === 'index.html') hasIndex = true;
        } else {
          problems.push(`game/ holds something that is neither a file nor a directory: ${path.slice(dir.length + 1)}`);
        }
      }
    };
    walk(gameDir, 0);
    const entries = files + directories;
    if (entries > GATE.game_max_files!) {
      problems.push(`game/ comes to ${show(entries)} files and directories (the gate takes ${show(GATE.game_max_files!)})`);
    }
    if (bytes > GATE.game_max_bytes!) {
      problems.push(`game/'s files come to ${show(bytes)} bytes (the gate takes ${show(GATE.game_max_bytes!)})`);
    }
    if (!hasIndex) problems.push('game/index.html is missing: it is the page a browser opens');
  }

  // screenshots/: plain files, named for a filesystem, PNG or JPEG by their first bytes, each inside its size cap.
  if (existsSync(shotsDir) && statSync(shotsDir).isDirectory()) {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
    const most = GATE.screenshots!.max;
    const biggest = GATE.screenshots!.max_bytes;
    if (shots.length === 0) problems.push('screenshots/ holds no image at all');
    if (shots.length > most) problems.push(`screenshots/ holds ${show(shots.length)} images (the gate takes ${show(most)}): ${shots.join(', ')}`);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`screenshots/${name}: a name is letters, digits and . _ -, and does not start with . or -`);
      }
      const size = statSync(path).size;
      if (size > biggest) problems.push(`screenshots/${name} is ${show(size)} bytes (the gate takes ${show(biggest)})`);
    }
  }

  return problems;
}

// ---- the run

mkdirSync(OUT, { recursive: true });

const gameFiles = mirror(join(ROOT, 'game'), join(OUT, 'game'));
const shotFiles = existsSync(join(ROOT, 'screenshots'))
  ? mirror(join(ROOT, 'screenshots'), join(OUT, 'screenshots'))
  : (mkdirSync(join(OUT, 'screenshots'), { recursive: true }), 0);

try {
  writeFileSync(join(OUT, 'dossier.json'), buildDossier(OUT, GATE));
  console.log(`handed in: ${gameFiles} file(s) in game/, ${shotFiles} screenshot(s), dossier.json written to ${OUT}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at the first refusal it meets. Every shortfall measured above is printed with
  // it, so one run tells you everything to fix, not just the first thing.
  const reasons = shortfalls(OUT);
  console.error(`no dossier.json written: buildDossier refused this entry at ${String(err.message)}`);
  if (reasons.length === 0) {
    console.error('  no other shortfall measured here: the refusal above is the whole of it');
  } else {
    console.error(`  ${reasons.length} shortfall(s) measured in ${OUT}:`);
    for (const line of reasons) console.error(`  - ${line}`);
  }
  process.exitCode = 1;
}
