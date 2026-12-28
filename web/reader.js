/* Runs the ring reader on a photo: unrolls the log around its centre, asks the network
   where the ring edges and the wood are, and hands the maps to read.js. */
(function (root) {
  'use strict';
  const A = 256, R = 768, PAD = 16; let session = null;

  async function load(ort, model) {
    if (!session) session = ort.InferenceSession.create(model, { executionProviders: ['wasm'] }).catch(e => { session = null; throw e; });
    return session;
  }

  /* one row per direction, one column per step outwards, softened to the size of a step */
  function unroll(img, cx, cy, reach) {
    const { data, width: W, height: H } = img, out = new Float32Array(3 * (A + 2 * PAD) * R), step = reach / R, sub = Math.max(1, Math.round(step / .8)), P = R * (A + 2 * PAD);
    for (let b = 0; b < A + 2 * PAD; b++) {
      const t = ((b - PAD + A) % A) / A * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t);
      for (let i = 0; i < R; i++) {
        let r = 0, g = 0, l = 0;
        for (let k = 0; k < sub; k++) {
          const d = (i + (k + .5) / sub) * step, x = cx + c * d, y = cy + s * d, x0 = Math.floor(x), y0 = Math.floor(y);
          if (x0 < 0 || y0 < 0 || x0 + 1 >= W || y0 + 1 >= H) continue;
          const fx = x - x0, fy = y - y0, q = (y0 * W + x0) * 4, w = W * 4, a = (1 - fx) * (1 - fy), e = fx * (1 - fy), f = (1 - fx) * fy, h = fx * fy;
          r += data[q] * a + data[q + 4] * e + data[q + w] * f + data[q + w + 4] * h;
          g += data[q + 1] * a + data[q + 5] * e + data[q + w + 1] * f + data[q + w + 5] * h;
          l += data[q + 2] * a + data[q + 6] * e + data[q + w + 2] * f + data[q + w + 6] * h;
        }
        const j = b * R + i; out[j] = r / sub / 255 - .5; out[P + j] = g / sub / 255 - .5; out[2 * P + j] = l / sub / 255 - .5;
      }
    }
    return out;
  }

  async function maps(ort, ses, img, cx, cy, reach) {
    const o = await ses.run({ x: new ort.Tensor('float32', unroll(img, cx, cy, reach), [1, 3, A + 2 * PAD, R]) }), y = o.y.data, P = R * (A + 2 * PAD), n = A * R, off = PAD * R;
    return { edge: y.subarray(off, off + n), wood: y.subarray(P + off, P + off + n) };
  }

  /* img: ImageData, centre in its pixels. Looks twice: once to find the bark, once to read the rings. */
  async function read(ort, model, img, cx, cy, Reading) {
    const ses = await load(ort, model);
    let reach = Math.max(...[[0, 0], [img.width, 0], [0, img.height], [img.width, img.height]].map(p => Math.hypot(p[0] - cx, p[1] - cy))) * .85;
    let m = await maps(ort, ses, img, cx, cy, reach);
    const e = Array.from(Reading.edges(m.wood, A, R)).sort((a, b) => a - b), far = e[Math.floor(A * .97)];
    reach = Math.min(reach, far / R * reach * 1.06);
    m = await maps(ort, ses, img, cx, cy, reach);
    const g = Reading.rings(m.edge, m.wood, A, R), k = reach / R;
    for (const r of g.rings) { r.r = r.r.map(v => v * k); r.mean *= k; }
    return { rings: g.rings, cx, cy, edge: g.edge.map(v => v * k) };
  }

  /* first guess at the centre: ring edges all face it, so lines across them meet there */
  function centre(img) {
    const { data, width: W, height: H } = img, s = Math.max(W, H) / 220, w = Math.floor(W / s), h = Math.floor(H / s), g = new Float32Array(w * h), v = new Float32Array(w * h);
    const c = new Int32Array(w * h);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = Math.min(h - 1, Math.floor(y / s)) * w + Math.min(w - 1, Math.floor(x / s)), q = (y * W + x) * 4; g[i] += data[q] * .5 + data[q + 1] * .5; c[i]++; }
    for (let i = 0; i < g.length; i++) g[i] /= c[i] || 1;
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
      const i = y * w + x, dx = g[i + 1] - g[i - 1], dy = g[i + w] - g[i - w], m = Math.hypot(dx, dy); if (m < 4) continue;
      const k = Math.min(m, 25) / m;
      for (let t = -h * .5; t <= h * .5; t++) { const a = Math.round(x + dx / m * t), b = Math.round(y + dy / m * t); if (a >= 0 && b >= 0 && a < w && b < h) v[b * w + a] += k * m / (6 + Math.abs(t)); }
    }
    let best = 0, bx = w / 2, by = h / 2;
    for (let y = 4; y < h - 4; y++) for (let x = 4; x < w - 4; x++) { let t = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) t += v[(y + j) * w + x + i]; t *= 1 - .5 * Math.hypot(x / w - .5, y / h - .5); if (t > best) { best = t; bx = x; by = y; } }
    return [(bx + .5) * s, (by + .5) * s];
  }
  root.Reader = { read, centre, load, A, R };
})(self);
