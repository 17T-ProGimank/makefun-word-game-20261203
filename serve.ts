// BLENDSMITH — tiny static server for local playtesting.
//
// Serves ./game on http://localhost:8080 so the game can be opened in a
// browser exactly as the grader will load it: plain files, no build step.
//
//   node serve.ts
//
// Node 22, standard library only. Only files inside game/ are ever
// served; anything that would escape the folder gets a 404.

import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const gameDir = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const port = 8080;

const mimeByExt: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const server = createServer((req, res) => {
  const rawPath = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  const relPath = rawPath === '/' ? 'index.html' : rawPath.replace(/^\/+/, '');
  const fullPath = resolve(join(gameDir, normalize(relPath)));

  // Refuse anything outside game/: no "..", no absolute detours.
  if (fullPath !== gameDir && !fullPath.startsWith(gameDir + sep)) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('not found\n');
    return;
  }
  if (!existsSync(fullPath) || !statSync(fullPath).isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('not found\n');
    return;
  }
  const mime = mimeByExt[extname(fullPath).toLowerCase()] ?? 'application/octet-stream';
  res.writeHead(200, { 'content-type': mime });
  res.end(readFileSync(fullPath));
});

server.listen(port, () => {
  console.log(`BLENDSMITH on http://localhost:${port} (serving ${gameDir})`);
});
