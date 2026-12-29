/* Reads a close-up strip of wood that runs from older rings on the left to the bark on the right.
   A whole log end of a slow tree has rings too thin for one photo, a strip of it doesn't. */
import { rings } from '../web/read.js';
export const ROWS = 64, W = 768, LAP = 96; let session = null;
export const load = (ort, model) => session ||= ort.InferenceSession.create(model, { executionProviders: ['wasm'] }).catch(e => { session = null; throw e; });

/* the strip as ROWS lines of steps, each the average of the pixels between two marks */
export function squash(img, marks) {
  const { data, width: w, height: h } = img, n = marks.length - 1, P = n * ROWS, out = new Float32Array(3 * P), line = new Float64Array(w + 1);
  for (let r = 0; r < ROWS; r++) {
    const a = Math.floor(r / ROWS * h), b = Math.max(a + 1, Math.floor((r + 1) / ROWS * h));
    for (let k = 0; k < 3; k++) { /* running totals, so any stretch of pixels is one subtraction */
      for (let x = 0; x < w; x++) { let s = 0; for (let y = a; y < b; y++) s += data[(y * w + x) * 4 + k]; line[x + 1] = line[x] + s / (b - a); }
      const upTo = x => { const f = Math.max(0, Math.min(w, x)), i = Math.min(w - 1, Math.floor(f)); return line[i] + (line[i + 1] - line[i]) * (f - i); };
      for (let i = 0; i < n; i++) { const m = (marks[i] + marks[i + 1]) / 2, d = Math.max(1, marks[i + 1] - marks[i]) / 2; out[k * P + r * n + i] = (upTo(m + d) - upTo(m - d)) / Math.max(1e-6, Math.min(w, m + d) - Math.max(0, m - d)) / 255 - .5; }
    }
  }
  return out;
}
/* thin rings get more steps than wide ones, about STEPS for each, as far as the photo has pixels for it */
const STEPS = 14, FIRST = 4 * W, even = (w, n) => Float64Array.from({ length: n + 1 }, (_, i) => i / n * w);
function stretch(at, w) {
  const gap = at.map((v, i) => { const g = []; for (let k = -3; k <= 3; k++) if (at[i + k] !== undefined && at[i + k - 1] !== undefined) g.push(at[i + k] - at[i + k - 1]); return g.sort((a, b) => a - b)[Math.floor(g.length * .35)] || w; });
  const dense = new Float64Array(w); let j = 0; for (let x = 0; x < w; x++) { while (j < at.length - 1 && at[j] < x) j++; dense[x] = Math.min(1.25, Math.max(FIRST / w, STEPS / gap[j])); }
  const sum = new Float64Array(w + 1), r = Math.round(w / at.length * 2); let run = 0; for (let x = -r; x < w; x++) { run += dense[Math.min(w - 1, Math.max(0, x + r))]; if (x - r - 1 >= -r) run -= dense[Math.max(0, x - r - 1)]; if (x >= 0) sum[x + 1] = sum[x] + run / (2 * r + 1); }
  const n = Math.max(W, Math.min(10 * W, Math.round(sum[w] / 16) * 16)), marks = new Float64Array(n + 1); let x = 0; for (let i = 0; i <= n; i++) { const t = i / n * sum[w]; while (x < w - 1 && sum[x + 1] < t) x++; marks[i] = x + Math.min(1, Math.max(0, (t - sum[x]) / Math.max(1e-9, sum[x + 1] - sum[x]))); } return marks;
}
/* the network looks at one window after another, right way up and upside down, and the overlaps fade into each other */
async function look(ort, ses, x, n) {
  const P = n * ROWS, edge = new Float32Array(P), wood = new Float32Array(P), sum = new Float32Array(n);
  for (let a = 0; ; a += W - LAP) {
    const from = Math.max(0, Math.min(a, n - W));
    for (const up of [true, false]) {
      const t = new Float32Array(3 * ROWS * W); for (let k = 0; k < 3; k++) for (let r = 0; r < ROWS; r++) t.set(x.subarray(k * P + r * n + from, k * P + r * n + from + W), (k * ROWS + (up ? r : ROWS - 1 - r)) * W);
      const y = (await ses.run({ x: new ort.Tensor('float32', t, [1, 3, ROWS, W]) })).y.data;
      for (let i = 0; i < W; i++) { const f = Math.min(1, (i + 1) / LAP, (W - i) / LAP); sum[from + i] += f; for (let r = 0; r < ROWS; r++) { const q = (up ? r : ROWS - 1 - r) * W + i; edge[r * n + from + i] += f * y[q]; wood[r * n + from + i] += f * y[ROWS * W + q]; } }
    }
    if (from + W >= n) break;
  }
  for (let r = 0; r < ROWS; r++) for (let i = 0; i < n; i++) { edge[r * n + i] /= sum[i]; wood[r * n + i] /= sum[i]; }
  return { edge, wood };
}
/* A strip has a top and a bottom, and the ring finder expects a circle. Laying the strip next to its
   own mirror image makes one, so the same finder works for both. */
export function trace(edge, wood, n) {
  const A = 2 * ROWS, two = m => { const o = new Float32Array(A * n); for (let r = 0; r < A; r++) { const q = r < ROWS ? r : A - 1 - r; o.set(m.subarray(q * n, (q + 1) * n), r * n); } return o; };
  return rings(two(edge), two(wood), A, n, { inner: 2, step: 2, stiff: .08 });
}
/* the wood ends where the person tapped, so nothing past that is looked at */
function cut(img, end) {
  const { data, width: w, height: h } = img, e = Math.max(8, Math.min(w, Math.round(end || w))); if (e === w) return img; const out = new Uint8ClampedArray(e * h * 4);
  for (let y = 0; y < h; y++) out.set(data.subarray(y * w * 4, (y * w + e) * 4), y * e * 4); return { data: out, width: e, height: h };
}
/* reads it three times, first evenly and then with more room for the thin rings it found */
export async function readStrip(ort, model, img, end) {
  const ses = await load(ort, model); img = cut(img, end); let marks = even(img.width, FIRST), g, px;
  for (let k = 0; k < 3; k++) {
    const n = marks.length - 1, m = await look(ort, ses, squash(img, marks), n); g = trace(m.edge, m.wood.fill(1), n); const at = marks; px = v => { const i = Math.max(0, Math.min(n - 1, Math.floor(v))); return at[i] + (at[i + 1] - at[i]) * Math.min(1, v - i); };
    if (g.rings.length < 8) break; if (k < 2) marks = stretch(g.rings.map(r => px(r.mean)), img.width);
  }
  return { rings: g.rings.map(r => { const line = Array.from(r.r.slice(0, ROWS), px); return { sure: r.sure, at: line.reduce((a, b) => a + b, 0) / ROWS, r: line }; }), n: marks.length - 1, strip: true };
}
