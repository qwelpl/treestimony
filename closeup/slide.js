/* Dates a long run of thin rings, where the reader is bound to miss some and see some twice. One
   missed ring moves every older ring by a year, so instead of holding the pattern stiff this lets it
   slip a year here and there, at a price, and adds up every way it could have happened. It can also lose the
   thread for good, so a muddled stretch near the middle of a tree can't spoil the clear rings outside it. */
export const HOW = { rs: [.3, .45, .6, .75, .87], miss: .01, extra: .007, odd: .15, lose: .003, slack: 12, heat: 1 };

/* one line for the forests around, the average of their good and bad years, nearer ones counting more */
export function blend(refs) {
  const sum = {}, w = {}; for (const f of refs) f.v.forEach((v, i) => { if (v === -128) return; const y = f.from + i; sum[y] = (sum[y] || 0) + f.w * v / 32; w[y] = (w[y] || 0) + f.w; });
  const ys = Object.keys(sum).map(Number), a = {}; let m = 0, s = 0; for (const y of ys) { a[y] = sum[y] / w[y]; m += a[y] / ys.length; } for (const y of ys) s += (a[y] - m) ** 2 / ys.length; for (const y of ys) a[y] = (a[y] - m) / Math.sqrt(s); return a;
}
/* a chance for every possible last year */
export function slide(x, refs, y0, y1, how) {
  const { rs, miss, extra, odd, lose, slack, heat } = { ...HOW, ...how }, line = blend(refs), n = x.length, D = 2 * slack + 1, stay = 1 - miss - extra - lose, sc = [];
  /* nobody knows how closely this tree follows its forest, so a few strengths are tried and added up */
  for (const r of rs) { const q = 1 - r * r, k = 1 / Math.sqrt(q);
  /* how much likelier this ring is if it grew in that year than in any year at all */
  const fit = (v, y) => { const m = line[y]; return m === undefined ? 1 : odd + (1 - odd) * k * Math.exp(v * v / 2 - (v - r * m) ** 2 / (2 * q)); };
  for (let e = y0; e <= y1; e++) {
    let a = new Float64Array(D), log = 0, lost = 0; a[slack] = fit(x[n - 1], e);
    for (let i = 1; i < n; i++) {
      const b = new Float64Array(D); let s = 0, gone = 0; for (const v of a) gone += v;
      for (let d = 0; d < D; d++) { const p = a[d] * stay + (d ? a[d - 1] * miss : 0) + (d + 1 < D ? a[d + 1] * extra : 0); if (p) s += b[d] = p * fit(x[n - 1 - i], e - i - (d - slack)); }
      lost += lose * gone; s += lost; if (!s) { log = -1e9; break; } for (let d = 0; d < D; d++) b[d] /= s; lost /= s; log += Math.log(s); a = b;
    }
    const at = sc[e - y0] ||= { year: e, t: -1e9 }, hi = Math.max(at.t, log); at.t = hi + Math.log(Math.exp(at.t - hi) + Math.exp(log - hi));
  } }
  const top = Math.max(...sc.map(s => s.t)), p = sc.map(s => Math.exp(heat * (s.t - top))), all = p.reduce((a, b) => a + b, 0); return { sc, p: p.map(v => v / all) };
}
