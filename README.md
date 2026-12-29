# Treestimony

**A photo of a cut tree shows if its papers can be true.**

Chile banned cutting living alerce trees in 1976. Wood from trees that died before then can still be sold with a permit, so the year a tree died decides if its timber is legal. The Royal Botanic Garden Edinburgh writes that finding that year "can be problematic".

Trees keep their own record. A dry year leaves a thin ring and a good year leaves a wide one, and every tree in a forest gets the same mix in the same order. Treestimony reads the rings in a photo, lines them up with forests that have already been measured, and says the last year the tree was alive. If that is after the date on the papers, the papers can't be true.

| Photos of a load | False date caught (four years too early) | Honest date called false |
|---|---|---|
| 1 log | 29% (21 of 72) | 0 of 69 |
| 2 logs | 56% | 0 of 2,000 |
| 3 logs | 84% | 0 of 2,000 |
| 4 logs | 95% | 0 of 2,000 |
| 5 logs | 98% | 0 of 2,000 |

Every photo was read by a version of the reader that never trained on that tree. The first row is each photo on its own, and the 3 the app couldn't read count as missed. The other rows are loads drawn 2,000 times from the 69 photos it could read, one photo per tree, so they reuse the same 18 pines, all cut in 2024. All were matched to three small records from 32 other pines nearby.

## Try it
Open **https://qwelpl.github.io/treestimony/**

To run it yourself, serve the `web` folder. Nothing needs installing and photos never leave the device.
```
cd web && python3 -m http.server 8000
```

## How it works
1. **Read.** The photo is unrolled around the centre of the log, so rings become lines. A small neural network (1.3 MB, trained for this project) marks where one ring ends and the next begins. `web/read.js` joins the marks into closed rings that never cross.
2. **Compare.** Each ring width is compared with its neighbours, which leaves only good and bad years. `web/date.js` slides that pattern along the records of nearby forests, year by year.
3. **Doubt.** The app tries the log again with each ring taken away and each ring split in two, in case the reader got one wrong. A result has to hold through that.
4. **Weigh the load.** Logs cut together share a last year, so the app multiplies their chances. Part of every chance then moves to the year before and the year after, because logs cut together can share the same mistake of one ring. If the best match is only one year after the papers, the app stays quiet. In the sample load the four logs say 2023, 2018, 2024 and 2023 on their own, and together they say 2023.
5. **Answer.** The app only says papers are false when it is at least 95% sure. Otherwise it says it can't tell and asks for another log. If the rings in a photo are too faint, it refuses to guess.

Stripping off bark and outer wood removes the newest rings. That makes a tree look older, never younger, so a ring that grew after the date on the papers still counts.

`web/rings.onnx`, the reader in the app, is the T6 one from `ml/folds`. It never trained on any T6 tree, and all four sample logs are T6 trees.

## Has this been done before?
Yes, in the lab. Wolodarsky-Franke and Lara ([Dendrochronologia, 2005](https://www.researchgate.net/publication/222736376_The_role_of_forensic_dendrochronology_in_the_conservation_of_alerce_Fitzroya_cupressoides_Molina_Johnston_forests_in_Chile)) dated illegal alerce cuts in Chile with tree rings. Treestimony does a rougher version of that from a photo, in a browser, so someone at the roadside can choose which loads a lab should see.

## Is it guessing a recent year?
`sim/control.mjs` checks. With the rings of the test photos shuffled, five logs caught 4% of false dates instead of 98%. With one to five outer rings taken off every log, as if the trees had been cut sooner, the answer moved back by exactly that many years in 75% to 95% of loads, and at most 1 of 2,000 honest dates were called false.

## Were the settings picked to suit the test?
The six pines whose names start with T0 helped tune the app and are left out of the photo test. Two rules in `web/date.js` came later, after we had seen the results. One moves part of every chance to the years next to it, and the other stays quiet over a gap of one year. Before them, 2 of 2,000 honest five log loads were called false. With them it is none, so that number still needs a fresh set of logs to confirm it.

## How we use Graphify
A tool that calls papers false has to show its working. `npm run graph` runs [Graphify](https://github.com/Graphify-Labs/graphify) on this repository, then `graph/build.js` follows every claim the page makes along Graphify's call links, from the function that shows it to the function that works it out, and adds the tests that cover it. The page draws that path on the map of the whole project. If a claim loses its path or its test, the build stops. This shows where an answer comes from. It doesn't show that the answer is right, and the tests do that part. Tapping a piece of code on the map does the reverse and lists the claims that rest on it.

The build also prints every function that holds up a claim and isn't reached by a unit test. That is how we found that `read()` and `unroll()` had none, and `test/reading.test.js` now has one. `askRings()` was on that list too, so we moved it into `web/ask.js` and wrote a test for it. `askMine()` is still there because only the Chrome tests in `test/page.test.js` reach it, through real clicks that Graphify can't see.

The data source named at the end of each path is written by hand in `graph/data.json`, and so are the first and last function of each path and the links from one sentence to another. Everything between is found by Graphify.

## Results
The size of the lie matters. Five logs caught 75% of dates two years too early, 94% at three years and 99% at six. It almost never calls a lie of one year. Five logs gave the exact last year in 79% of loads, so the app is better at saying papers are wrong than at naming the year. The honest date is the year the trees really stopped growing.

**By group.** The trees come from three groups of six. Four logs from one group caught 98%, 94%, 96% of dates four years too early, with no honest load called false. The exact year came out in 93%, 32%, 91% of them, so in one group the app often knew the papers were wrong but not the exact year.

**Photos.** 72 photos, 18 trees. The reader found 1,246 of 1,352 rings traced by hand, plus 75 that are not in the tracing. One photo gave the exact last year 35 times out of 72. With the photos shrunk to 80% and 60% that was 29 both times, and five logs still caught 97% and 98%. Loads were made up by drawing one photo each from different trees, 2,000 times per size.

**Alerce.** 29 of 36 real alerce records were shown to run past 1976, from 150 measured ring widths each. 34 of them grew in Argentina and 2 in Chile, all checked against the date of Chile's ban. In 159 older cases, made by cutting the records back to a year before 1976, none were wrongly accused. That is 36 records and not all 38 because two of the four Chilean trees have fewer than 150 rings. The trees run 9 to 35 years past the ban, so that is the size of the lie being caught.

With 80 rings, all 38 records and more of the cut back cases are long enough. There it caught 14 of 38 and wrongly accused 1 of 210.

**Where alerce breaks down.** `sim/limits.mjs` takes outer wood off the alerce records. With 2 rings left after 1976 it still caught 32 of 36, and with one left it caught none, because it never speaks over a gap of one year. Everything grown after 1976 was between 1.3 and 26.8 mm of wood, 8.4 mm in the middle, so taking off that much beats it. Old forest records matter less. When we stopped them 40 years before the tree did, it still caught 30 of 36.

**Where the pines break down.** The nearby pine records stop in 2021 and the trees were cut in 2024. If the records stopped in 2019, five logs would have caught 69%, and if they stopped in 2017, 12%. With the public archive alone the app answered for 0 of 72 photos.

**The world.** 1,200 checks for each ring count, on trees never used for tuning and never compared with their own forest.

| Rings | Exact year | Date ten years too early caught | Honest date called false |
|---|---|---|---|
| 30 | 34% | 15% | 0 of 1,200 |
| 50 | 55% | 29% | 1 of 1,200 |
| 80 | 75% | 51% | 2 of 1,200 |
| 120 | 84% | 67% | 3 of 1,200 |

More rings bring a few more false accusations because the app speaks up more often. With 30 rings it mostly stays quiet.

Run them again. The first three work from this repository alone. The photo test needs the UruDendro4 photos from Zenodo record 15653340, `playwright-core` and Chrome.
```
node sim/measure.js
node sim/loads.mjs sim/photos.json
node sim/limits.mjs
python sim/photos.py UruDendro4.zip photos
node sim/photos.mjs http://127.0.0.1:8000/ photos
node sim/control.mjs http://127.0.0.1:8000/
```

## What it can't do
- Read rough saw cuts. We set the limit with 24 Finnish saw logs, and it refused all 14 new ones.
- Date a tree with no measured forest nearby, which rules out most of the tropics, or a young tree away from our own records.
- Always settle it from one log, or call papers false over a gap of one year.
- Catch someone who takes off the outer wood. On half of our alerce records, everything grown after 1976 was less than 9 mm of wood.
- Prove papers right.
- Vouch for photos of alerce yet. The photo test was clean pine discs from one district in Uruguay.

## Data and credits
- Photos and traced rings by the UruDendro project (UruDendro 1, 2 and 4 on Zenodo, records 15110647, 15652452 and 15653340, CC BY 4.0).
- Photos of 38 rough saw logs by Holmström and Raatevaara, 2022 (Zenodo record 7281916, CC BY 4.0), 24 used to set the limit for photos the app can't read and 14 to check it. Results are in `sim/rough.json`.
- Ring widths from the International Tree-Ring Data Bank, NOAA National Centers for Environmental Information, through the tidy copy at huggingface.co/datasets/taziksh/itrdb-tree-rings (snapshot of October 28, 2026). We couldn't compare that copy with NOAA's own files. `data/sources.txt` has its fingerprints. `web/ref/forests.json` keeps the study number of every forest, and `https://www.ncei.noaa.gov/access/paleo-search/study/<number>` leads to the people who measured it.
- Alerce facts from the Royal Botanic Garden Edinburgh's Threatened Conifers site.
- Map outline from Natural Earth. Fonts are Young Serif, Instrument Sans and Courier Prime (SIL Open Font License). ONNX Runtime Web runs the network (MIT).
- The code is under the MIT licence. Photos and data keep the licences named here.
- Built with help from Claude, which wrote much of the code, tests and page.

## Run the tests
```
npm test
```
