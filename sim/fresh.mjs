/* 931 trees the app had never met, tried once with every rule already fixed (two repairs came
   first, letting local records serve any kind of tree and searching years before 1990 with them). They are ring widths measured by scientists, not photos. 360 Douglas firs
   in Belgium, cored in 2021, and 571 pines, spruces and larches in Finland, cored in 2004 or 2005.
   public   compared with the public archive only, as anyone would get by tapping the map
   stands   compared with records made from five or ten trees in each of one or three stands nearby,
            which stop two years early, the way our records in Rivera do
   Each is done with the rings as measured and with mistakes as common as in our photo test.
   Usage: node sim/fresh.mjs   (about ten minutes, or give one way and one country to do only that) */
import fs from 'node:fs';
import { forests } from './dating.js';
import { askRings, use } from '../web/ask.js';
import { record } from '../web/record.js';
import { together, verdict, km } from '../web/date.js';
const rd = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url))), { stands, trees } = rd('../data/fresh_trees.json'), read = rd('photos.json').list.filter(o => o.mix);
let seed = 11; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
const slips = read.map(o => o.rings - o.traced), clear = read.flatMap(o => o.clear);
/* join two rings, or split one, as often as the reader did on the test photos */
function misread(w) { w = w.slice(); for (let k = pick(slips); k; k -= Math.sign(k)) { const i = Math.floor(rnd() * (w.length - 1)); if (k < 0) w.splice(i, 2, w[i] + w[i + 1]); else w.splice(i, 1, w[i] / 2, w[i] / 2); } return w; }
/* a stand's own record, made by the page's own code, without its last two years */
const own = (name, n) => { const r = record(trees.filter(t => t.stand === name).slice(0, n), { name, ...stands[name] }); return { ...r, v: r.v.slice(0, -2) }; };
/* every date from ten years too early to nine too late, so half of them can't be true. How often did it speak, and how often was it right? */
const sure = (o, end, says) => { for (let c = end - 10; c < end + 10; c++) if (says(c)) { o[0]++; o[1] += c < end; } };
const kin = (a, b) => a.sp.slice(0, 2) === b.sp.slice(0, 2), out = {};
/* stands nearby and trees measured in each. 0 is the public archive alone */
const WAYS = { 'public': [0, 0], '3 stands of 10': [3, 10], '3 stands of 5': [3, 5], '1 stand of 10': [1, 10] }, [only, land] = process.argv.slice(2);
for (const way of only ? [only] : Object.keys(WAYS)) for (const country of land ? [land] : ['Belgium', 'Finland']) for (const slip of [false, true]) {
  seed = 11;
  const by = {}, r = { trees: 0, answered: 0, right: 0, honest: 0, lie4: 0, lie10: 0, sure: [0, 0] };
  for (const [name, s] of Object.entries(stands)) {
    if (s.from_ !== country) continue;
    const [S, N] = WAYS[way], round = Object.keys(stands).filter(n => n !== name && kin(stands[n], s) && km(stands[n], s) < 120).sort((a, b) => km(stands[a], s) - km(stands[b], s)), mine = round.slice(0, S).map(n => own(n, N));
    if (S && !mine.length) continue; use(forests, mine);
    for (const t of trees.filter(t => t.stand === name)) {
      const w = slip ? misread(t.w) : t.w, a = askRings(w, s, t.end, { fromCentre: true, clear: w.map(() => pick(clear)), skip: f => km(f, s) < 5 }); r.trees++; if (a.none) continue; r.answered++;
      const says = c => verdict(a.mix.sc, a.mix.p, c).says === 'against'; r.right += a.best === t.end; r.honest += a.says === 'against'; r.lie4 += says(t.end - 4); r.lie10 += says(t.end - 10); sure(r.sure, t.end, says); (by[name + t.end] ||= []).push({ ...a.mix, end: t.end, company: round.length > 0 });
    }
  }
  const G = Object.values(by).filter(g => g.length >= 5), l = r.loads = { stands: G.length, times: 0, right: 0, honest: 0, lie4: 0, lie10: 0, /* the same for stands that have others nearby, to compare fairly */ company: { times: 0, right: 0, honest: 0, lie2: 0, lie3: 0, lie4: 0, lie6: 0, lie10: 0, sure: [0, 0] } };
  for (const g of G) for (let k = 0; k < 100; k++) { const left = g.slice(), L = Array.from({ length: 5 }, () => left.splice(Math.floor(rnd() * left.length), 1)[0]), j = together(L), end = L[0].end, v = c => verdict(j.sc, j.p, c); l.times++; l.right += v(end).best === end; l.honest += v(end).says === 'against'; l.lie4 += v(end - 4).says === 'against'; l.lie10 += v(end - 10).says === 'against'; if (g[0].company) { const c = l.company; c.times++; sure(c.sure, end, y => v(y).says === 'against'); c.right += v(end).best === end; c.honest += v(end).says === 'against'; for (const g of [2, 3, 4, 6, 10]) c['lie' + g] += v(end - g).says === 'against'; } }
  out[`${way} ${country} ${slip ? 'misread' : 'measured'}`] = r; console.log(way, country, slip ? 'misread' : 'measured', JSON.stringify(r));
}
fs.writeFileSync(only ? `/tmp/fresh-${only}-${land || 'all'}.json` : new URL('fresh.json', import.meta.url), JSON.stringify(out, null, 1));
