# How close must a photo of an alerce be?

The alerce test in the app uses ring widths that scientists measured. We wanted to know if a phone photo could do the same job, so we built a second reader for close-ups of thin rings and tried it on real wood.

**The wood.** 14 spruce cores from one plot in Romania, scanned and shared by Poláček and others ([Zenodo 7981462](https://zenodo.org/records/7981462), CC BY 4.0). People measured 1,577 of their rings by hand. The reader never trained on that plot. We made the scans less and less sharp, saved them as JPEG photos, and counted the rings it missed or saw twice.

| Pixels across a typical ring | Rings missed or seen twice |
|---|---|
| under 6 | 43% |
| 6 to 10 | 19% |
| 10 to 15 | 8% |
| 15 to 20 | 4% |
| 20 to 30 | 3% |
| 30 or more | 2% |

**What that means for alerce.** Alerce grows very slowly. The rings in our 36 records are 0.37 mm wide in the middle case, against 1.11 mm for these spruces. A 4,000 pixel photo of a whole log 40 cm across gives each alerce ring about 4 pixels, which is far too few. For 20 pixels per ring the photo has to be a close-up about 7 cm wide, with the bark at one end. That would show close to 200 rings.

**Can it date them?** Not well enough yet. With ring widths from other trees in the plot, the sharpest scans gave the right last year on 7 of 14 cores, and 1 honest date was called false. With public records alone it was 5 of 14. When we gave the same method the widths people had measured, it got the year right on 11 of 14, so the reading is the weak part and not the records. That is why close-ups are not in the app.

One core is worth a warning. Its rings were 0.33 mm wide, about like an alerce, and even at 50 pixels per mm the reader missed 18 of 88. The hand measurements end in 2018 and the scans show one more unfinished ring, so we counted 2019 as the right answer. We chose how finely the reader looks after seeing these cores, so expect new wood to be a little harder.

## What is here
- `strip.js` reads a close-up, `slide.js` dates it and can slip past a missed ring, `ask.js` joins the two.
- `strip.onnx` is the reader, trained by `train.py`.
- `cores.json` has every ring edge it found and the hand measurements. `node closeup/measure.mjs` turns that into `results.json` in about two minutes.
- `cores.py` and `read.mjs` make `cores.json` again from the scans. `tune.mjs` set the numbers in `slide.js` on archive trees.
