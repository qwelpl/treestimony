/* Names the records each alerce in sim/measure.js was compared with. node sim/alerce-records.mjs */
import fs from 'node:fs';
import { trees, forests } from './dating.js';
import { near } from '../web/date.js';
const by = {}; for (const t of trees) { const f = forests[t.s]; if (f.sp === 'FICU' && t.end > 1976 && t.w.length >= 150) by[t.s] = (by[t.s] || 0) + 1; }
const name = f => `${f.name.replace(/Rio/g, 'Río')} (${f.id})`;
fs.writeFileSync(new URL('alerce-records.json', import.meta.url), JSON.stringify(Object.entries(by).map(([s, n]) => ({ site: name(forests[s]), trees: n, with: near(forests[s], forests, { skip: (f, d) => d < 5 || f.study === forests[s].study }).map(name) })), null, 1));
