/* Finds the calendar year of a tree's last ring by matching its wide and narrow rings
 with the pattern of the forests around it. Used by the page, the tests and the measurements. */
const HALF = 3, MIN_OVERLAP = 20;

/* how much wider or narrower each ring is than its neighbours, on a log scale */
export function detrend(w) {
  const l = Array.from(w, v => Math.log(Math.max(v, 0.02))), n = l.length, x = new Float64Array(n);
  let ss = 0;
  for (let i = 0; i < n; i++) {
    let s = 0, k = 0;
    for (let j = Math.max(0, i - HALF); j <= Math.min(n - 1, i + HALF); j++) { s += l[j]; k++; }
    x[i] = l[i] - s / k; ss += x[i];
  }
  const m = ss / n; let v = 0;
  for (const a of x) v += (a - m) ** 2;
  const sd = Math.sqrt(v / n) + 1e-6;
  return x.map(a => Math.max(-2.5, Math.min(2.5, a / sd)));
}

/* agreement of the sample with one forest if the last ring grew in `end`. Rings outside
   the forest's record are left out, so a tree may be younger than the record. */
export function agree(x, ref, end) {
  const n = x.length, start = end - n + 1;
  const a = Math.max(start, ref.from), b = Math.min(end, ref.from + ref.v.length - 1);
  let k = 0, sx = 0, sy = 0, xx = 0, yy = 0, xy = 0;
  for (let y = a; y <= b; y++) {
    const r = ref.v[y - ref.from]; if (r === -128 || r !== r) continue;
    const q = x[y - start]; k++; sx += q; sy += r; xx += q * q; yy += r * r; xy += q * r;
  }
  if (k < (ref.min || Math.min(MIN_OVERLAP, n))) return null;
  const c = xy - sx * sy / k, d = Math.sqrt((xx - sx * sx / k) * (yy - sy * sy / k));
  const r = d > 0 ? Math.max(-.98, Math.min(.98, c / d)) : 0;
  return { r, k, z: Math.atanh(r) * Math.sqrt(k - 3) };
}

/* one score per possible year, from all forests together, nearer forests counting more */
export function scores(x, refs, y0, y1) {
  const out = [];
  for (let e = y0; e <= y1; e++) {
    let s = 0, q = 0, ov = 0;
    for (const f of refs) { const a = agree(x, f, e); if (!a) continue; s += f.w * a.z; q += f.w * f.w; ov = Math.max(ov, a.k); }
    out.push({ year: e, t: q ? s / Math.sqrt(q) : 0, n: q, overlap: ov });
  }
  return out;
}

/* turns scores into a chance for each year. HEAT was fitted on half of the test trees. */
export function chances(sc, heat) {
  const e = sc.map(s => heat * Math.sign(s.t) * s.t * s.t / 2), m = Math.max(...e);
  const p = e.map(v => Math.exp(v - m)), t = p.reduce((a, b) => a + b, 0);
  return p.map(v => v / t);
}

/* What the rings say about the year on the papers. `sure` is the chance we ask for before
   saying anything. Lost outer rings only make a tree look older, so a ring that grew after
   the stated year still counts against the papers even if the bark is gone. */
export function verdict(sc, p, claim, sure) {
  sure = sure || .95;
  let after = 0, alive = null, tail = 0, best = 0;
  sc.forEach((s, i) => { if (s.year > claim) after += p[i]; if (p[i] > p[best]) best = i; });
  for (let i = sc.length - 1; i >= 0; i--) { tail += p[i]; if (tail >= sure) { alive = sc[i].year; break; } }
  /* one missed or extra ring could explain a gap of one year, so that is never called false */
  const says = after >= sure && sc[best].year - claim > 1 ? 'against' : 1 - after >= sure ? 'fits' : 'unsure';
  return { says, after, alive, best: sc[best].year, chance: p[best] };
}

/* How clearly the reader saw the rings on average, from 0 to 1. Below CLEAR the photo is too rough
   to trust. Set with 24 rough saw logs and the clean discs of six trees that are not in the photo
   test. In that test it turned away 3 of 72 clean photos. */
export const CLEAR = .75;
export const readable = clear => clear.reduce((a, b) => a + b, 0) / clear.length >= CLEAR;

/* A photo can hide a ring or show one that isn't there. This tries the log again with each ring
   taken away and with each ring split in two, and mixes those answers into the chances. A false
   ring is likelier where the reader was less sure of it. score turns ring widths into scores. */
export const SLIP = .1;
export function doubts(widths, clear, skip, score, heat) {
  const n = widths.length, all = [], from = skip, add = (w, p) => { for (const s of score(w)) all.push([s.year, Math.log(p) + heat * Math.sign(s.t) * s.t * s.t / 2]); };
  add(widths, 1);
  for (let i = from; i < n; i++) {
    const less = widths.slice(); if (i < n - 1) less[i + 1] += less[i]; less.splice(i, 1); add(less, SLIP * Math.max(.001, 1 - clear[i]));
    const more = widths.slice(); more.splice(i, 1, widths[i] / 2, widths[i] / 2); add(more, SLIP / (n - from));
  }
  const m = Math.max(...all.map(v => v[1])), by = {}; let t = 0;
  for (const [y, e] of all) { const p = Math.exp(e - m); by[y] = (by[y] || 0) + p; t += p; }
  const years = Object.keys(by).map(Number).sort((a, b) => a - b); return { sc: years.map(year => ({ year })), p: years.map(y => by[y] / t) };
}

/* Logs that were cut together share a last year, so their chances multiply. Every log keeps
   MISREAD of its weight spread over all years, so one badly read log can't overrule the rest. */
export const MISREAD = .1;
/* Most reading mistakes are one ring too many or too few, and logs cut together can share the same
   one. So a part of every chance moves to the year before and the year after. */
export const OFF = .06;
export const offByOne = (sc, p) => { const at = new Map(sc.map((s, i) => [s.year, p[i]])), q = sc.map((s, i) => p[i] * (1 - 2 * OFF) + OFF * ((at.get(s.year - 1) || 0) + (at.get(s.year + 1) || 0))), t = q.reduce((a, b) => a + b, 0); return q.map(v => v / t); };
export function together(logs) {
  const years = logs[0].sc.map(s => s.year).filter(y => logs.every(l => l.sc.some(s => s.year === y)));
  const e = years.map(y => logs.reduce((t, l) => t + Math.log((1 - MISREAD) * l.p[l.sc.findIndex(s => s.year === y)] + MISREAD / l.sc.length), 0)), m = Math.max(...e), p = e.map(v => Math.exp(v - m)), t = p.reduce((a, b) => a + b, 0);
  const sc = years.map(year => ({ year })); return { sc, p: offByOne(sc, p.map(v => v / t)) };
}

const rad = Math.PI / 180;
export function km(a, b) {
  const s = Math.sin((a.lat - b.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((a.lon - b.lon) * rad / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(s)));
}
/* the forests to compare with, nearest first, same kind of tree counting more */
export function near(place, forests, o) {
  o = Object.assign({ k: 10, reach: 600, scale: 250, other: .35 }, o);
  const L = [];
  for (const f of forests) {
    const d = km(place, f); if (d > o.reach || (o.skip && o.skip(f, d))) continue;
    const kin = place.sp && f.sp === place.sp ? 1 : place.sp && f.sp.slice(0, 2) === place.sp.slice(0, 2) ? .8 : o.other;
    L.push(Object.assign({}, f, { d, w: kin * Math.exp(-d / o.scale) }));
  }
  return L.filter(f => f.w > .01).sort((a, b) => b.w - a.w).slice(0, o.k);
}

