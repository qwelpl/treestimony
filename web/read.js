/* Turns the ring reader's two maps (is this a ring edge, is this wood) into closed rings.
 Maps are polar, one row per direction from the centre, one column per step outwards. */
const median = a => { const b = Float64Array.from(a).sort(); return b[b.length >> 1]; };

/* where the wood ends in each direction */
export function edges(wood, A, R) {
  const e = new Float64Array(A);
  for (let a = 0; a < A; a++) {
    let s = 0, best = -1e9;
    for (let r = 0; r < R; r++) { s += wood[a * R + r] - .5; if (s > best) { best = s; e[a] = r + 1; } }
  }
  const out = new Float64Array(A);
  for (let a = 0; a < A; a++) { const w = []; for (let k = -4; k <= 4; k++) w.push(e[(a + k + A) % A]); out[a] = median(w); }
  return out;
}

/* The best closed line between two others: the way round the log that stays on ring edges the
   most. It goes round twice so the two ends meet, and keeps the middle lap. */
function loop(edge, A, R, lo, hi, step, stiff = .035) {
  const N = 2 * A, best = new Float32Array(R).fill(0), next = new Float32Array(R), from = new Int8Array(N * R);
  for (let n = 0; n < N; n++) {
    const a = n % A, p = (a + A - 1) % A;
    for (let r = lo[a]; r <= hi[a]; r++) {
      let b = -1e9, f = 0;
      for (let d = -step; d <= step; d++) { const q = r + d; if (n && (q < lo[p] || q > hi[p]) || q < 0 || q >= R) continue; const v = best[q] - stiff * Math.abs(d); if (v > b) { b = v; f = d; } }
      if (b === -1e9) { const q = Math.max(lo[p], Math.min(hi[p], r)); f = q - r; b = best[q] - stiff * Math.abs(f); }
      next[r] = b + edge[a * R + r]; from[n * R + r] = f;
    }
    best.set(next);
  }
  let r = lo[A - 1]; for (let q = lo[A - 1]; q <= hi[A - 1]; q++) if (best[q] > best[r]) r = q;
  const out = new Int16Array(A); let sum = 0, on = 0;
  for (let n = N - 1; n > 0; n--) { if (n >= A / 2 && n < A * 1.5) { const a = n % A, e = edge[a * R + r]; out[a] = r; sum += e; on += e > .3; } r += from[n * R + r]; }
  return { r: out, sure: sum / A, on: on / A };
}

/* Keeps the crest of each line and drops its soft sides, so one edge can't count as two. */
function crest(edge, A, R) {
  const out = new Float32Array(A * R);
  for (let a = 0; a < A; a++) for (let r = 1; r < R - 1; r++) {
    const i = a * R + r, v = edge[i]; let top = true;
    for (let d = -3; d <= 3 && top; d++) if (d && r + d >= 0 && r + d < R && edge[i + d] > v) top = false;
    if (top) { out[i] = v; out[i - 1] = Math.max(out[i - 1], .8 * edge[i - 1]); out[i + 1] = Math.max(out[i + 1], .8 * edge[i + 1]); }
  }
  return out;
}

/* Finds the clearest ring, then looks again on both sides of it, until nothing clear is left.
   Working between known rings means no two can cross. */
export function rings(edge, wood, A, R, o) {
  o = Object.assign({ min: .4, on: .5, gap: 3, inner: 14, step: 4, close: .6, room: .7 }, o);
  const e = edges(wood, A, R), line = crest(edge, A, R), found = [], 
    /* share of directions with space for one more ring, since rings pinch together on one side */
    room = (lo, hi) => { let w = 0; for (let a = 0; a < A; a++) w += hi[a] - lo[a] >= 1; return w / A; };
  const look = (lo, hi) => {
    if (room(lo, hi) < o.room) return; hi = hi.map((v, a) => Math.max(v, lo[a])); const l = loop(line, A, R, lo, hi, o.step, o.stiff); if (l.sure < o.min || l.on < o.on) return;
    found.push(l); look(lo, l.r.map(v => v - o.gap)); look(l.r.map(v => v + o.gap), hi);
  };
  look(new Int16Array(A).fill(o.inner), Int16Array.from(e, v => Math.min(R - 1, v + 8)));
  const list = found.map(l => { const r = Float64Array.from(l.r, (_, a) => median([-2, -1, 0, 1, 2].map(k => l.r[(a + k + A) % A])) + .5); return { sure: l.sure, r, mean: Math.sqrt(r.reduce((x, y) => x + y * y, 0) / A) }; }).sort((x, y) => x.mean - y.mean);
  /* the bark closes the last ring, even where its line is too faint to follow */
  const n = list.length, lastGap = n > 5 ? median(list.slice(-5).map((r, i, a) => i ? r.mean - a[i - 1].mean : 1e9).slice(1)) : 1e9, r = Float64Array.from(e), mean = Math.sqrt(r.reduce((x, y) => x + y * y, 0) / A);
  if (n && mean - list[n - 1].mean > o.close * lastGap) list.push({ sure: .5, r, mean });
  for (let i = 1; i < list.length; i++) { const p = list[i - 1].r, q = list[i].r; for (let a = 0; a < A; a++) q[a] = Math.max(q[a], p[a] + 1); }
  return { rings: list, edge: e };
}
