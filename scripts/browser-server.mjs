import { spawnSync } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const mount = '/nutrition-app/';
const buildRoots = [resolve('dist-browser-1'), resolve('dist-browser-2')];
for (const [index, outDir] of buildRoots.entries()) {
  const built = spawnSync(process.execPath, [
    'node_modules/vite/bin/vite.js', 'build', '--outDir', outDir,
  ], {
    env: { ...process.env, NUTRITION_BASE: mount, VITE_PROBE_BUILD: String(index + 1) },
    stdio: 'inherit',
  });
  if (built.status !== 0) process.exit(built.status ?? 1);
}

const contentTypes = {
  '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css',
  '.webmanifest': 'application/manifest+json', '.json': 'application/json',
  '.wasm': 'application/wasm', '.png': 'image/png',
};
let build = 0;
createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  if (request.method === 'POST' && /^\/__test\/build\/[12]$/.test(pathname)) {
    build = Number(pathname.at(-1)) - 1;
    response.writeHead(204).end();
    return;
  }
  if (pathname === '/__test/user-agent') {
    response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    response.end(JSON.stringify({ custom: request.headers['user-agent'] === 'NutritionFeasibility/0.1' }));
    return;
  }
  if (!pathname.startsWith(mount)) {
    response.writeHead(404).end();
    return;
  }
  const root = buildRoots[build];
  const file = resolve(root, pathname.slice(mount.length) || 'index.html');
  try {
    if (!file.startsWith(root + sep) || !(await stat(file)).isFile()) throw new Error('Missing asset');
    response.writeHead(200, {
      'Content-Type': contentTypes[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    createReadStream(file).on('error', () => response.destroy()).pipe(response);
  } catch {
    response.writeHead(404).end();
  }
}).listen(4173, '127.0.0.1');
