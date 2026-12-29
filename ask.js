/* From ring widths to an answer. The page, the tests and the measurements all go through here. */
import { detrend, scores, chances, verdict, doubts, offByOne, together, readable, near, km } from './date.js';
const YEAR0 = 1850, SKIP = 4, HEAT = { close: .8, far: .2 }, SURE = .95;
let forests = [], local = [];
/* the forest records to compare with, the public archive and our own small ones */
export const use = (archive, own) => { forests = archive; local = own; };

export function askRings(widths, place, claim, o) {
  o = o || {}; const NOW = new Date().getFullYear();
  if (o.clear && o.clear.length && !readable(o.clear)) return { none: 'faint', refs: [], rings: widths.length };
  const x = detrend(widths).slice(o.fromCentre ? SKIP : 0);
  const close = local.filter(f => km(place, f) < 120 && place.sp && place.sp.slice(0, 2) === f.sp.slice(0, 2)).map(f => ({ ...f, w: 1 }));
  if (!place.sp && local.some(f => km(place, f) < 120)) return { none: 'kind', refs: [], rings: widths.length };
  const refs = close.length ? close : near(place, forests, { skip: o.skip });
  if (!refs.length) return { none: 'far', refs };
  if (x.length < (close.length ? 9 : 30)) return { none: 'few', refs, rings: widths.length };
  const y0 = close.length ? Math.min(1990, ...close.map(f => f.from + (f.min || 9))) : YEAR0, sc = scores(x, refs, y0, NOW), p = chances(sc, close.length ? HEAT.close : HEAT.far);
  const v = verdict(sc, p, claim, SURE); let mix = { sc, p };
  if (o.clear) { /* a photo reading only counts if it still holds when one ring is wrong */
    const d = mix = doubts(widths, o.clear, SKIP, w => { const y = detrend(w).slice(SKIP); return y.length < 9 ? [] : scores(y, refs, y0, NOW); }, close.length ? HEAT.close : HEAT.far), u = verdict(d.sc, offByOne(d.sc, d.p), claim, SURE);
    v.alive = Math.min(v.alive, u.alive); v.after = u.after > .5 ? Math.min(v.after, u.after) : Math.max(v.after, u.after); v.best = verdict(d.sc, d.p, claim, SURE).best; v.chance = Math.max(...d.p); if (v.says !== u.says) v.says = 'unsure';
  }
  return { ...v, mix, sc, p, refs, x, close: close.length > 0, rings: widths.length, claim };
}

/* Every log of a load on its own, then all of them as one. of(i) is the answer to show after reading log i */
export function askLoad(logs, place, claim) {
  const each = logs.map(l => l.widths.length ? askRings(l.widths, place, claim, { fromCentre: true, clear: l.clear }) : { none: 'few', rings: 0 }), good = each.filter(a => !a.none);
  if (good.length < 2) return { each, of: i => each[i] };
  const j = together(good.map(a => a.mix)), v = verdict(j.sc, j.p, claim, SURE); return { each, of: i => ({ ...good[0], ...(each[i].none ? {} : each[i]), none: null, ...v, load: good.length }) };
}
