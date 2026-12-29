/* Where it stops working. Everything here runs from this repository alone, on the rings already
   read from the test photos (sim/photos.json) and on the alerce records. node sim/limits.mjs
   public   the photo test with the public archive only, without our own three local records
   stale    five log loads when the nearby records stop even earlier than they do now
   trimmed  alerce with outer wood taken off, so only a few rings after 1976 are left
   old      alerce when the forest records stop some years before the tree was cut */
import fs from 'node:fs';
import { trees, forests } from './dating.js';
import { askRings, use } from '../web/ask.js';
import { detrend, scores, chances, verdict, near } from '../web/date.js';
import { loads } from './loads.mjs';
const rd = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url))), list = rd('photos.json').list, local = rd('../web/ref/local.json'), out = {};
const photo = (o, claim) => askRings(o.sizes.map((v, i) => v - (i ? o.sizes[i - 1] : 0)), { lat: -31.2, lon: -55.8, sp: 'PI' }, claim, { fromCentre: true, clear: o.clear });
use(forests, []); out.public = { photos: list.length, answered: list.filter(o => !photo(o, 2019).none).length, why: list.map(o => photo(o, 2019).none).reduce((a, k) => (a[k] = (a[k] || 0) + 1, a), {}) };
out.stale = [0, 1, 2, 3, 4, 5].map(k => { use(forests, local.map(f => ({ ...f, v: f.v.slice(0, f.v.length - k) }))); const l = list.map(o => { const a = photo(o, 2019); return { id: o.id, mix: a.none ? null : { y0: a.mix.sc[0].year, p: a.mix.p } }; }), read = l.filter(o => o.mix).length; return { ends: 2021 - k, read, ...(read ? loads(l, 5) : {}) }; });
let seed = 41; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, gauss = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(6.283 * rnd());
const N = 150, F = trees.filter(t => forests[t.s].sp === 'FICU' && t.end > 1976 && t.w.length >= N), mid = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
const says = (t, cut, stop) => { const s = forests[t.s], refs = near(s, forests, { skip: (f, d) => d < 5 || f.study === s.study }).map(f => { const n = Math.min(f.v.length, stop - f.from + 1); return n < f.v.length ? { ...f, v: f.v.slice(0, Math.max(0, n)) } : f; }), w = t.w.slice(0, t.w.length - cut).slice(-N), sc = scores(detrend(w.map(v => v * Math.exp(.05 * gauss()))), refs, 1850, 2026); return verdict(sc, chances(sc, .2), 1976).says; };
const after = F.map(t => t.end - 1976), wood = F.map(t => t.w.slice(-(t.end - 1976)).reduce((a, b) => a + b, 0));
out.alerce = { trees: F.length, chile: F.filter(t => forests[t.s].id.startsWith('chil')).length, ringsAfter: [Math.min(...after), mid(after), Math.max(...after)], mm: [Math.min(...wood), mid(wood), Math.max(...wood)].map(v => +v.toFixed(1)), ring: +mid(F.map(t => t.w.reduce((a, b) => a + b, 0) / t.w.length)).toFixed(2) };
/* every run adds small random mistakes of about 5% to the widths, so one tree more or less is luck. These are 30 runs each */
const runs = f => { const c = Array.from({ length: 30 }, (_, i) => { seed = 100 + i * 7919; return f(); }); return { caught: +(c.reduce((a, b) => a + b, 0) / 30).toFixed(1), low: Math.min(...c), high: Math.max(...c) }; };
out.trimmed = [1, 2, 3, 5, 8, 11, 15].map(left => { const T = F.filter(t => t.end - 1976 >= left && t.w.length - (t.end - 1976 - left) >= N); return { left, trees: T.length, ...runs(() => T.filter(t => says(t, t.end - 1976 - left, 2026) === 'against').length) }; });
out.old = [0, 10, 20, 30, 40, 60].map(g => ({ gap: g, trees: F.length, ...runs(() => F.filter(t => says(t, 0, t.end - g) === 'against').length) }));
const w = rd('dating.json'); out.world = [30, 50, 80, 120].map(n => ({ rings: n, spoke: w[n].caught + w[n].accused, accused: w[n].accused }));
fs.writeFileSync(new URL('limits.json', import.meta.url), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
