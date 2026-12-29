/* Collects everything the video draws from the app's own files and test results. */
import fs from 'node:fs';
import { detrend, scores } from '../web/date.js';
const rd = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));
const hero = rd('web/cases/hero.json'), local = rd('web/ref/local.json'), al = rd('web/cases/alerce.json')[0], tr = rd('web/trace.json'), dating = rd('sim/dating.json'), photos = rd('sim/photos.json'), loads = rd('sim/loads.json'), control = rd('sim/control.json'), load = rd('video/load.json'), app = rd('video/app.json'), results = rd('web/results.json'), fr = Object.entries(rd('sim/fresh.json'));
const add = (way, f) => fr.filter(([k]) => k.startsWith(way) && k.endsWith('misread')).reduce((a, [, q]) => a + f(q), 0);
const w = hero.rings.map((r, i) => r.mean - (i ? hero.rings[i - 1].mean : 0)), x = Array.from(detrend(w).slice(4)), by = {};
for (const f of local) f.v.forEach((v, i) => { if (v !== -128) (by[f.from + i] = by[f.from + i] || []).push(v / 32); });
const common = Object.fromEntries(Object.entries(by).map(([y, v]) => [y, v.reduce((a, b) => a + b, 0) / v.length])), fit = scores(x, local.map(f => ({ ...f, w: 1 })), 2012, 2026).map(s => s.t);
fs.writeFileSync(new URL('data.json', import.meta.url), JSON.stringify({ need: results.need, fresh: { trees: add('public', q => q.trees), honest: add('public', q => q.honest), loads: add('3 stands of 5', q => q.loads.times), false: add('3 stands of 5', q => q.loads.honest) }, hero, x, common, fit, alerce: al, alx: Array.from(detrend(al.w)), trace: { map: tr.map, total: tr.total, claims: tr.claims.map(c => ({ says: c.says, ids: c.ids, chain: c.chain })) }, dating, loads, control, load, app, photos: { ...photos, list: photos.list.map(({ mix, sizes, clear, ...o }) => o) } }));
