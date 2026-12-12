// The Drowned Atlas — entry program (Node 22, standard library only).
//
// The game itself is the static site under game/ (open game/index.html
// in a desktop browser; it plays offline with keyboard and mouse).
// This program hands the entry in: it copies game/ and screenshots/
// beside this file into the output directory and writes dossier.json
// there with the vendored make.fun library, exactly as the kit asks.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it:    node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps: 4 screenshots of at most 256 KiB, a game of at most
// 993 entries and 48 MiB, paths of at most 1000 bytes, and a dossier
// text of at most 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handInTheAtlas(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  const shotsDir = join(repoRoot, 'screenshots');
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });
  }
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`dossier refused: ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
  console.log('The Drowned Atlas handed in: game/, screenshots/ and dossier.json are in the output.');
  console.log('Six realms, one cartographer, every beacon relit.');
}

handInTheAtlas();
