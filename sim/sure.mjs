/* When the app is "more than 95% sure", how often is it right? Asks about every date from ten years too
   early to nine years too late, so half of them can't be true. On the photo test, for one log and for
   loads. sim/fresh.mjs does the same on the new trees. node sim/sure.mjs */
import fs from 'node:fs';
import { together, verdict, offByOne } from '../web/date.js';
const list = JSON.parse(fs.readFileSync(new URL('photos.json', import.meta.url))).list.filter(o => o.mix), END = 2023, trees = {}, out = {}; let seed = 7; const rnd = n => (seed = seed * 48271 % 2147483647) % n;
for (const o of list) (trees[o.id.replace(/_[^_]*$/, '')] ||= []).push(o); const mix = o => ({ sc: o.mix.p.map((_, i) => ({ year: o.mix.y0 + i })), p: o.mix.p });
for (const size of [1, 2, 3, 4, 5]) { const r = out[size] = [0, 0]; for (let t = 0; t < (size > 1 ? 2000 : list.length); t++) {
  const left = Object.keys(trees), j = size > 1 ? together(Array.from({ length: size }, () => { const q = trees[left.splice(rnd(left.length), 1)[0]]; return mix(q[rnd(q.length)]); })) : (m => ({ sc: m.sc, p: offByOne(m.sc, m.p) }))(mix(list[t]));
  for (let c = END - 10; c < END + 10; c++) if (verdict(j.sc, j.p, c).says === 'against') { r[0]++; r[1] += c < END; } } }
fs.writeFileSync(new URL('sure.json', import.meta.url), JSON.stringify(out)); console.log(out);
