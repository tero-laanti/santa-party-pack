// Relay between one TV page and the phones in its room. No dependencies, so the
// folder runs as it is in the Slopfest sandbox (Node, no network, read-only).
// The TV page holds all game state; this process only passes messages along.
//
//   phone -> server -> tv     {t:'p', pid, name, d:<phone message>}
//   tv    -> server -> phone  {to:<pid>|'*', d:<message>}  (the phone receives d)
//   server -> tv              {t:'join'|'leave', pid, name}, {t:'roster', pids}
//   server -> phone           {t:'tv', on:true|false}
//   server -> either          {t:'replaced'} (this page was opened again elsewhere),
//                             {t:'taken'} (TV only: the room belongs to another TV),
//                             {t:'hb'} (answer to the page's own {t:'hb'} heartbeat)
'use strict';
const http = require('node:http');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const PORT = process.env.PORT || 3030;
// JOIN_URL sets the address the TV shows the phones, for when the one this
// computer picks is wrong: JOIN_URL=http://192.168.1.23:3030 node server/server.js
const JOIN_URL = joinUrl(process.env.JOIN_URL);
const PUBLIC = path.join(__dirname, '..', 'public');
const MAX_MESSAGE = 512 * 1024; // a drawing is the largest message
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const SILENT_MS = 45000; // a connection we have not heard from for this long is gone
const MAX_PHONES = 64; // per room; the TV itself admits at most 16 players

// code -> {tv: conn|null, key: string, phones: Map<pid, conn>}
// The first TV binds the room to its key; only a TV with the same key (a reload
// of that page) may take the room over, so the code on screen is not enough.
const rooms = new Map();

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.opus': 'audio/ogg', '.wav': 'audio/wav', '.webm': 'audio/webm', '.txt': 'text/plain; charset=utf-8',
};

// On Slopfest the platform serves the page; this static handler is for local runs.
const server = http.createServer((req, res) => {
  try { serve(req, res); } catch (err) {
    console.error('request failed:', err && err.message);
    if (!res.headersSent) res.writeHead(400, { 'content-type': 'text/plain' });
    res.end('Bad request');
  }
});

// ---------- The address phones join at ----------
// Virtual adapters (VMs, containers, VPNs, AirDrop) are not where the phones are.
// Long names match anywhere in the adapter's name, so "VirtualBox Host-Only
// Network" and "vEthernet (WSL)" count. Short ones count only as the whole name,
// since "lo" is also in "Local Area Connection".
const VIRTUAL = /docker|veth|vbox|virtualbox|vmnet|vmware|vmenet|vnic|hyper-v|wsl|parallels|utun|tailscale|zerotier|wireguard|virbr|awdl|llw|bridge|loopback|bluetooth|vpn|ipsec|nordlynx|hamachi|npcap|br-/i;
const VIRTUAL_SHORT = /^(lo|tun|tap|wg|ppp|gif|stf|anpi)\d*$|^zt\w+$/i;
const PRIVATE = /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/;
// A Windows VPN adapter is often just "Ethernet 3", so Wi-Fi wins a tie.
const WIFI = /wi-?fi|wlan|wireless|^wl|^en0$/i;

// The computer's IPv4 addresses, the likeliest join address first: a private
// address on a real adapter (Wi-Fi first), then any real adapter, then the virtual ones.
function lanAddresses() {
  const rank = (n) => (VIRTUAL.test(n.nic) || VIRTUAL_SHORT.test(n.nic) ? 4 : 0)
    + (n.address.startsWith('169.254.') ? 8 : 0) + (PRIVATE.test(n.address) ? 0 : 2) - (WIFI.test(n.nic) ? 1 : 0);
  return Object.entries(os.networkInterfaces())
    .flatMap(([nic, list]) => (list || []).map((n) => ({ ...n, nic })))
    // Node 18.0 to 18.3 report the family as a number.
    .filter((n) => (n.family === 'IPv4' || n.family === 4) && !n.internal)
    .sort((a, b) => rank(a) - rank(b));
}
const lanOrigin = (n) => `http://${n.address}:${PORT}`;

// JOIN_URL as an address without a trailing slash, null when it isn't set, and
// undefined when it can't be read.
function joinUrl(raw) {
  if (!raw || !raw.trim()) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `http://${raw.trim()}`);
    return (url.origin + url.pathname.replace(/\/(phone|index)\.html$/i, '')).replace(/\/+$/, '');
  } catch {
    return undefined;
  }
}

// A request from this computer: localhost by name or by address.
function isLocal(req) {
  const host = String(req.headers.host || '').replace(/:\d+$/, '').replace(/^\[|\]$/g, '').toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.localhost');
}

function serve(req, res) {
  const url = new URL(req.url, 'http://x');
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/lan.json') {
    // Lets the TV page print a join address that phones on the same Wi-Fi can open.
    // fixed: the address comes from JOIN_URL, so the TV uses it wherever it is opened.
    const best = lanAddresses()[0];
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' })
      .end(JSON.stringify(JOIN_URL ? { origin: JOIN_URL, fixed: true } : { origin: best ? lanOrigin(best) : null, fixed: false }));
    return;
  }
  // The bare address is for phones, so the QR code and the address on the TV stay short.
  // The TV is /tv, and the computer the server runs on (localhost) gets the TV at / too.
  if (rel === '/') rel = isLocal(req) ? '/index.html' : '/phone.html';
  else if (rel === '/tv' || rel === '/tv/') rel = '/index.html'; // an old link: the keys now go to /index.html
  else if (rel.endsWith('/')) rel += 'index.html';
  const file = path.join(PUBLIC, rel);
  if (!file.startsWith(PUBLIC + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); return; }
    res.writeHead(200, {
      'content-type': MIME[path.extname(file)] || 'application/octet-stream',
      'cache-control': 'no-store',
    }).end(data);
  });
}

server.on('upgrade', (req, socket) => {
  try { upgrade(req, socket); } catch (err) {
    console.error('upgrade failed:', err && err.message);
    socket.destroy();
  }
});

function upgrade(req, socket) {
  const url = new URL(req.url, 'http://x');
  const key = req.headers['sec-websocket-key'];
  if (url.pathname !== '/ws' || !key) { socket.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${accept}\r\n\r\n`);
  socket.setNoDelay(true);

  const q = url.searchParams;
  const conn = {
    socket,
    role: q.get('role') === 'tv' ? 'tv' : 'phone',
    room: (q.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8),
    pid: (q.get('pid') || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40),
    // Slopfest adds slopfest_name itself and strips any the browser sent.
    name: (q.get('slopfest_name') || q.get('name') || 'Elf').slice(0, 24),
    key: (q.get('key') || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 40),
    buf: Buffer.alloc(0), parts: [], partsLen: 0, open: true, seen: Date.now(),
  };
  if (!conn.room || (conn.role === 'phone' && !conn.pid) || (conn.role === 'tv' && !conn.key)) { close(conn); return; }
  socket.on('data', (chunk) => { try { read(conn, chunk); } catch (err) { console.error('bad frame:', err && err.message); close(conn); } });
  socket.on('end', () => { detach(conn); socket.destroy(); });
  socket.on('close', () => detach(conn));
  socket.on('error', () => detach(conn));
  attach(conn);
}

function frame(opcode, payload) {
  const n = payload.length;
  let head;
  if (n < 126) head = Buffer.from([0x80 | opcode, n]);
  else if (n < 65536) { head = Buffer.alloc(4); head[0] = 0x80 | opcode; head[1] = 126; head.writeUInt16BE(n, 2); }
  else { head = Buffer.alloc(10); head[0] = 0x80 | opcode; head[1] = 127; head.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([head, payload]);
}

function send(conn, obj) {
  if (!conn || !conn.open) return;
  try { conn.socket.write(frame(0x1, Buffer.from(JSON.stringify(obj)))); } catch {}
}

function close(conn) {
  if (!conn.open) return;
  conn.open = false;
  try { conn.socket.write(frame(0x8, Buffer.alloc(0))); } catch {}
  conn.socket.destroy();
}

function read(conn, chunk) {
  conn.seen = Date.now();
  conn.buf = conn.buf.length ? Buffer.concat([conn.buf, chunk]) : chunk;
  for (;;) {
    const b = conn.buf;
    if (b.length < 2) return;
    const fin = (b[0] & 0x80) !== 0;
    const opcode = b[0] & 0x0f;
    const masked = (b[1] & 0x80) !== 0;
    let len = b[1] & 0x7f;
    let at = 2;
    if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); at = 4; }
    else if (len === 127) { if (b.length < 10) return; len = Number(b.readBigUInt64BE(2)); at = 10; }
    if (len > MAX_MESSAGE) { close(conn); return; }
    const maskAt = at;
    if (masked) at += 4;
    if (b.length < at + len) return;
    const payload = Buffer.from(b.subarray(at, at + len));
    if (masked) for (let i = 0; i < len; i++) payload[i] ^= b[maskAt + (i & 3)];
    conn.buf = b.subarray(at + len);

    if (opcode === 0x8) { close(conn); return; }
    if (opcode === 0x9) { conn.socket.write(frame(0xA, payload)); continue; }
    if (opcode === 0xA) continue;
    // A continuation needs a message in progress, and a new message must not
    // start in the middle of one (RFC 6455, 5.4). The size limit is per message.
    if ((opcode === 0x0) !== (conn.parts.length > 0)) { close(conn); return; }
    conn.partsLen += payload.length;
    if (conn.partsLen > MAX_MESSAGE) { close(conn); return; }
    conn.parts.push(payload);
    if (!fin) continue;
    const text = Buffer.concat(conn.parts).toString('utf8');
    conn.parts = [];
    conn.partsLen = 0;
    let msg;
    try { msg = JSON.parse(text); } catch { continue; }
    route(conn, msg);
  }
}

function attach(conn) {
  let room = rooms.get(conn.room);
  if (!room) { room = { tv: null, key: '', phones: new Map() }; rooms.set(conn.room, room); }
  if (conn.role === 'tv') {
    if (room.key && room.key !== conn.key) {
      send(conn, { t: 'taken' });
      close(conn);
      if (!room.tv && room.phones.size === 0) rooms.delete(conn.room);
      return;
    }
    room.key = conn.key;
    if (room.tv) { send(room.tv, { t: 'replaced' }); close(room.tv); }
    room.tv = conn;
    for (const p of room.phones.values()) {
      send(conn, { t: 'join', pid: p.pid, name: p.name });
      send(p, { t: 'tv', on: true });
    }
    // Players the TV still thinks are here but who left while it was away are gone.
    send(conn, { t: 'roster', pids: [...room.phones.keys()] });
  } else {
    const old = room.phones.get(conn.pid);
    if (old) { send(old, { t: 'replaced' }); close(old); }
    else if (room.phones.size >= MAX_PHONES) { close(conn); return; }
    room.phones.set(conn.pid, conn);
    send(conn, { t: 'tv', on: !!room.tv });
    send(room.tv, { t: 'join', pid: conn.pid, name: conn.name });
  }
}

function detach(conn) {
  conn.open = false;
  const room = rooms.get(conn.room);
  if (!room) return;
  if (conn.role === 'tv') {
    if (room.tv !== conn) return;
    room.tv = null;
    for (const p of room.phones.values()) send(p, { t: 'tv', on: false });
  } else {
    if (room.phones.get(conn.pid) !== conn) return;
    room.phones.delete(conn.pid);
    send(room.tv, { t: 'leave', pid: conn.pid });
  }
  if (!room.tv && room.phones.size === 0) rooms.delete(conn.room);
}

function route(conn, msg) {
  const room = rooms.get(conn.room);
  if (!room || !msg || typeof msg !== 'object') return;
  if (msg.t === 'hb') { send(conn, { t: 'hb' }); return; }
  if (conn.role === 'phone') {
    if (room.phones.get(conn.pid) !== conn) return;
    send(room.tv, { t: 'p', pid: conn.pid, name: conn.name, d: msg });
  } else if (room.tv !== conn || msg.d === undefined) {
    return;
  } else if (msg.to === '*') {
    for (const p of room.phones.values()) send(p, msg.d);
  } else if (typeof msg.to === 'string') {
    send(room.phones.get(msg.to), msg.d);
  }
}

// Keeps idle connections open through proxies, and drops the ones that went
// silent (a phone that walked out of Wi-Fi never sends a close).
setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) {
    for (const c of [room.tv, ...room.phones.values()]) {
      if (!c || !c.open) continue;
      if (now - c.seen > SILENT_MS) { close(c); detach(c); continue; }
      try { c.socket.write(frame(0x9, Buffer.alloc(0))); } catch {}
    }
  }
}, 15000).unref();

// Last resort: one bad message must not take every room down with it.
process.on('uncaughtException', (err) => console.error('uncaught:', err));

process.on('SIGTERM', () => {
  for (const room of rooms.values()) {
    for (const c of [room.tv, ...room.phones.values()]) if (c) close(c);
  }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
});

// A port that is taken, or one that needs admin rights, is the likeliest
// reason the server can't start. Say what to do, and exit with an error.
let listening = false;
server.on('error', (err) => {
  if (listening) { console.error('server error:', err && err.message); return; }
  const next = /^\d+$/.test(String(PORT)) ? Number(PORT) + 1 : 3031;
  if (err && err.code === 'EADDRINUSE') console.error(`Port ${PORT} is busy. Try PORT=${next} node server/server.js`);
  else if (err && err.code === 'EACCES') console.error(`Port ${PORT} needs admin rights. Try PORT=3030 node server/server.js`);
  else console.error(`The server couldn't start: ${err && err.message}`);
  process.exit(1);
});

// ---------- The song list ----------
// paper/music.js plays the songs that public/paper/music/songs.json lists. It is a
// file, not a reply of this server, since on Slopfest the platform serves the page and
// this server only gets /ws. So each start writes it again here when the folder has
// changed, and a song dropped in plays after a restart. On Slopfest public/ isn't
// next to the server and nothing is written. (paper-lint checks the file too.)
function writeSongList() {
  const dir = path.join(PUBLIC, 'paper', 'music');
  try {
    const songs = fs.readdirSync(dir).filter((n) => /\.(mp3|m4a|ogg|opus|wav|webm)$/i.test(n) && !n.startsWith('.')).sort()
      .map((n) => `paper/music/${encodeURIComponent(n)}`);
    const file = path.join(dir, 'songs.json');
    const text = `${JSON.stringify(songs, null, 2)}\n`;
    if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) fs.writeFileSync(file, text);
  } catch { /* no public/ here (Slopfest), or it can't be written: the list as it is */ }
}
writeSongList();

server.listen(PORT, () => {
  listening = true;
  console.log(`The game server is running on port ${PORT}.`);
  console.log(`Open http://localhost:${PORT} on the computer connected to the TV.`);
  const lan = lanAddresses();
  if (JOIN_URL === undefined) console.log(`JOIN_URL isn't an address, so it's ignored. It should look like http://192.168.1.23:${PORT}`);
  if (JOIN_URL) {
    console.log(`Phones join at ${JOIN_URL} (set by JOIN_URL).`);
    return;
  }
  if (!lan.length) {
    console.log("No network connection found, so phones can't join yet. Connect this computer to the Wi-Fi the phones use.");
    return;
  }
  console.log(`Phones join at ${lanOrigin(lan[0])}`);
  if (lan.length > 1) {
    const others = lan.slice(1).map((n) => `${n.address} (${n.nic})`);
    const list = others.length < 2 ? others[0] : `${others.slice(0, -1).join(', ')} and ${others[others.length - 1]}`;
    console.log(`This computer also has ${list}. To use another address, run JOIN_URL=${lanOrigin(lan[1])} node server/server.js`);
  }
  console.log("If phones can't open the address, check that they're on the same Wi-Fi, the firewall lets node in, and any VPN is off.");
});
