# Treestimony

**A photo of a cut tree shows if its papers can be true.**

Chile banned cutting living alerce trees in 1976. Wood from trees that died before then can still be sold with a permit, so the year a tree died decides if its timber is legal. The Royal Botanic Garden Edinburgh writes that finding that year "can be problematic".

Trees keep their own record. A dry year leaves a thin ring and a good year leaves a wide one, and every tree in a forest gets the same mix in the same order. Treestimony reads the rings in a photo, lines them up with forests that have already been measured, and says the last year the tree was alive. If that is after the date on the papers, the papers can't be true.

**Try it at https://qwelpl.github.io/treestimony/**

## What we found
| Photos of a load | False date caught (four years too early) | Honest date called false |
|---|---|---|
| 1 log | 29% (21 of 72) | 0 of 69 |
| 2 logs | 56% | 0 of 2,000 |
| 3 logs | 84% | 0 of 2,000 |
| 4 logs | 95% | 0 of 2,000 |
| 5 logs | 98% | 0 of 2,000 |

Every photo was read by a version of the reader that never trained on that tree. The first row is each photo on its own, and the 3 the app couldn't read count as missed. The other rows are loads drawn 2,000 times from the 69 photos it could read, one photo per tree, so they reuse the same 18 pines, all cut in 2024. All were matched to three small records from 32 other pines nearby.

Eighteen trees is a small test. Drawing the trees again at random, 95 times out of 100 one log catches 18 to 40%, four logs 88 to 99% and five logs 94 to 100%. The zeros came after we changed two rules in `web/date.js`. Before that, 2 of 2,000 honest loads of five were called false. So we then left the rules alone and tried trees from two other countries. These young pines have too few rings for the public records alone, which caught 46% of false dates in that second test.

**931 trees it had never met.** Once the rules were set we tried open data from Belgium and Finland, 360 Douglas firs and 571 pines, spruces and larches. These are ring widths measured by scientists, not photos, and we put in misread rings as often as our reader makes them. No tree was compared with its own stand. Papers don't always come off by four years, so the table has other sizes too.

**Single trees.** With public records alone, none of the 931 were called false when the date was honest. With 15 measured trees nearby it was 3 of 708, which is why the app asks for the whole load. Only 708 count there because the other trees had no second stand of their kind within 120 km.

**Loads of five from one stand.** What matters is if anyone has measured trees nearby.

| Loads of five, compared with | 2 years too early | 3 | 4 | 6 | 10 | Honest load called false |
|---|---|---|---|---|---|---|
| Public records alone | 43% | 46% | 46% | 46% | 46% | 2 of 3,500 |
| 10 measured trees from one stand nearby | 79% | 85% | 85% | 85% | 87% | 0 of 3,500 |
| 15 trees from three stands | 89% | 96% | 96% | 96% | 97% | 2 of 3,500 |
| 30 trees from three stands | 91% | 98% | 98% | 98% | 98% | 3 of 3,500 |

Nearby means within 120 km, the same kind of tree, and records that stop two years before the logs were cut. The two honest loads of five called false show up both with public records alone and with 15 trees. In forests like these, an inspector's office could cover a district by measuring ten to fifteen trees.

**Could a photo do this for alerce?** Not a photo of the whole log. Alerce rings are about 0.4 mm wide, so a phone gets about 4 pixels across each. We tested 14 real spruce cores at six levels of sharpness, and the reader needs about 20. A close-up about 7 cm wide would do it. We trained a second reader for close-ups, and it gets about 97% of rings right at that sharpness, but it named the right year on only 7 of the 14 cores, so we kept it out of the app. It's all in [closeup](closeup/README.md).

More results, with everything that went wrong, are in [sim/README.md](sim/README.md).

## What it can't do
- Read rough saw cuts. We set the limit with 24 Finnish saw logs, and it refused all 14 new ones.
- Date a tree with no measured forest nearby, which rules out most of the tropics, or a young tree unless someone has measured trees nearby.
- Always settle it from one log, or call papers false over a gap of one year.
- Catch someone who takes off the outer wood. On half of our alerce records, everything grown after 1976 was less than 9 mm of wood.
- Prove papers right.
- Date an alerce from a photo of the whole log. Its rings are so thin that it would take a close-up about 7 cm wide, and our reader for those isn't good enough yet.
- Promise the same on a truck. The photo test was clean pine discs from one district in Uruguay.

## Run it
Serve the `web` folder. Nothing needs installing and photos never leave the device.
```
cd web && python3 -m http.server 8000
```

## How it works
1. **Read.** The photo is unrolled around the centre of the log, so rings become lines. A small neural network (1.3 MB, trained for this project) marks where one ring ends and the next begins. `web/read.js` joins the marks into closed rings that never cross.
2. **Compare.** Each ring width is compared with its neighbours, which leaves only good and bad years. `web/date.js` slides that pattern along the records of nearby forests, year by year.
3. **Doubt.** The app tries the log again with each ring taken away and each ring split in two, in case the reader got one wrong. A result has to hold through that.
4. **Weigh the load.** Logs cut together share a last year, so the app multiplies their chances. Part of every chance then moves to the year before and the year after, because logs cut together can share the same mistake of one ring. If the best match is only one year after the papers, the app stays quiet. In the sample load the four logs say 2023, 2018, 2024 and 2023 on their own, and together they say 2023.
5. **Use your own trees.** Where no public records exist, the page takes ring widths someone has measured, as a table or as the .rwl file tree ring labs use. `web/record.js` turns them into a record the same way.
6. **Answer.** The app only says papers are false when it is at least 95% sure. Otherwise it says it can't tell and asks for another log. If the rings in a photo are too faint, it refuses to guess.

Stripping off bark and outer wood removes the newest rings. That makes a tree look older, never younger, so a ring that grew after the date on the papers still counts.

`web/rings.onnx`, the reader in the app, is the T6 one from `ml/folds`. It never trained on any T6 tree, and all four sample logs are T6 trees.

## Has this been done before?
Yes, in the lab. Wolodarsky-Franke and Lara ([Dendrochronologia, 2005](https://www.researchgate.net/publication/222736376_The_role_of_forensic_dendrochronology_in_the_conservation_of_alerce_Fitzroya_cupressoides_Molina_Johnston_forests_in_Chile)) dated illegal alerce cuts in Chile with tree rings. Treestimony does a rougher version of that from a photo, in a browser, so someone at the roadside can choose which loads a lab should see.

## How we use Graphify
A tool that calls papers false has to show its working. `npm run graph` runs [Graphify](https://github.com/Graphify-Labs/graphify) on this repository, then `graph/build.js` follows every claim the page makes along Graphify's call links, from the function that shows it to the function that works it out, and adds the tests that cover it. The page draws that path on the map of the whole project. If a claim loses its path or its test, the build stops. This shows where an answer comes from. It doesn't show that the answer is right, and the tests do that part. Tapping a piece of code on the map does the reverse and lists the claims that rest on it.

The build also prints every function that holds up a claim and isn't reached by a unit test. That is how we found that `read()` and `unroll()` had none, and `test/reading.test.js` now has one. `askRings()` was on that list too, and so was the code that weighs a load, so we moved both into `web/ask.js` and wrote tests for them. `askMine()` is still there because only the Chrome tests in `test/page.test.js` reach it, through real clicks that Graphify can't see.

The data source named at the end of each path is written by hand in `graph/data.json`, and so are the first and last function of each path and the links from one sentence to another. Everything between is found by Graphify.

## Which year does a ring belong to?
In Uruguay, Argentina and Chile the growing season runs over new year. Tree ring archives name a ring there for the year it began, so a ring never looks newer than it is. The pines in the photo test were cut between April and July 2024, after the 2023 ring grew and before the 2024 one began. So 2023 is their last ring. The page only asks for the year on the papers, so it allows for a cut late in that year, when the ring with that year's name had already started. Someone who names rings the other way would be one year off, and the app never calls papers false over one year.

## Data and credits
- Photos and traced rings by the UruDendro project (UruDendro 1, 2 and 4 on Zenodo, records 15110647, 15652452 and 15653340, CC BY 4.0).
- The three local records come from 32 other pines in Rivera, 7 from plantation F and 7 from plantation L (UruDendro 1) and 18 from Curticeiras (UruDendro 2). They were cut earlier than the test trees, their records stop between 2018 and 2021, and none of them is in the photo test. `ml/local.js` builds them.
- New trees from Belgium (Zenodo record 16736963) and Finland (18655673), both CC BY 4.0. `sim/fresh.py` turns them into `data/fresh_trees.json`.
- Spruce core scans and hand measurements by Poláček and others (Zenodo record 7981462, CC BY 4.0), used only in `closeup`.
- Photos of 38 rough saw logs by Holmström and Raatevaara, 2022 (Zenodo record 7281916, CC BY 4.0), 24 used to set the limit for photos the app can't read and 14 to check it. Results are in `sim/rough.json`.
- Ring widths from the International Tree-Ring Data Bank, NOAA National Centers for Environmental Information, through the tidy copy at huggingface.co/datasets/taziksh/itrdb-tree-rings (snapshot of October 28, 2026). We couldn't compare that copy with NOAA's own files. `data/sources.txt` has its fingerprints. `web/ref/forests.json` keeps the study number of every forest, and `https://www.ncei.noaa.gov/access/paleo-search/study/<number>` leads to the people who measured it.
- Alerce facts from the Royal Botanic Garden Edinburgh's Threatened Conifers site.
- Map outline from Natural Earth. Fonts are Young Serif, Instrument Sans and Courier Prime (SIL Open Font License). ONNX Runtime Web runs the network (MIT).
- The code is under the MIT licence. Photos and data keep the licences named here.
- The piano in the video is an original piece, played on samples of the Salamander Grand Piano by Alexander Holm (CC BY 3.0).
- I used Claude Code to help write the code, mainly the user interface and parts of the backend. The core idea, the approach, and the design decisions were mine. It was also used to help create the demo video, which I directed and revised.

## Run the tests
```
npm test
```
