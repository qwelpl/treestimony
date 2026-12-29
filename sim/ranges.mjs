/* How far the photo results could move with another set of trees. Draws the 18 trees again with
   replacement, 400 times, and works everything out each time. node sim/ranges.mjs */
import fs from 'node:fs';
import { loads } from './loads.mjs';
const by = {}; for (const o of JSON.parse(fs.readFileSync(new URL('photos.json', import.meta.url))).list) (by[o.id.replace(/_[^_]*$/, '')] ||= []).push(o);
const names = Object.keys(by), got = { 1: [], 4: [], 5: [] }; let seed = 3; const rnd = n => (seed = seed * 48271 % 2147483647) % n;
for (let k = 0; k < 400; k++) { const list = names.flatMap((_, i) => by[names[rnd(names.length)]].map(o => ({ ...o, id: `x${i}_${o.id.slice(-1)}` }))); got[1].push(list.filter(o => o.caught).length / list.length); for (const n of [4, 5]) got[n].push(loads(list, n, 200).caught / 200); }
const out = {}; for (const n in got) { got[n].sort((a, b) => a - b); out[n] = [got[n][10], got[n][389]].map(v => Math.round(v * 100)); }
fs.writeFileSync(new URL('ranges.json', import.meta.url), JSON.stringify(out)); console.log(out);
