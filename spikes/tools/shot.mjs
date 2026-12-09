/* One screenshot of one spike page, for looking at.
   node spikes/tools/shot.mjs "parts/scoreboard.html?auto=0&bare" out.png [width height scale] [mobile] [wait-expression]
   Uses server port 4108 and debug port 9948 unless SHOT_PORT and SHOT_DEBUG say otherwise. */
import path from 'node:path';
import { serve, launch, sleep } from './chrome.mjs';

const [page, out, width = '1920', height = '1080', scale = '1', mobile = '', waitFor = 'window.Spike && Spike.ready'] = process.argv.slice(2);
if (!page || !out) { console.error('usage: shot.mjs page out.png [width height scale] [mobile] [wait-expression]'); process.exit(2); }
const port = Number(process.env.SHOT_PORT || 4108), debugPort = Number(process.env.SHOT_DEBUG || 9948);
const server = await serve(port);
const chrome = await launch({ debugPort, name: 'shot' });
let code = 0;
try {
  const p = await chrome.open(`http://127.0.0.1:${port}/${page}`, { width: Number(width), height: Number(height), scale: Number(scale), mobile: mobile === 'mobile' });
  await p.until(waitFor, 30000);
  await sleep(Number(process.env.SHOT_WAIT || 300));
  await p.shot(path.resolve(out));
  const numbers = await p.ev('window.Spike ? JSON.stringify(Spike.numbers) : "{}"');
  console.log(numbers);
  if (p.problems.length) { console.log('PROBLEMS:\n' + p.problems.join('\n')); code = 1; }
} catch (e) { console.error(String(e.stack || e)); code = 1; } finally { chrome.close(); server.kill(); }
process.exit(code);
