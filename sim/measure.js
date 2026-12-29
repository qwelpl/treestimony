/* The numbers in the write-up. Trees with an even number tuned the settings (sim/dating.js),
   trees with an odd number are only used here. A tree is never compared with its own forest,
   with a forest less than 5 km away or with one from the same study. */
import fs from 'node:fs';
import { trees, forests } from './dating.js';
import { detrend, scores, chances, verdict, near } from '../web/date.js';
const HEAT = .2, HERE = new URL('.', import.meta.url).pathname;
let seed = 41; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, gauss = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(6.283 * rnd());
const refsOf = s => near(s, forests, { skip: (f, d) => d < 5 || f.study === s.study });
/* 5% random error on every ring stands in for reading them from a photo */
const ask = (w, refs) => { const sc = scores(detrend(w.map(v => v * Math.exp(.05 * gauss()))), refs, 1850, 2026); return { sc, p: chances(sc, HEAT) }; };
const out = {};
const odd = trees.filter((_, i) => i % 2), M = +process.argv[2] || 1200;
for (const N of [30, 50, 80, 120]) {
  const r = { n: 0, right: 0, sure: 0, sureWrong: 0, lies: 0, caught: 0, honest: 0, accused: 0 }, pool = odd.filter(t => t.w.length >= N);
  while (r.n < M) {
    const t = pool[Math.floor(rnd() * pool.length)], refs = refsOf(forests[t.s]); if (refs.length < 3) continue;
    const { sc, p } = ask(t.w.slice(-N), refs), v = verdict(sc, p, t.end - 10); r.n++;
    r.right += v.best === t.end; if (v.chance >= .95) { r.sure++; r.sureWrong += v.best !== t.end; }
    r.lies++; r.caught += v.says === 'against'; r.honest++; r.accused += verdict(sc, p, t.end).says === 'against';
  }
  out[N] = r; console.log(N, JSON.stringify(r));
}
/* alerce: every tree from the archive that lived past 1976, then the same trees with their rings cut back to a year from 1930 to 1975 */
const F = trees.filter(t => forests[t.s].sp === 'FICU'), al = out.alerce = {};
for (const N of [80, 150]) {
  const a = { alive: 0, right: 0, caught: 0, dead: 0, accused: 0, unsure: 0, fits: 0, forests: new Set() };
  for (const t of F) {
    const refs = refsOf(forests[t.s]);
    if (t.end > 1976 && t.w.length >= N) { const { sc, p } = ask(t.w.slice(-N), refs), v = verdict(sc, p, 1976); a.alive++; a.forests.add(t.s); a.right += v.best === t.end; a.caught += v.says === 'against'; a.unsure += v.says === 'unsure'; a.fits += v.says === 'fits'; }
    for (let k = 0; k < 5; k++) { const e = 1930 + Math.floor(rnd() * 46), c = t.end - e; if (c < 0 || t.w.length - c < N) continue; const { sc, p } = ask(t.w.slice(0, t.w.length - c).slice(-N), refs); a.dead++; a.accused += verdict(sc, p, 1976).says === 'against'; }
  }
  a.forests = a.forests.size; al[N] = a; console.log('alerce', N, JSON.stringify(a));
}
fs.writeFileSync(HERE + 'dating.json', JSON.stringify(out, null, 1));
/* trees for the page: a few from different forests, chosen by forest and not by result */
const seen = new Set(), pick = []; for (const t of F.filter(t => t.w.length >= 150).sort((a, b) => b.end - a.end)) { const s = forests[t.s]; if (seen.has(s.name)) continue; seen.add(s.name); pick.push({ name: s.name, country: s.id.startsWith('chil') ? 'Chile' : 'Argentina', lat: s.lat, lon: s.lon, sp: 'FICU', study: s.study, end: t.end, w: t.w.slice(-150) }); }
pick.sort((a, b) => (b.country === 'Chile') - (a.country === 'Chile'));
fs.writeFileSync(HERE + '../web/cases/alerce.json', JSON.stringify(pick)); console.log(pick.map(t => t.name + ' ' + t.end + ' ' + (v => v.says + ' ' + v.alive + ' ' + v.best)((() => { const { sc, p } = ask(t.w, refsOf(t)); return verdict(sc, p, 1976); })())).join('\n'));
