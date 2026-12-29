import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { detrend, agree, scores, chances, verdict, near, km, together, doubts, readable } from '../web/date.js';
import { askRings, askLoad, use } from '../web/ask.js';
import { trees, record } from '../web/record.js';

const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(9);
const years = Array.from({ length: 160 }, () => Math.exp(.5 * (rnd() - .5))), grow = (from, n) => years.slice(from - 1860, from - 1860 + n).map((v, i) => v * (3 - i * .01) * Math.exp(.15 * (rnd() - .5)));
const forest = (from, n) => ({ from, v: Array.from(detrend(years.slice(from - 1860, from - 1860 + n)), v => v * 32), w: 1 });

test('a tree is given the year its last ring grew', () => {
  const sc = scores(detrend(grow(1930, 60)), [forest(1870, 145)], 1900, 2020), p = chances(sc, .5), v = verdict(sc, p, 1980);
  assert.equal(v.best, 1989); assert.equal(v.says, 'against'); assert.equal(v.alive, 1989);
});
test('honest papers are not called false', () => {
  const sc = scores(detrend(grow(1930, 60)), [forest(1870, 145)], 1900, 2020);
  assert.notEqual(verdict(sc, chances(sc, .5), 1989).says, 'against');
});
test('lost outer rings make a tree look older, never younger', () => {
  const w = grow(1930, 60).slice(0, -12), sc = scores(detrend(w), [forest(1870, 145)], 1900, 2020), v = verdict(sc, chances(sc, .5), 1989);
  assert.equal(v.best, 1977); assert.notEqual(v.says, 'against');
});
test('a forest record may end before the tree does', () => {
  const sc = scores(detrend(grow(1930, 80)), [forest(1870, 120)], 1900, 2020); assert.equal(verdict(sc, chances(sc, .5), 1980).best, 2009);
});
test('noise gets no verdict', () => {
  const sc = scores(detrend(Array.from({ length: 40 }, () => 1 + rnd())), [forest(1870, 145)], 1880, 2020); assert.equal(verdict(sc, chances(sc, .2), 1950).says, 'unsure');
});
test('chances add up to one and too little overlap counts for nothing', () => {
  const p = chances([{ year: 1, t: 3 }, { year: 2, t: -3 }], .5); assert.ok(Math.abs(p[0] + p[1] - 1) < 1e-9 && p[0] > p[1]);
  assert.equal(agree(detrend(grow(1930, 60)), forest(1870, 145), 1880), null);
});
test('the forests file is whole and distances are right', () => {
  const f = JSON.parse(fs.readFileSync(new URL('../web/ref/forests.json', import.meta.url))), size = fs.statSync(new URL('../web/ref/forests.bin', import.meta.url)).size;
  assert.equal(f.length, 6409); assert.equal(f.reduce((a, s) => a + s.n, 0), size);
  assert.ok(Math.abs(km({ lat: 51.5, lon: -.13 }, { lat: 48.86, lon: 2.35 }) - 343) < 4);
  const c = near({ lat: -42.5, lon: -73.8, sp: 'FICU' }, f); assert.ok(c.length && c.every(s => s.d <= 600) && c[0].sp === 'FICU');
});

test('logs cut together settle a year that each one leaves open', () => {
  const sc = [2021, 2022, 2023, 2024].map(year => ({ year })), logs = [[.4, .05, .5, .05], [.05, .1, .45, .4], [.1, .3, .5, .1]].map(p => ({ sc, p })), j = together(logs);
  assert.equal(verdict(j.sc, j.p, 2019).best, 2023); assert.ok(j.p[2] > .75 && Math.abs(j.p.reduce((a, b) => a + b) - 1) < 1e-9);
});
test('one badly read log cannot overrule four good ones', () => {
  const sc = [2015, 2022, 2023].map(year => ({ year })), good = { sc, p: [0, .2, .8] }, bad = { sc, p: [1, 0, 0] }, j = together([good, good, bad, good, good]); assert.equal(verdict(j.sc, j.p, 2019).best, 2023);
});
test('a ring the reader was unsure of makes the answer less certain', () => {
  const score = w => [2022, 2023, 2024].map(year => ({ year, t: year === 2000 + w.length ? 5 : 1 })), w = Array(23).fill(1), at = clear => doubts(w, clear, 4, score, .8);
  const sure = at(Array(23).fill(1)), faint = at(Array(23).fill(.4)); assert.ok(sure.p[1] > faint.p[1]); assert.ok(faint.p[0] > sure.p[0]);
});
test('a rough photo with faint rings is refused', () => { assert.ok(readable([.9, .8, .85, .5])); assert.ok(!readable([.7, .6, .8, .5])); });
test('a gap of one year is never enough to call papers false', () => {
  const sc = [2021, 2022, 2023, 2024, 2025].map(year => ({ year })), late = { sc, p: [0, 0, .01, .99, 0] }, j = together([late, late, late, late]); assert.equal(verdict(j.sc, j.p, 2023).says, 'unsure'); assert.equal(verdict(j.sc, j.p, 2019).says, 'against');
});
test('a best match one year after the papers is not called false, even when the chance is split over two years', () => {
  const sc = [2021, 2022, 2023, 2024, 2025].map(year => ({ year })); assert.equal(verdict(sc, [0, .02, .6, .38, 0], 2022).says, 'unsure'); assert.equal(verdict(sc, [0, .02, .6, .38, 0], 2021).says, 'against');
});

test('the whole way from ring widths to an answer, and why it stays quiet', () => {
  const rd = f => JSON.parse(fs.readFileSync(new URL('../web/' + f, import.meta.url))), hero = rd('cases/hero.json').rings, w = hero.map((r, i) => r.mean - (i ? hero[i - 1].mean : 0)), o = { fromCentre: true, clear: hero.map(r => r.sure ?? 1) }, at = { lat: -31.2, lon: -55.8, sp: 'PITA' };
  use([], rd('ref/local.json')); const a = askRings(w, at, 2019, o); assert.equal(a.says, 'against'); assert.equal(a.best, 2023); assert.notEqual(askRings(w, at, 2023, o).says, 'against');
  assert.equal(askRings(w, { ...at, sp: '' }, 2019, o).none, 'kind'); assert.equal(askRings(w, { lat: 0, lon: 0, sp: 'PITA' }, 2019, o).none, 'far'); assert.equal(askRings(w, at, 2019, { ...o, clear: w.map(() => .5) }).none, 'faint');
});

test('ring widths someone measured become a record, from a table or a lab file, and find the year', () => {
  const list = trees(fs.readFileSync(new URL('../web/cases/stand.csv', import.meta.url), 'utf8')); assert.equal(list.length, 10); assert.ok(list.every(t => t.end === 2020)); const r = record(list.slice(1), { name: 'x', sp: 'PSME', lat: 50, lon: 5 });
  use([], [r]); const w = list[0].w, a = c => askRings(w, { lat: 50, lon: 5.2, sp: 'PSME' }, c, { fromCentre: true, clear: w.map(() => 1) }); assert.equal(a(2012).best, 2020); assert.equal(a(2012).says, 'against'); assert.notEqual(a(2020).says, 'against');
  assert.equal(record(list.slice(0, 4), {}), null); assert.deepEqual(trees('hello'), []);
  const rwl = 'TREE01  1990' + Array(10).fill('   150').join('') + '\nTREE01  2000' + Array(10).fill('   200').join('') + '\nTREE01  2010   999\n', q = trees(rwl); assert.equal(q.length, 1); assert.equal(q[0].end, 2009); assert.equal(q[0].w[0], 1.5);
});
test('a load is weighed as one, and a log that could not be read is left out', () => {
  const at = { lat: 45.9, lon: 25, sp: 'PCAB' }, log = () => ({ widths: grow(1960, 50), clear: Array(50).fill(.9) }); use([], [{ ...forest(1870, 145), min: 9, ...at }]);
  const l = askLoad([log(), log(), { widths: [], clear: [] }], at, 2000), a = l.of(2); assert.equal(l.each[2].none, 'few'); assert.equal(a.load, 2); assert.equal(a.best, 2009); assert.equal(a.says, 'against'); assert.notEqual(askLoad([log(), log()], at, 2009).of(0).says, 'against'); assert.equal(askLoad([log()], at, 2000).of(0).load, undefined);
});
