'use strict';
/* How often is the year right, on real trees from forests the dating has never seen? */
const fs = require('fs'), path = require('path'), D = require('../web/date.js'), R = path.join(__dirname, '..');
const forests = JSON.parse(fs.readFileSync(R + '/web/ref/forests.json')), bin = new Int8Array(fs.readFileSync(R + '/web/ref/forests.bin').buffer.slice(0));
let o = 0; for (const f of forests) { f.from = f.from_; f.v = bin.subarray(o, o + f.n); o += f.n; }
let seed = 5; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.283 * rnd());
const trees = JSON.parse(fs.readFileSync(R + '/data/test_trees.json'));
function trial(t, N, opt) {
  const s = forests[t.s], refs = D.near(s, forests, Object.assign({ skip: (f, d) => d < 1 || f.study === s.study }, opt));
  if (refs.length < 3) return null;
  const w = t.w.slice(-N).map(v => v * Math.exp(.05 * gauss())), sc = D.scores(D.detrend(w), refs, 1850, 2026);
  return { sc, end: t.end, N: w.length };
}
module.exports = { trial, trees, forests, rnd, D, gauss };
if (require.main === module) {
  const pick = []; for (let i = 0; i < 1500; i++) { const t = trees[Math.floor(rnd() * trees.length)]; pick.push([t, [30, 50, 80, 120][i % 4]]); }
  for (const opt of [{}, { scale: 120 }, { scale: 500, reach: 1000 }, { other: .1 }, { other: .7 }, { k: 10 }, { k: 50 }]) {
    const T = pick.map(([t, N]) => t.w.length >= N ? trial(t, N, opt) : null).filter(Boolean); let best = [9];
    for (const h of [.05, .1, .15, .2, .3, .4, .6, .8, 1]) { let l = 0; for (const q of T) l -= Math.log(D.chances(q.sc, h)[q.end - 1850] + 1e-12); if (l / T.length < best[0]) best = [l / T.length, h]; }
    const by = {}; for (const q of T) { const p = D.chances(q.sc, best[1]), i = p.indexOf(Math.max(...p)); const b = by[q.N] = by[q.N] || [0, 0, 0, 0]; b[0]++; b[1] += i === q.end - 1850; if (p[i] > .95) { b[2]++; b[3] += i !== q.end - 1850; } }
    console.log(JSON.stringify(opt), T.length, 'nll', best.map(v => v.toFixed(3)).join(' h '), Object.entries(by).map(([n, b]) => `${n}: right ${(b[1] / b[0]).toFixed(2)} sure ${(b[2] / b[0]).toFixed(2)} wrong ${b[3]}`).join(' | '));
  }
}
