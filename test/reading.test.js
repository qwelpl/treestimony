import test from 'node:test';
import assert from 'node:assert/strict';
import { rings, edges } from '../web/read.js';

/* a log with known, uneven rings, a crack and a knot, as the network would draw it */
function log(n, wobble) {
  const A = 256, R = 768, edge = new Float32Array(A * R), wood = new Float32Array(A * R), at = Array.from({ length: n }, (_, i) => 700 * ((i + 1) / n) ** .8);
  for (let a = 0; a < A; a++) {
    const k = 1 + wobble * Math.sin(a / A * 6.283) + wobble * .5 * Math.cos(3 * a / A * 6.283), bad = a > 40 && a < 60 || a > 150 && a < 156;
    for (let r = 0; r < R; r++) wood[a * R + r] = r < 700 * k ? .98 : .02;
    if (!bad) for (const q of at) for (let r = Math.floor(q * k) - 5; r <= q * k + 5; r++) if (r >= 0 && r < R) edge[a * R + r] = Math.max(edge[a * R + r], Math.exp(-((r + .5 - q * k) ** 2) / 6));
  }
  return { A, R, edge, wood, at };
}
test('every ring is found once, through a crack and a knot', () => {
  const l = log(24, .04), g = rings(l.edge, l.wood, l.A, l.R).rings; assert.equal(g.length, 24); g.forEach((r, i) => assert.ok(Math.abs(r.mean - l.at[i]) < 3, `ring ${i}`));
});
test('rings never cross', () => {
  const g = rings(...(l => [l.edge, l.wood, l.A, l.R])(log(18, .05))).rings; for (let i = 1; i < g.length; i++) assert.ok(g[i].r.every((v, a) => v > g[i - 1].r[a]));
});
test('the edge of the wood is found in every direction', () => {
  const l = log(12, .04), e = edges(l.wood, l.A, l.R); assert.ok(Math.max(...e) - Math.min(...e) > 30 && Math.max(...e) < 768);
});
