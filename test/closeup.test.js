import test from 'node:test';
import assert from 'node:assert/strict';
import { detrend, verdict } from '../web/date.js';
import { readStrip } from '../closeup/strip.js';
import { slide } from '../closeup/slide.js';
import { askStrip } from '../closeup/ask.js';

const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(9);
const years = Array.from({ length: 160 }, () => Math.exp(.5 * (rnd() - .5))), grow = (from, n) => years.slice(from - 1860, from - 1860 + n).map((v, i) => v * (3 - i * .01) * Math.exp(.15 * (rnd() - .5)));
const forest = (from, n) => ({ from, v: Array.from(detrend(years.slice(from - 1860, from - 1860 + n)), v => v * 32), w: 1 });
test('a long strip still gets the right year after a missed ring and one seen twice', () => {
  const w = grow(1870, 140), at = { lat: 45.9, lon: 25, sp: 'PCAB' }, bad = w.slice(); bad.splice(95, 2, w[95] + w[96]); bad.splice(40, 1, w[40] / 2, w[40] / 2);
  const mine = [forest(1862, 145)], ask = c => askStrip(bad, at, c, [], mine, bad.map(() => .9)), a = ask(1990);
  assert.equal(a.best, 2009); assert.equal(a.says, 'against'); assert.notEqual(ask(2009).says, 'against'); assert.equal(askStrip(w.slice(-30), at, 1990, [], mine).none, 'few');
});
test('a strip that fits no forest gets no verdict', () => {
  const x = detrend(Array.from({ length: 120 }, () => 1 + rnd())), { sc, p } = slide(x, [forest(1862, 145)], 1880, 2026); assert.equal(verdict(sc, p, 1950).says, 'unsure'); assert.ok(Math.abs(p.reduce((a, b) => a + b, 0) - 1) < 1e-9);
});
/* a stand-in for the network that calls dark lines ring edges and pale pixels wood */
const ort = { Tensor: class { constructor(_, d, dims) { this.data = d; this.dims = dims; } }, InferenceSession: { create: async () => ({ run: async ({ x }) => { const n = x.data.length / 3, y = new Float32Array(2 * n); for (let i = 0; i < n; i++) { const v = x.data[i] + .5; y[i] = v > .3 ? Math.min(.98, Math.max(.02, (.86 - v) * 1.9)) : .02; y[n + i] = v > .2 ? .98 : .02; } return { y: { data: y } }; } }) } };
test('a drawn strip gives back every thin ring, and nothing past the end that was marked', async () => {
  const at = []; for (let x = 0, i = 0; x < 2400; i++) at.push(x += 24 + 14 * Math.sin(i * 1.7) + i * .1); const W = 2700, H = 90, end = at.at(-1), data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = 220 - 130 * Math.max(...at.map(r => Math.exp(-((x + .5 - r - y * .05) ** 2) / 4))); data.set([v, v, v, 255], (y * W + x) * 4); }
  const g = await readStrip(ort, 'strip', { data, width: W, height: H }, end); assert.ok(Math.abs(g.rings.length - at.length) <= 1, `${g.rings.length} rings, not ${at.length}`); assert.ok(g.rings.every(r => r.at <= end + 3));
});
