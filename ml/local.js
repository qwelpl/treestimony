/* Builds the year patterns of three pine plantations in Rivera, Uruguay, from trees whose
   cutting year is known, and checks them on trees left out. The first four rings next to the
   centre are ignored: young pines grow by age, not by weather. */
import fs from 'node:fs';
import { detrend, scores, chances, verdict } from '../web/date.js';
const U = JSON.parse(fs.readFileSync(new URL('../data/uruguay_trees.json', import.meta.url))), SKIP = 4;
function forest(name, series, o) {
  const m = {};
  for (const [y, w] of series) detrend(w).slice(SKIP).forEach((v, i) => (m[y + SKIP + i] = m[y + SKIP + i] || []).push(v));
  const ys = Object.keys(m).map(Number).filter(y => m[y].length >= 3).sort((a, b) => a - b), v = [];
  for (let y = ys[0]; y <= ys[ys.length - 1]; y++) v.push(m[y] ? Math.round(m[y].reduce((a, b) => a + b, 0) / m[y].length * 32) : -128);
  return Object.assign({ name, sp: 'PITA', from: ys[0], v, min: 9, trees: new Set(o.trees).size }, { lat: o.lat, lon: o.lon });
}
const known = p => Object.entries(U.known).filter(([k]) => k[0] === p), at = { lat: -31.2, lon: -55.7 };
/* the last ring of these was half grown when they were cut in 2019, so it is left out */
const F = forest('Plantation F, Rivera', known('F').map(e => [e[1][0], e[1][1].slice(0, -1)]), { ...at, trees: known('F').map(e => e[0].slice(0, 3)) });
const L = forest('Plantation L, Rivera', known('L').map(e => [e[1][0], e[1][1].slice(0, -1)]), { ...at, trees: known('L').map(e => e[0].slice(0, 3)) });
const cur = Object.entries(U.photo).filter(([k]) => /^u2.*C$/.test(k));
const C = forest('Curticeiras, Rivera', cur.map(([, w]) => [2021 - w.length + 1, w]), { lat: -31.3, lon: -55.7, trees: cur.map(e => e[0]) });
export { F, L, C, cur, U, SKIP };
if (import.meta.url === 'file://' + process.argv[1]) {
  fs.writeFileSync(new URL('../web/ref/local.json', import.meta.url), JSON.stringify([F, L, C]));
  const run = (list, refs, truth, h) => { const c = { n: 0, right: 0, sure: 0, wrong: 0, alive: 0, over: 0, nll: 0 };
    for (const w of list) { const sc = scores(detrend(w).slice(SKIP), refs.map(f => ({ ...f, w: 1 })), 1990, 2026), v = verdict(sc, chances(sc, h), truth - 4), p = chances(sc, h); c.n++; c.right += v.best === truth; c.nll -= Math.log(p[truth - 1990] + 1e-9) / list.length; if (v.chance > .95) { c.sure++; c.wrong += v.best !== truth; } c.alive += v.says === 'against'; c.over += verdict(sc, chances(sc, h), truth).says === 'against'; } return c; };
  const u4 = Object.entries(U.photo).filter(([k]) => /^u4/.test(k)).map(e => e[1]);
  for (const h of [.2, .4, .6, .8, 1, 1.5, 2]) console.log(h, 'fit', JSON.stringify(run(cur.map(e => e[1]), [F, L], 2021, h)), '\n   test', JSON.stringify(run(u4, [F, L, C], 2023, h)));
}
