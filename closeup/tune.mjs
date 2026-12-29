/* Sets the numbers in slide.js on archive trees with an even number, the ones that tune settings,
   with rings missed and seen twice at random. node closeup/tune.mjs */
import { trees, forests } from '../sim/dating.js';
import { detrend, scores, chances, near } from '../web/date.js';
import { slide } from './slide.js';
let seed = 77; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647, g = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(6.283 * rnd());
const even = trees.filter((t, i) => i % 2 === 0 && t.w.length >= 60), T = [];
while (T.length < +(process.argv[2] || 240)) {
  const t = even[Math.floor(rnd() * even.length)], s = forests[t.s], refs = near(s, forests, { skip: (f, d) => d < 5 || f.study === s.study }); if (refs.length < 3) continue;
  let w = t.w.slice(-(60 + Math.floor(rnd() * 90))).map(v => v * Math.exp(.05 * g())); const rate = [0, .01, .03, .05][T.length % 4], out = [];
  for (let i = 0; i < w.length; i++) { const u = rnd(); if (u < rate * .6 && i < w.length - 1) { out.push(w[i] + w[i + 1]); i++; } else if (u > 1 - rate * .4) { const c = .3 + .4 * rnd(); out.push(w[i] * c, w[i] * (1 - c)); } else out.push(w[i]); }
  T.push({ x: detrend(out), refs, end: t.end, rate });
}
const show = (name, f) => { const r = { nll: 0, right: 0, sure: 0, wrong: 0 }, by = {}; for (const t of T) { const { sc, p } = f(t), i = p.indexOf(Math.max(...p)), ok = sc[i].year === t.end; r.nll -= Math.log(p[sc.findIndex(s => s.year === t.end)] + 1e-9) / T.length; r.right += ok; if (p[i] > .95) { r.sure++; r.wrong += !ok; } (by[t.rate] ||= [0, 0])[0] += ok; by[t.rate][1]++; } console.log(name, r.nll.toFixed(3), 'right', r.right, 'sure', r.sure, 'wrong', r.wrong, JSON.stringify(by)); };
show('stiff', t => { const sc = scores(t.x, t.refs, 1850, 2026); return { sc, p: chances(sc, .2) }; });
for (const h of process.argv[3] ? JSON.parse(process.argv[3]) : [{}]) show(JSON.stringify(h), t => slide(t.x, t.refs, 1850, 2026, h));
