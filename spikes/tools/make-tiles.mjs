/* Makes the paper tiles once and saves them in parts/tiles/.
     node spikes/tools/make-tiles.mjs
   It opens tools/paper-tiles.html in headless Chrome and writes what the page made. */
import fs from 'node:fs';
import path from 'node:path';
import { SPIKES, launch, serve } from './chrome.mjs';

const PORT = 4109, DEBUG = 9949;
const server = await serve(PORT);
const chrome = await launch({ debugPort: DEBUG, name: 'tiles' });
try {
  const page = await chrome.open(`http://127.0.0.1:${PORT}/tools/paper-tiles.html`, { width: 1200, height: 900 });
  await page.until('window.TILES_DONE === true', 60000);
  const tiles = await page.ev('window.TILES');
  const ms = await page.ev('window.TILE_MS');
  const dir = path.join(SPIKES, 'parts', 'tiles');
  fs.mkdirSync(dir, { recursive: true });
  let total = 0;
  for (const [name, url] of Object.entries(tiles)) {
    const buf = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
    fs.writeFileSync(path.join(dir, `${name}.webp`), buf);
    total += buf.length;
    console.log(`${name.padEnd(8)} ${String(Math.round(buf.length / 1024)).padStart(4)} KB, made in ${ms[name]} ms`);
  }
  console.log(`all tiles ${Math.round(total / 1024)} KB`);
  if (page.problems.length) console.log(page.problems.join('\n'));
} finally {
  chrome.close();
  server.kill();
}
