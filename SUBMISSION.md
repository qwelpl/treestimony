# Treestimony, Devpost text

**Title** Treestimony

**Tagline** A photo of a cut tree shows if its papers can be true.

**Try it** https://qwelpl.github.io/treestimony/

**Code** https://github.com/qwelpl/treestimony

## Inspiration
Chile banned cutting living alerce trees in 1976. They can live more than 3,600 years. Wood from alerces that died before 1976 can still be sold with a permit.

So one date decides if a truck of timber is legal. The Royal Botanic Garden Edinburgh says finding that date "can be problematic", and that forests have been set on fire on purpose to make more dead wood to sell.

Tree rings can settle it, and scientists in Chile already use them. [A 2005 paper](https://www.researchgate.net/publication/222736376_The_role_of_forensic_dendrochronology_in_the_conservation_of_alerce_Fitzroya_cupressoides_Molina_Johnston_forests_in_Chile) says exact dates give "strong evidence for prosecution in the legal enforcement of the ban". In 2004 [a Chilean report](https://www.terram.cl/descargar/recursos_naturales/forestal/rpp_-_reporte_de_politicas_publicas/RPP-15-La-tala-ilegal-de-alerce-La-responsabilidad-de-Conaf.pdf) told of a university study of two districts, where about 70% of the dead alerce was dated to after 1976. The forest agency disputed how that study was done.

A lab can't look at every truck. Treestimony is for the step before the lab, choosing which loads to send. The cutting hasn't stopped either. Chile's forest agency reported [eight illegal alerce cuts](https://www.ciperchile.cl/2024/06/24/nuevas-amenazas-contra-alerces/) from 2021 to 2023.

A permit can say anything. The tree was there.

## What it does
Take a photo of the cut end of a log and type in the year on its papers. Treestimony marks the rings, works out the last year the tree was growing, and tells you if the papers can be true.

You can try it on the first screen. A real pine log comes with a made up permit that says 2019. Tap once and its rings light up year by year, then keep going in red until 2023. That log was really cut in 2024, before that year's ring began, so 2023 is right. It is one of the clearest logs in our test. The reader in the app never trained on any of the four sample trees.

Many logs are harder to read, so you can add more from the same load. Logs cut together share a last year. In our sample load the four logs say 2023, 2018, 2024 and 2023 on their own. Weighed together they say 2023, which is right.

You leave with an evidence sheet that has the photo, the red rings and the result. It also has fingerprints of the photo, the ring reader and the records, so a lab can repeat the same check.

**Where there are no records.** Someone can add ring widths they measured, as a table or the file type tree ring labs use. The page turns them into a record for that place. Ten trees from one stand nearby were enough to go from 46% to 85% of false dates caught.

**Who it's for.** Anyone who checks timber on the road or at a sawmill. They clean the ends of four or five logs, photograph each one, and see if the load is worth stopping. The sheet goes to a tree ring lab.

## Why plants
The plant is the witness. A dry year leaves a thin ring and a good year leaves a wide one, and trees in the same forest share the pattern. Every tree keeps a dated record of its own life that nobody can rewrite. [INTERPOL and the UN Environment Programme](https://www.interpol.int/en/News-and-Events/News/2012/Illegal-logging-nets-organized-crime-up-to-100-billion-dollars-a-year-INTERPOL-UNEP-report-reveals) estimated in 2012 that illegal logging makes up 15 to 30 percent of the global timber trade.

## How we built it
**Reading.** The app unrolls the photo around the centre of the log, so the rings turn into lines. A 1.3 MB neural network trained for this project marks the ring edges. Our own search joins them into closed rings that never cross, even around knots.

**Dating.** We turned the International Tree-Ring Data Bank into a 1.4 MB file with the good and bad years of 6,409 forests. The app slides the log's pattern along the nearest ones and gives every year a chance. That archive has no pines near the ones in our photos, so we also built three small records from 32 other pines there, cut earlier and photographed or measured by the same project. All our photo results use those three.

**Doubting.** It tries again with every ring taken away and every ring split in two, in case the photo fooled it. It speaks up only when it is still 95% sure. If the best match is only one year after the papers it stays quiet, because one missed ring could explain that.

It all runs in the browser. Photos never leave the device.

## How we use Graphify
An app that calls papers false has to show its work. We run Graphify on our own code and use its graph inside the product. Under every result you can pick a sentence, such as "Its last ring fits 2023 best", and follow it through the functions that worked it out to the test that covers them. The path lights up on a map of the whole project.

It works backwards too. Tap any piece of code on the map and the page lists the sentences that would fall if that code were wrong.

The build follows those paths each time. We took out one function call to test it, and the build stopped with "No path from askRings to agree". The map shows where an answer comes from. It can't show that the answer is right, so the tests do that part.

It also changed the project. Graphify showed that the code that unrolls the photo held up our claims and had no test of its own, so we wrote one. The first and last function of each path, which sentences lean on each other and the data source at the end are written by hand. Graphify finds the rest.

## Results
Four clean logs caught 95% of dates that were four years too early, and no honest load was called false in our test. That was with our own ring records of 32 pines nearby, which is the best case. Public records alone could date none of these young pines, because they have about 20 rings and the app needs 34 without records nearby. Those trees all came from one place, so we also asked 931 trees from two other countries.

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

**When it says it's 95% sure, is it?** We asked about every date from ten years too early to nine years too late, so half of them couldn't be true. On the photos it called 207 dates false from single logs, all of them right, and 17,328 from loads of five, all of them right. On the new trees with public records it was 2,516 from single trees, all of them right, and 14,434 from loads, 99.8% of them right. These counts reuse the same trees with many dates, so they are far from independent. Naming the exact year is a different matter. 5 photos put 95% on one exact year, and 2 of those were wrong, so the app only ever claims to be sure that a tree was alive after a date.

**Is it just guessing a recent year?** We ran two checks. With the rings of the same photos shuffled, five logs caught 4% instead of 98%. Then we took one to five outer rings off every log, as if the trees had been cut sooner. The answer moved back by exactly that many years in 75% to 95% of loads.

We also asked alerce. 29 of 36 real alerce records were shown to run past 1976, from 150 measured ring widths each. 34 of them grew in Argentina and 2 in Chile, all checked against the date of Chile's ban. In 159 older cases, made by cutting the records back to a year before 1976, none were wrongly accused.

## Challenges
Our first reader kept missing one ring, the last one, and that is the one that matters. One set of training photos had left it unmarked, because those trees were cut while it was still growing, and the network had learned to ignore it.

Even after we fixed that, a single photo was often a year off. Asking for the whole load was the answer, because one bad log can't outvote the good ones.

## What it can't do yet
- One log often isn't enough. A single photo gave the exact year in 35 of 72 tries. In one of our three groups of trees, even four logs gave the exact year only 32% of the time, though they still caught the false dates.
- It needs a clean or sanded cut. We used 24 photos of rough saw logs from Finland to set the limit, and then it refused all 14 new ones.
- It needs measured forests nearby. Few records come from the tropics.
- The photo test used cleaned pine discs from one district in Uruguay, and we drew the loads from them ourselves. It has not been tried on a truck or on alerce photos. The photo table comes from only 18 trees. The new trees were measured by scientists, not read from photos, though we added the mistakes our reader makes.
- The alerce test used ring widths measured by scientists, not photos. Alerce rings are about 0.4 mm wide, so a phone photo of a whole log gives each one about 4 pixels. We tested real spruce cores at six levels of sharpness, and the reader needs about 20.
- Someone can hide the newest rings by taking off the outer wood. On half of our alerce records, everything grown after 1976 was less than 9 mm of wood. So a photo should show the bark. The app can't clear a log that has no bark.
- Rings that agree with the papers don't prove them right. A result is a reason to call a tree ring lab, not proof on its own.

## What's next
First, close-ups. A photo about 7 cm wide would be sharp enough for alerce. We already trained a reader for that and tried it on 14 real spruce cores. It got about 97% of the rings right, but the right year on only 7 of them, so it isn't in the app yet. Then rough saw cuts, so nobody has to clean the log, and photos of real alerce, taken with people who inspect timber in Chile.

## Built with
JavaScript, Python, PyTorch, ONNX Runtime Web, Graphify, OpenCV, HTML canvas

## Credits
Photos by the UruDendro project, Finnish saw logs by Holmström and Raatevaara, and spruce cores by Poláček and others, all CC BY 4.0. Ring widths from the International Tree-Ring Data Bank, NOAA, and from open datasets of Belgian and Finnish trees, and the scientists who shared them. The piano in the video is an original piece played on samples of the Salamander Grand by Alexander Holm (CC BY 3.0). I used Claude Code to help write the code, mainly the user interface and parts of the backend. The core idea, the approach, and the design decisions were mine.
