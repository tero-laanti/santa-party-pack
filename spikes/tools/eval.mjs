/* Opens one spike page in headless Chrome and prints what an expression gives there.
   node spikes/tools/eval.mjs "parts/phone-census.html?auto=0" "document.title" [width height scale] [mobile] [throttle]
   Uses server port 4107 and debug port 9947. */
import { serve, launch, sleep } from './chrome.mjs';

const [page, expr, width = '1920', height = '1080', scale = '1', mobile = '', throttle = '1'] = process.argv.slice(2);
const server = await serve(Number(process.env.EVAL_PORT || 4107));
const chrome = await launch({ debugPort: Number(process.env.EVAL_DEBUG || 9947), name: 'eval' });
let code = 0;
try {
  const p = await chrome.open(`http://127.0.0.1:${process.env.EVAL_PORT || 4107}/${page}`, { width: Number(width), height: Number(height), scale: Number(scale), mobile: mobile === 'mobile', throttle: Number(throttle) });
  await p.until(process.env.EVAL_WAIT || 'window.Spike && Spike.ready', 60000);
  await sleep(200);
  const v = await p.ev(`(async () => { const v = await (${expr}); return typeof v === 'string' ? v : JSON.stringify(v, null, 1); })()`);
  console.log(v);
  if (p.problems.length) { console.log('PROBLEMS:\n' + p.problems.join('\n')); code = 1; }
} catch (e) { console.error(String(e.stack || e)); code = 1; } finally { chrome.close(); server.kill(); }
process.exit(code);
