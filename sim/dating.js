/* How often is the year right, on real trees from forests the dating has never seen? */
import fs from 'node:fs';
import { detrend, scores, chances, near } from '../web/date.js';
const R = new URL('..', import.meta.url).pathname;
const forests = JSON.parse(fs.readFileSync(R + '/web/ref/forests.json')), bin = new Int8Array(fs.readFileSync(R + '/web/ref/forests.bin').buffer.slice(0));
let o = 0; for (const f of forests) { f.from = f.from_; f.v = bin.subarray(o, o + f.n); o += f.n; }
let seed = 5; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.283 * rnd());
const trees = JSON.parse(fs.readFileSync(R + '/data/test_trees.json'));
function trial(t, N, opt) {
  const s = forests[t.s], refs = near(s, forests, Object.assign({ skip: (f, d) => d < 5 || f.study === s.study }, opt));
  if (refs.length < 3) return null;
  const w = t.w.slice(-N).map(v => v * Math.exp(.05 * gauss())), sc = scores(detrend(w), refs, 1850, 2026);
  return { sc, end: t.end, N: w.length };
}
export { trial, trees, forests };
if (import.meta.url === 'file://' + process.argv[1]) {
  const pick = []; for (let i = 0; i < 1500; i++) { const t = trees[2 * Math.floor(rnd() * trees.length / 2)]; pick.push([t, [30, 50, 80, 120][i % 4]]); }
  for (const opt of [{}, { k: 6 }, { k: 15 }, { scale: 150 }]) {
    const T = pick.map(([t, N]) => t.w.length >= N ? trial(t, N, opt) : null).filter(Boolean); let best = [9];
    for (const h of [.05, .1, .15, .2, .3, .4, .6, .8, 1]) { let l = 0; for (const q of T) l -= Math.log(chances(q.sc, h)[q.end - 1850] + 1e-12); if (l / T.length < best[0]) best = [l / T.length, h]; }
    const by = {}; for (const q of T) { const p = chances(q.sc, best[1]), i = p.indexOf(Math.max(...p)); const b = by[q.N] = by[q.N] || [0, 0, 0, 0]; b[0]++; b[1] += i === q.end - 1850; if (p[i] > .95) { b[2]++; b[3] += i !== q.end - 1850; } }
    console.log(JSON.stringify(opt), T.length, 'nll', best.map(v => v.toFixed(3)).join(' h '), Object.entries(by).map(([n, b]) => `${n}: right ${(b[1] / b[0]).toFixed(2)} sure ${(b[2] / b[0]).toFixed(2)} wrong ${b[3]}`).join(' | '));
  }
}
