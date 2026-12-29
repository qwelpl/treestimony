/* Reads the 14 core scans with the strip reader and adds the result to closeup/cores.json.
   node closeup/read.mjs FOLDER PIXELS_PER_MM, where FOLDER has NAME@PIXELS.bin files made by closeup/cores.py,
   and onnxruntime-web is installed. */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { readStrip } from './strip.js';
const ort = createRequire(process.env.ORT || import.meta.url)('onnxruntime-web'); ort.env.wasm.numThreads = 1;
const [, , dir, px] = process.argv, file = process.env.OUT || new URL('cores.json', import.meta.url), model = process.env.MODEL || new URL('strip.onnx', import.meta.url).pathname;
/* where the wood ends, in mm from the right edge of each scan, marked by eye like a person taps it in the app */
const BARK = 28, END = { '05a': 1158, '05b': 1172, '08a': 993, '08b': 1368, '11b': 1062, '21a': 1107, '23a': 967, '23b': 1295, '24b': 1083, '28b': 1172, '32a': 978, '36a': 1180, '48b': 1191, '58b': 1107 }, read = {};
for (const k in END) {
  const b = fs.readFileSync(`${dir}/00014${'0' + k}@${px}.bin`), w = b.readInt32LE(0), h = b.readInt32LE(4), g = await readStrip(ort, model, { data: new Uint8ClampedArray(b.buffer, b.byteOffset + 8, w * h * 4), width: w, height: h }, w - (BARK - END[k] / 50) * px);
  read[k] = { at: g.rings.map(r => +(r.at / px).toFixed(3)), sure: g.rings.map(r => +r.sure.toFixed(3)) };
}
const all = JSON.parse(fs.readFileSync(file)); all.read[px] = read; fs.writeFileSync(file, JSON.stringify(all));
