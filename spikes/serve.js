#!/usr/bin/env node
/* Serves the Paperitonttu spikes (this folder) to the TV laptop and to phones
   on the same Wi-Fi. Plain Node, nothing to install.

     node spikes/serve.js

   It listens on every network interface, on port 4100. Another port: PORT=4101.
   Port 3030 is refused, because the game's own preview server lives there. */
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 4100;
if (PORT === 3030) {
  console.error('Port 3030 belongs to the game preview. Use another, such as PORT=4101.');
  process.exit(1);
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};

function send(res, code, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Only GET here.');
  if (req.url === '/favicon.ico') { res.writeHead(204); return res.end(); }
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://spikes').pathname); } catch { return send(res, 400, 'Bad address.'); }
  // Nothing outside this folder is ever served.
  const file = path.join(ROOT, path.normalize('/' + pathname));
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return send(res, 403, 'Not here.');
  fs.stat(file, (err, st) => {
    if (err) return send(res, 404, `Nothing at ${pathname}`);
    if (st.isDirectory()) {
      if (!pathname.endsWith('/')) { res.writeHead(302, { Location: pathname + '/' }); return res.end(); }
      return serveFile(path.join(file, 'index.html'), req, res, pathname);
    }
    serveFile(file, req, res, pathname);
  });
});

function serveFile(file, req, res, pathname) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, `Nothing at ${pathname}`);
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': st.size,
      // Always the newest file, so a reload on a phone never shows an old spike.
      'Cache-Control': 'no-store',
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

function lanAddresses() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) out.push(a.address);
  }
  return out;
}

server.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is taken. Try PORT=${PORT + 1} node spikes/serve.js` : String(e));
  process.exit(1);
});
server.listen(PORT, '0.0.0.0', () => {
  const pages = [['Parts, for phones and the laptop', 'parts/'], ['Motion', 'motion/'], ['TV slides', 'tv/'], ['All of them', '']];
  const hosts = lanAddresses();
  console.log(`Paperitonttu spikes, port ${PORT}. Stop with Ctrl+C.\n`);
  console.log('On this computer');
  for (const [name, p] of pages) console.log(`  ${name.padEnd(34)} http://localhost:${PORT}/${p}`);
  if (!hosts.length) console.log('\nNo Wi-Fi or network address found, so phones cannot reach this computer yet.');
  for (const h of hosts) {
    console.log(`\nFrom a phone or TV on the same network (${h})`);
    for (const [name, p] of pages) console.log(`  ${name.padEnd(34)} http://${h}:${PORT}/${p}`);
  }
});
