/* Is it reading the rings, or guessing a recent year? Two checks on the rings already read from
   the 72 test photos (sim/photos.json), run through the page's own code.
   Shuffled. The same ring widths in a random order. A real match should vanish.
   Trimmed. The last rings taken off, as if the tree was cut 1 to 5 years sooner. The answer
   should move back by the same number of years.
   Usage: node sim/control.mjs http://127.0.0.1:8099/ */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { loads } from './loads.mjs';
const { chromium } = createRequire(process.env.PLAYWRIGHT || import.meta.url)('playwright-core'), at = f => new URL(f, import.meta.url), list = JSON.parse(fs.readFileSync(at('photos.json'))).list;
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] }), p = await b.newPage(); await p.goto(process.argv[2]);
const all = await p.evaluate(async list => {
  const T = Treestimony, out = {}; await T.ready; let seed = 5; const rnd = n => (seed = seed * 48271 % 2147483647) % n;
  const ask = (w, clear) => { const a = T.askRings(w, { lat: -31.2, lon: -55.8, sp: 'PI' }, 2019, { fromCentre: true, clear }); return a.none ? null : { y0: a.mix.sc[0].year, p: a.mix.p }; };
  const run = (name, f) => { out[name] = list.map(o => { const [w, c] = f(o.sizes.map((v, i) => v - (i ? o.sizes[i - 1] : 0)), o.clear); return { id: o.id, mix: ask(w, c) }; }); };
  for (let k = 0; k < 5; k++) run('shuffled' + k, (w, c) => { const o = w.map((_, i) => i); for (let i = o.length - 1; i > 0; i--) { const j = rnd(i + 1); [o[i], o[j]] = [o[j], o[i]]; } return [o.map(i => w[i]), o.map(i => c[i])]; });
  for (let k = 0; k < 6; k++) run('trimmed' + k, (w, c) => [w.slice(0, w.length - k), c.slice(0, c.length - k)]);
  return out;
}, list); await b.close();
const res = { shuffled: [], trimmed: [] };
for (const size of [4, 5]) { const r = [0, 1, 2, 3, 4].map(k => loads(all['shuffled' + k], size, 400)), s = f => r.reduce((a, q) => a + q[f], 0); res.shuffled.push({ size, times: s('times'), caught: s('caught') }); }
for (let k = 0; k < 6; k++) res.trimmed.push({ off: k, ...loads(all['trimmed' + k], 5, 2000, 2023 - k) });
fs.writeFileSync(at('control.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 0));
