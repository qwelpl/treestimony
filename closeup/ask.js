/* From the ring widths of a close-up to an answer, like web/ask.js does for a whole log */
import { detrend, verdict, offByOne, readable, near } from '../web/date.js';
import { slide } from './slide.js';
const LEAST = 40;
export function askStrip(widths, place, claim, forests, mine, clear) {
  if (clear && !readable(clear)) return { none: 'faint' };
  const x = detrend(widths).slice(-150), refs = mine.map(f => ({ ...f, w: 1 })).concat(near(place, forests)); if (!refs.length) return { none: 'far' }; if (x.length < LEAST) return { none: 'few' };
  const { sc, p } = slide(x, refs, 1850, new Date().getFullYear()), v = verdict(sc, p, claim, .95), u = verdict(sc, offByOne(sc, p), claim, .95); if (v.says !== u.says) v.says = 'unsure'; return v;
}
