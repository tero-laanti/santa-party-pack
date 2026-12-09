/* Saves every TV slide as a 1920 by 1080 PNG in tv/png/, for a TV that is shown pictures
   and for a browser too old for the parts (tv/pictures.html steps through them).

     node spikes/tv/shoot.mjs

   Uses server port 4102 and debug port 9942. */
import fs from 'node:fs';
import path from 'node:path';
import { serve, launch, sleep, SPIKES } from '../tools/chrome.mjs';

const OUT = path.join(SPIKES, 'tv', 'png');
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.png')) fs.unlinkSync(path.join(OUT, f));
const server = await serve(4102);
const chrome = await launch({ debugPort: 9942, name: 'tv' });
let code = 0;
try {
  const p = await chrome.open('http://127.0.0.1:4102/tv/index.html?shots', { width: 1920, height: 1080, scale: 1 });
  await p.until('window.Spike && Spike.ready', 60000);
  const ids = JSON.parse(await p.ev('JSON.stringify(Spike.slides)'));
  for (let i = 0; i < ids.length; i++) {
    const r = JSON.parse(await p.ev(`Spike.go(${i + 1}).then(JSON.stringify)`));
    await sleep(400);
    const name = `${String(i + 1).padStart(2, '0')}-${ids[i]}.png`;
    await p.shot(path.join(OUT, name));
    console.log(`${name.padEnd(26)} ${r.pieces} pieces${r.misfits.length ? '  MISFITS ' + r.misfits.join(' / ') : ''}`);
  }
  if (p.problems.length) { console.log('PROBLEMS:\n' + p.problems.join('\n')); code = 1; }
} catch (e) { console.error(String(e.stack || e)); code = 1; } finally { chrome.close(); server.kill(); }
process.exit(code);
