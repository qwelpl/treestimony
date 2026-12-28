import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { detrend, agree, scores, chances, verdict, near, km } from '../web/date.js';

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
