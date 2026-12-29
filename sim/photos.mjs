/* Runs the page itself on every photo of the 18 test trees, exactly as a visitor would, and
   compares its answers with the real cutting date (April to July 2024, so a last ring of 2023).
   Usage: node sim/photos.mjs http://127.0.0.1:8099/ folder-with-photos [start of the name]
   The six T0 trees helped tune the reader, so they are left out of the test. The other 18 come in
   three groups, and ml/folds holds one reader for each group that never saw it.
   sim/photos.py makes the folder. photo-list.json holds the traced ring sizes. */
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(process.env.PLAYWRIGHT || import.meta.url)('playwright-core'), dir = process.argv[3], TRUE = 2023;
const list = JSON.parse(fs.readFileSync(new URL('photo-list.json', import.meta.url))).filter(q => process.argv[4] ? q.id.startsWith(process.argv[4]) : !q.id.startsWith('T0')), b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] }), out = Array(list.length);
const folds = process.argv[4] ? null : new URL('../ml/folds/', import.meta.url).pathname, page = async fold => { const p = await b.newPage(); if (fold) await p.route('**/rings.onnx', r => r.fulfill({ path: `${folds}${fold}.onnx` })); await p.goto(process.argv[2]); await p.waitForFunction(() => /sample log/.test(document.getElementById('hint').textContent)); return p; };
/* every photo is read by the version of the reader that never trained on its group of trees */
for (const group of folds ? (process.env.GROUPS_ || 'T2,T4,T6').split(',') : ['']) { const todo = list.map((q, i) => i).filter(i => list[i].id.startsWith(group)); let next = 0; await Promise.all([1, 2, 3].map(async () => {
  const p = await page(group);
  while (next < todo.length) {
    const i = todo[next++], q = list[i], u = 'data:image/jpeg;base64,' + fs.readFileSync(`${dir}/${q.id}.jpg`).toString('base64');
    const r = await p.evaluate(async u => { const T = Treestimony; await T.ready; await T.takePhoto(u, { lat: -31.2, lon: -55.8 }); const spot = T.state.spot; const ask = async y => { document.getElementById('claim').value = y; await T.askMine(); const a = T.state.last; return a.none ? null : { says: a.says, best: a.best, chance: a.chance, alive: a.alive, mix: { y0: a.mix.sc[0].year, p: a.mix.p.map(v => +v.toFixed(5)) } }; }; const lie = await ask(2019), honest = await ask(2023); return { spot, rings: T.state.reading.rings.map(g => g.mean), clear: T.state.reading.rings.map(g => +g.sure.toFixed(3)), lie, honest }; }, u);
    const off = Math.hypot(r.spot[0] - q.cx, r.spot[1] - q.cy) / q.truth.at(-1), used = new Set(); let found = 0;
    for (const t of q.truth) { let k = -1, d = q.truth.at(-1) * .012; r.rings.forEach((g, j) => { if (!used.has(j) && Math.abs(g - t) < d) { d = Math.abs(g - t); k = j; } }); if (k >= 0) { used.add(k); found++; } }
    const o = { id: q.id, rings: r.rings.length, traced: q.truth.length, found, extra: r.rings.length - found, centreOff: +off.toFixed(3), sizes: r.rings.map(v => +v.toFixed(2)), clear: r.clear };
    if (r.lie) Object.assign(o, { best: r.lie.best, chance: +r.lie.chance.toFixed(3), alive: r.lie.alive, mix: r.lie.mix, caught: r.lie.says === 'against', accused: r.honest.says === 'against' });
    out[i] = o;
  }
  await p.close();
})); }
await b.close(); const sum = f => out.reduce((a, o) => a + f(o), 0), tree = {}; for (const o of out) (tree[o.id.replace(/_[^_]*$/, '')] ||= []).push(o);
const res = { photos: out.length, trees: Object.keys(tree).length, traced: sum(o => o.traced), found: sum(o => o.found), extra: sum(o => o.extra), exactCount: sum(o => o.rings === o.traced), right: sum(o => o.best === TRUE), caught: sum(o => !!o.caught), accused: sum(o => !!o.accused), sure: sum(o => o.chance >= .95), sureWrong: sum(o => o.chance >= .95 && o.best !== TRUE), centreMissed: sum(o => o.centreOff > .05), treesRight: Object.values(tree).filter(t => t.some(o => o.best === TRUE)).length };
console.log(JSON.stringify(res)); fs.writeFileSync(process.argv[4] ? '/tmp/photos-' + process.argv[4] + '.json' : new URL('photos.json', import.meta.url), JSON.stringify({ ...res, list: out }, null, 1)); if (process.argv[4]) console.log(out.map(o => [o.id, o.rings, o.traced, o.found, o.best, o.chance, o.centreOff].join(' ')).join('\n'));
