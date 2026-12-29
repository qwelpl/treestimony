/* How sharp must a photo of thin rings be? cores.json holds what the close-up reader in strip.js
   saw on scans of 14 spruce cores from Romania, next to the ring widths people measured on the same cores.
   The scans come from Zenodo record 7981462 (Poláček and others, CC BY 4.0). None of that plot was in the
   training photos. The hand measurements end in 2018 and the scans show one more, unfinished ring
   outside it, so 2019 is the right answer. read.mjs makes that file from the scans.

   node closeup/measure.mjs                                                                                  */
import fs from 'node:fs';
import { record } from '../web/record.js';
import { askStrip } from './ask.js';
import { trees, forests } from '../sim/dating.js';

const rd = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url))), S = rd('cores.json'), at = { lat: 45.9, lon: 25, sp: 'PCAB' }, names = Object.keys(S.hand), tree = k => k.slice(0, 2), LAST = 2019, out = { cores: names.length, sharp: {} };
/* rings the reader missed or saw twice, by lining its widths up with the hand measured ones, newest first */
function faults(a, b) {
  const n = a.length, m = b.length, D = Array.from({ length: n + 1 }, () => Array(m + 1).fill(1e9)), B = D.map(r => r.map(() => 0)), d = (x, y) => Math.min(1.2, Math.abs(Math.log(Math.max(.02, x) / Math.max(.02, y)))); D[0][0] = 0;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) for (const [k, u, v, c] of [[1, 1, 1, 0], [2, 1, 2, .8], [3, 2, 1, .8]]) if (i >= u && j >= v) { const t = D[i - u][j - v] + c + d(u > 1 ? a[i - 1] + a[i - 2] : a[i - 1], v > 1 ? b[j - 1] + b[j - 2] : b[j - 1]); if (t < D[i][j]) { D[i][j] = t; B[i][j] = k; } }
  let i = 0, j = m, miss = 0, extra = 0; for (let k = 1; k <= n; k++) if (!i || D[k][m] < D[i][m]) i = k;
  while (i > 0 && j > 0) { const t = B[i][j]; if (t === 2) { miss++; i--; j -= 2; } else if (t === 3) { extra++; i -= 2; j--; } else { i--; j--; } } return { miss, extra };
}
for (const [px, seen] of Object.entries(S.read)) {
  const r = out.sharp[px] = { rings: 0, miss: 0, extra: 0, public: { right: 0, near: 0, lie4: 0, lie10: 0, honest: 0 }, own: { right: 0, near: 0, lie4: 0, lie10: 0, honest: 0 }, list: {} };
  for (const k of names) {
    const mm = seen[k].at, w = mm.slice(1).map((v, i) => v - mm[i]), hand = S.hand[k], f = w.length < 10 ? { miss: hand.length, extra: 0 } : faults(w.slice(0, -1).reverse(), hand.slice().reverse()); r.rings += hand.length; r.miss += f.miss; r.extra += f.extra; const row = r.list[k] = { ...f, rings: hand.length };
    for (const way of ['public', 'own']) {
      /* own means the ring widths of the other trees in the same plot, never of this one */
      const mine = (way === 'own' ? [record(names.filter(j => tree(j) !== tree(k)).map(j => ({ w: S.hand[j], end: LAST - 1 })), { ...at, name: 'the same plot' })] : []), ask = c => askStrip(w, at, c, forests, mine, seen[k].sure.slice(1)), a = ask(LAST), q = r[way]; if (a.none) { row[way] = a.none; continue; }
      row[way] = a.best; q.right += a.best === LAST; q.near += Math.abs(a.best - LAST) < 2; q.honest += a.says === 'against'; q.lie4 += ask(LAST - 4).says === 'against'; q.lie10 += ask(LAST - 10).says === 'against';
    }
  }
}
/* the same method with the widths people measured, to see how much of the trouble is the reading */
out.hand = names.filter(k => askStrip(S.hand[k], at, LAST - 1, forests, [record(names.filter(j => tree(j) !== tree(k)).map(j => ({ w: S.hand[j], end: LAST - 1 })), { ...at, name: 'the same plot' })]).best === LAST - 1).length;
/* how wide the last 150 rings of the alerces are */
const mid = l => l.sort((a, b) => a - b)[l.length >> 1], id = trees.filter(t => forests[t.s].sp === 'FICU' && t.end > 1976 && t.w.length >= 150); out.alerce = +mid(id.flatMap(t => t.w.slice(-150))).toFixed(2); out.spruce = +mid(Object.values(S.hand).flat()).toFixed(2);
/* the share of rings missed or seen twice, by how many pixels a typical ring of that core has in the photo */
out.curve = [[0, 6], [6, 10], [10, 15], [15, 20], [20, 30], [30, 1e9]].map(([lo, hi]) => { let bad = 0, all = 0, photos = 0; for (const [px, r] of Object.entries(out.sharp)) for (const k of names) { const v = mid(S.hand[k].slice()) * px; if (v >= lo && v < hi) { photos++; bad += r.list[k].miss + r.list[k].extra; all += S.hand[k].length; } } return { lo, hi: hi > 99 ? null : hi, photos, rings: all, bad, share: +(bad / all).toFixed(3) }; });
fs.writeFileSync(new URL('results.json', import.meta.url), JSON.stringify(out, null, 1)); for (const [p, r] of Object.entries(out.sharp)) console.log(p, r.rings, r.miss, r.extra, JSON.stringify(r.public), JSON.stringify(r.own));
console.log(out.hand, out.alerce, out.spruce, out.curve);
