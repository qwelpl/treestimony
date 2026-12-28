/* Turns the ring reader's two maps (is this a ring edge, is this wood) into closed rings.
   Maps are polar, one row per direction from the centre, one column per step outwards. */
(function (root) {
  'use strict';
  const median = a => { const b = Float64Array.from(a).sort(); return b[b.length >> 1]; };

  /* where the wood ends in each direction */
  function edges(wood, A, R) {
    const e = new Float64Array(A);
    for (let a = 0; a < A; a++) {
      let s = 0, best = -1e9;
      for (let r = 0; r < R; r++) { s += wood[a * R + r] - .5; if (s > best) { best = s; e[a] = r + 1; } }
    }
    const out = new Float64Array(A);
    for (let a = 0; a < A; a++) { const w = []; for (let k = -4; k <= 4; k++) w.push(e[(a + k + A) % A]); out[a] = median(w); }
    return out;
  }

  function blur(src, n, s) {
    if (s < .3) return Float64Array.from(src);
    const h = Math.ceil(3 * s), k = [], out = new Float64Array(n); let t = 0;
    for (let i = -h; i <= h; i++) { const v = Math.exp(-i * i / (2 * s * s)); k.push(v); t += v; }
    for (let i = 0; i < n; i++) { let v = 0; for (let j = -h; j <= h; j++) v += k[j + h] * (src[Math.max(0, Math.min(n - 1, i + j))]); out[i] = v / t; }
    return out;
  }

  /* bend one direction's profile onto the shared one, moving a little at a time */
  function warp(row, T, n, D, cost) {
    const S = 2 * D + 1, prev = new Float64Array(S), cur = new Float64Array(S), from = new Int8Array(n * S);
    for (let i = 0; i < n; i++) {
      for (let s = 0; s < S; s++) {
        let b = prev[s], f = 0;
        if (s && prev[s - 1] - cost > b) { b = prev[s - 1] - cost; f = -1; }
        if (s < S - 1 && prev[s + 1] - cost > b) { b = prev[s + 1] - cost; f = 1; }
        const j = i + s - D; cur[s] = b + (j >= 0 && j < n ? row[j] * T[i] : 0) - .0004 * Math.abs(s - D); from[i * S + s] = f;
      }
      prev.set(cur);
    }
    const d = new Int16Array(n); let s = 0; for (let k = 1; k < S; k++) if (prev[k] > prev[s]) s = k;
    for (let i = n - 1; i >= 0; i--) { d[i] = s - D; s += from[i * S + s]; }
    return d;
  }

  function rings(edge, wood, A, R, o) {
    o = Object.assign({ n: 640, reach: 40, min: .3, gap: 5 }, o);
    const n = o.n, e = edges(wood, A, R), rows = [];
    for (let a = 0; a < A; a++) {
      const row = new Float64Array(n);
      for (let i = 0; i < n; i++) { const x = (i + .5) / (n - 12) * e[a] - .5, j = Math.floor(x), f = x - j; row[i] = j < 0 || j + 1 >= R ? 0 : edge[a * R + j] * (1 - f) + edge[a * R + j + 1] * f; }
      rows.push(row);
    }
    /* neighbours vote together, which bridges knots, cracks and dirt */
    const near = rows.map((_, a) => { const v = new Float64Array(n); for (let k = -3; k <= 3; k++) { const q = rows[(a + k + A) % A]; for (let i = 0; i < n; i++) v[i] += q[i] / 7; } return v; });
    let shift = rows.map(() => new Int16Array(n));
    const mean = () => { const T = new Float64Array(n); rows.forEach((q, a) => { for (let i = 0; i < n; i++) T[i] += (q[Math.max(0, Math.min(n - 1, i + shift[a][i]))]) / A; }); return T; };
    let T = mean();
    for (const s of [5, 3, 2, 1.2, .8, .8]) { const B = blur(T, n, s), P = near.map(q => blur(q, n, s)); shift = P.map(q => warp(q, B, n, o.reach, .02)); T = mean(); }
    const S = blur(T, n, .8), at = [];
    for (let i = 2; i < n - 2; i++) if (S[i] >= o.min && S[i] >= S[i - 1] && S[i] > S[i + 1]) { const l = at[at.length - 1]; if (l && i - l.i < o.gap) { if (S[i] > l.v) at[at.length - 1] = { i, v: S[i] }; } else at.push({ i, v: S[i] }); }
    const list = at.map(p => ({ sure: p.v, r: Float64Array.from(rows, (_, a) => (p.i + shift[a][p.i] + .5) / (n - 12) * e[a]) }));
    for (const g of list) { const m = g.r; g.r = m.map((_, a) => median([-3, -2, -1, 0, 1, 2, 3].map(k => m[(a + k + A) % A]))); g.mean = Math.sqrt(g.r.reduce((x, y) => x + y * y, 0) / A); }
    return { rings: list, edge: e, profile: S };
  }
  const api = { rings, edges };
  if (typeof module !== 'undefined') module.exports = api; else root.Reading = api;
})(typeof self !== 'undefined' ? self : this);
