// RANSOM NOTE — packager for the make.fun word-game bounty.
//
// The finished game lives in ./game (plain static files a desktop
// browser loads offline: game/index.html plus its ES modules, no
// library, no network request) and the renders live in ./screenshots.
// This program copies both into the hand-in directory and asks the
// vendored make.fun library to build dossier.json, the summary the
// judge reads.
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Without MAKEFUN_OUTPUT_DIR the output goes to /output, where the
// grader expects it. Node 22, standard library only — nothing here
// needs a dependency, and nothing here touches the game itself.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const entryRoot = fileURLToPath(new URL('.', import.meta.url));
const outputRoot = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps the scorer enforces (from the kit's reference/gate.json):
// a 160 KiB text budget, at most 4 screenshots of 256 KiB each, and a
// game tree of at most 993 entries / 48 MiB with no path over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputRoot, { recursive: true });
cpSync(join(entryRoot, 'game'), join(outputRoot, 'game'), { recursive: true });
mkdirSync(join(outputRoot, 'screenshots'), { recursive: true });
if (existsSync(join(entryRoot, 'screenshots'))) {
  cpSync(join(entryRoot, 'screenshots'), join(outputRoot, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outputRoot, 'dossier.json'), buildDossier(outputRoot, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at the first thing it refuses, so rescan the
  // whole hand-in ourselves and print every refusal before giving up.
  // A local run is where this is read — the grader only keeps the output.
  console.error(fullRefusalReport(outputRoot, caps, err));
  process.exitCode = 1;
}

// ---- refusal scan: every reason buildDossier could refuse, listed ----

function pretty(n: number): string {
  return n.toLocaleString('en-US');
}

function isDirectory(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

type TreeWalk = {
  files: { rel: string; bytes: number }[];
  dirs: string[];
  strange: string[];
  entryCount: number;
  overlong: string[];
};

// Walk a directory tree the way the dossier builder does, collecting
// the plain files, the directories, and anything that is neither.
// Paths longer than maxPathBytes are reported separately, since the
// cap is a property of the hand-in, not of the walk itself.
function walk(root: string, maxPathBytes: number): TreeWalk {
  const files: { rel: string; bytes: number }[] = [];
  const dirs: string[] = [];
  const strange: string[] = [];
  const overlong: string[] = [];
  let entryCount = 0;
  const queue = [''];
  while (queue.length > 0) {
    const rel = queue.pop()!;
    let listing;
    try {
      listing = readdirSync(rel === '' ? root : join(root, rel), { withFileTypes: true });
    } catch {
      strange.push(`${rel === '' ? '' : `${rel}/`}(unreadable directory)`);
      continue;
    }
    for (const item of listing) {
      const relPath = rel === '' ? item.name : `${rel}/${item.name}`;
      entryCount += 1;
      if (Buffer.byteLength(relPath) > maxPathBytes) overlong.push(relPath);
      const info = lstatSync(join(root, relPath));
      if (info.isDirectory()) {
        dirs.push(relPath);
        queue.push(relPath);
      } else if (info.isFile()) {
        files.push({ rel: relPath, bytes: info.size });
      } else {
        strange.push(relPath);
      }
    }
  }
  return { files, dirs, strange, entryCount, overlong };
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function headBytes(path: string, count: number): Buffer {
  const buf = Buffer.alloc(count);
  const fd = openSync(path, 'r');
  try {
    readSync(fd, buf, 0, count, 0);
  } finally {
    closeSync(fd);
  }
  return buf;
}

function checkGame(handIn: string, lines: string[]): void {
  const gameDir = join(handIn, 'game');
  if (!isDirectory(gameDir)) {
    lines.push('dossier: game/ is missing or not a directory — it holds the static game files, index.html at its root');
    return;
  }
  const maxPath = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
  const tree = walk(gameDir, maxPath);
  for (const p of tree.overlong.slice(0, 5)) {
    lines.push(`dossier cap: game/${p} is a path of ${pretty(Buffer.byteLength(p))} bytes (max ${pretty(maxPath)})`);
  }
  if (tree.overlong.length > 5) {
    lines.push(`dossier cap: ... and ${pretty(tree.overlong.length - 5)} more paths under game/ over ${pretty(maxPath)} bytes`);
  }
  for (const p of tree.strange) {
    lines.push(`dossier: game/${p} is a link or special file — game/ holds plain files and directories only`);
  }
  const maxFiles = caps.game_max_files ?? Infinity;
  if (tree.entryCount > maxFiles) {
    const biggest = [...tree.files]
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 3)
      .map((f) => `game/${f.rel} (${pretty(f.bytes)} bytes)`)
      .join(', ');
    lines.push(`dossier cap: game/ has ${pretty(tree.entryCount)} files and directories (max ${pretty(maxFiles)}); the largest files: ${biggest}`);
  }
  const totalBytes = tree.files.reduce((sum, f) => sum + f.bytes, 0);
  const maxBytes = caps.game_max_bytes ?? Infinity;
  if (totalBytes > maxBytes) {
    lines.push(`dossier cap: game/'s files come to ${pretty(totalBytes)} bytes (max ${pretty(maxBytes)})`);
  }
  const index = tree.files.find((f) => f.rel === 'index.html');
  if (tree.dirs.includes('index.html')) {
    lines.push('dossier: game/index.html is a directory, not the page');
  } else if (index === undefined) {
    lines.push('dossier: game/index.html is missing — the page a browser opens, at game/ root');
  } else if (index.bytes > INDEX_HTML_MAX_BYTES) {
    lines.push(`dossier cap: game/index.html is ${pretty(index.bytes)} bytes (max ${pretty(INDEX_HTML_MAX_BYTES)})`);
  }
}

function checkScreenshots(handIn: string, lines: string[]): void {
  const shotsDir = join(handIn, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDirectory(shotsDir)) {
    lines.push('dossier: screenshots/ is missing or not a directory — it holds the game screenshots, the first by name is the cover');
    return;
  }
  let names: string[];
  try {
    names = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch {
    lines.push('dossier: screenshots/ cannot be read');
    return;
  }
  if (names.length === 0) {
    lines.push('dossier: screenshots/ holds no image — the first by name is the cover');
  }
  if (names.length > maxShots) {
    lines.push(`dossier cap: screenshots/ has ${pretty(names.length)} files (max ${pretty(maxShots)}): ${names.join(', ')}`);
  }
  for (const name of names) {
    const path = join(shotsDir, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      lines.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    const bytes = statSync(path).size;
    if (bytes > maxShotBytes) {
      lines.push(`dossier cap: screenshots/${name} is ${pretty(bytes)} bytes (max ${pretty(maxShotBytes)})`);
    }
    const head = headBytes(path, 8);
    const isPng = head.equals(PNG_SIGNATURE);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) {
      lines.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG — screenshots/ holds only images`);
    }
  }
}

// Gather every refusal in the hand-in, then append buildDossier's own words.
function fullRefusalReport(handIn: string, caps: DossierCaps, err: Error): string {
  const lines: string[] = [];
  try {
    checkGame(handIn, lines);
    checkScreenshots(handIn, lines);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below
    // still name what it refused.
    lines.length = 0;
  }
  if (lines.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${lines.length === 1 ? '1 reason' : `${lines.length} reasons`}):`,
    ...lines.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
