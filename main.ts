// BLENDSMITH — packager for the make.fun word-game bounty.
//
// Takes the finished game in ./game and the renders in ./screenshots,
// copies both into the hand-in directory, and asks the vendored
// make.fun library to build dossier.json, the summary the judge reads.
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Without MAKEFUN_OUTPUT_DIR the output goes to /output, which is where
// the grader expects it. Node 22, standard library only — nothing here
// needs a dependency, and nothing here touches the game itself.

import { cpSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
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

const entryDir = fileURLToPath(new URL('.', import.meta.url));
const handInDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces (from the kit's reference/gate.json):
// a 160 KiB text budget, at most 4 screenshots of 256 KiB each, and a
// game tree of at most 993 entries / 48 MiB with no path over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(handInDir, { recursive: true });
cpSync(join(entryDir, 'game'), join(handInDir, 'game'), { recursive: true });
mkdirSync(join(handInDir, 'screenshots'), { recursive: true });
if (existsSync(join(entryDir, 'screenshots'))) {
  cpSync(join(entryDir, 'screenshots'), join(handInDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(handInDir, 'dossier.json'), buildDossier(handInDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at the first thing it refuses, so rescan the whole
  // hand-in ourselves and print every refusal before giving up. A local
  // run is where this is read — the grader only keeps the output.
  console.error(refusalSummary(handInDir, caps, err));
  process.exitCode = 1;
}

// ---- refusal scan: every reason buildDossier could refuse, listed ----

function fmt(n: number): string {
  return n.toLocaleString('en-US');
}

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

// Walk a directory tree the way the dossier builder does, collecting the
// plain files, directories, and anything that is neither. Paths longer
// than maxPathBytes are reported separately, since the cap is a property
// of the hand-in, not of the walk itself.
function walkTree(root: string, maxPathBytes: number): {
  files: { rel: string; bytes: number }[];
  dirs: string[];
  odd: string[];
  entries: number;
  tooLong: string[];
} {
  const files: { rel: string; bytes: number }[] = [];
  const dirs: string[] = [];
  const odd: string[] = [];
  const tooLong: string[] = [];
  let entries = 0;
  const pending = [''];
  while (pending.length > 0) {
    const rel = pending.pop()!;
    let listing;
    try {
      listing = readdirSync(rel === '' ? root : join(root, rel), { withFileTypes: true });
    } catch {
      odd.push(`${rel === '' ? '' : `${rel}/`}(unreadable directory)`);
      continue;
    }
    for (const entry of listing) {
      const relPath = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries += 1;
      if (Buffer.byteLength(relPath) > maxPathBytes) tooLong.push(relPath);
      const st = lstatSync(join(root, relPath));
      if (st.isDirectory()) {
        dirs.push(relPath);
        pending.push(relPath);
      } else if (st.isFile()) {
        files.push({ rel: relPath, bytes: st.size });
      } else {
        odd.push(relPath);
      }
    }
  }
  return { files, dirs, odd, entries, tooLong };
}

function firstBytes(path: string, count: number): Buffer {
  const buf = Buffer.alloc(count);
  const fd = openSync(path, 'r');
  try {
    readSync(fd, buf, 0, count, 0);
  } finally {
    closeSync(fd);
  }
  return buf;
}

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function scanGame(dir: string, caps: DossierCaps, notes: string[]): void {
  const gameDir = join(dir, 'game');
  if (!isDir(gameDir)) {
    notes.push('dossier: game/ is missing or not a directory — it holds the static game files, index.html at its root');
    return;
  }
  const tree = walkTree(gameDir, caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES);
  const maxPathBytes = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
  for (const p of tree.tooLong.slice(0, 5)) {
    notes.push(`dossier cap: game/${p} is a path of ${fmt(Buffer.byteLength(p))} bytes (max ${fmt(maxPathBytes)})`);
  }
  if (tree.tooLong.length > 5) {
    notes.push(`dossier cap: ... and ${fmt(tree.tooLong.length - 5)} more paths under game/ over ${fmt(maxPathBytes)} bytes`);
  }
  for (const p of tree.odd) {
    notes.push(`dossier: game/${p} is a link or special file — game/ holds plain files and directories only`);
  }
  const maxFiles = caps.game_max_files ?? Infinity;
  if (tree.entries > maxFiles) {
    const biggest = tree.files
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 3)
      .map((f) => `game/${f.rel} (${fmt(f.bytes)} bytes)`)
      .join(', ');
    notes.push(`dossier cap: game/ has ${fmt(tree.entries)} files and directories (max ${fmt(maxFiles)}); the largest files: ${biggest}`);
  }
  const totalBytes = tree.files.reduce((sum, f) => sum + f.bytes, 0);
  const maxBytes = caps.game_max_bytes ?? Infinity;
  if (totalBytes > maxBytes) {
    notes.push(`dossier cap: game/'s files come to ${fmt(totalBytes)} bytes (max ${fmt(maxBytes)})`);
  }
  const index = tree.files.find((f) => f.rel === 'index.html');
  if (tree.dirs.includes('index.html')) {
    notes.push('dossier: game/index.html is a directory, not the page');
  } else if (index === undefined) {
    notes.push('dossier: game/index.html is missing — the page a browser opens, at game/ root');
  } else if (index.bytes > INDEX_HTML_MAX_BYTES) {
    notes.push(`dossier cap: game/index.html is ${fmt(index.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }
}

function scanShots(dir: string, caps: DossierCaps, notes: string[]): void {
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    notes.push('dossier: screenshots/ is missing or not a directory — it holds the game screenshots, the first by name is the cover');
    return;
  }
  let names: string[];
  try {
    names = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch {
    notes.push('dossier: screenshots/ cannot be read');
    return;
  }
  if (names.length === 0) {
    notes.push('dossier: screenshots/ holds no image — the first by name is the cover');
  }
  if (names.length > maxShots) {
    notes.push(`dossier cap: screenshots/ has ${fmt(names.length)} files (max ${fmt(maxShots)}): ${names.join(', ')}`);
  }
  for (const name of names) {
    const path = join(shotsDir, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      notes.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    const bytes = statSync(path).size;
    if (bytes > maxShotBytes) {
      notes.push(`dossier cap: screenshots/${name} is ${fmt(bytes)} bytes (max ${fmt(maxShotBytes)})`);
    }
    const head = firstBytes(path, 8);
    const isPng = head.equals(PNG_MAGIC);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) {
      notes.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG — screenshots/ holds only images`);
    }
  }
}

// Gather every refusal in the hand-in, then append buildDossier's own words.
function refusalSummary(dir: string, caps: DossierCaps, err: Error): string {
  let notes: string[] = [];
  try {
    scanGame(dir, caps, notes);
    scanShots(dir, caps, notes);
  } catch {
    notes = [];
  }
  if (notes.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${notes.length === 1 ? '1 reason' : `${notes.length} reasons`}):`,
    ...notes.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
