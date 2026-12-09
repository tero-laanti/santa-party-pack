/* A strip of screenshots taken while a page moves, for looking at a move pose by pose.
   node spikes/tools/film.mjs "parts/scoreboard.html?auto=0&bare" "Spike.move()" out-prefix 500,1200,2900 [width height scale] [mobile]
   The times are milliseconds after the expression was started. Uses server port 4106 and debug port 9946. */
import { serve, launch, sleep } from './chrome.mjs';

const [page, expr, prefix, times, width = '1920', height = '1080', scale = '1', mobile = ''] = process.argv.slice(2);
const server = await serve(4106);
const chrome = await launch({ debugPort: 9946, name: 'film' });
let code = 0;
try {
  const p = await chrome.open(`http://127.0.0.1:4106/${page}`, { width: Number(width), height: Number(height), scale: Number(scale), mobile: mobile === 'mobile' });
  await p.until(process.env.FILM_WAIT || 'window.Spike && Spike.ready', 60000);
  await sleep(300);
  await p.ev(`(window.__film = (${expr}), 0)`, false);
  const t0 = Date.now();
  for (const t of times.split(',').map(Number)) {
    const wait = t - (Date.now() - t0);
    if (wait > 0) await sleep(wait);
    const at = Date.now() - t0;
    await p.shot(`${prefix}-${String(t).padStart(5, '0')}.png`);
    console.log(`asked ${t} ms, taken at ${at} ms`);
  }
  if (p.problems.length) { console.log('PROBLEMS:\n' + p.problems.join('\n')); code = 1; }
} catch (e) { console.error(String(e.stack || e)); code = 1; } finally { chrome.close(); server.kill(); }
process.exit(code);
