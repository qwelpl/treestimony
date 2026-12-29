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

You can try it on the first screen. A real pine log comes with a made up permit that says 2019. Tap once and its rings light up year by year, then keep going in red until 2023. That log was really cut in 2024, before that year's ring was done, so 2023 is right. It is one of the clearest logs in our test. The reader in the app never trained on any of the four sample trees.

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

**931 trees it had never met.** Once the rules were set we tried open data from Belgium and Finland, 360 Douglas firs and 571 pines, spruces and larches. These are ring widths measured by scientists, not photos, and we put in misread rings as often as our reader makes them. No tree was compared with its own stand. With public records alone it called none of the 931 false when the date was honest. For loads of five from one stand, what matters is if anyone has measured trees nearby.

| Compared with | False date caught (four years too early) | Honest load called false |
|---|---|---|
| Public records alone | 46% | 2 of 3,500 |
| 10 measured trees from one stand nearby | 85% | 0 of 3,500 |
| 15 trees from three stands | 96% | 2 of 3,500 |
| 30 trees from three stands | 98% | 3 of 3,500 |

Nearby means within 120 km, the same kind of tree, and records that stop two years before the logs were cut. One tree on its own was wrongly called false 3 times in 708 with the 15 trees, which is why the app asks for the whole load. In forests like these, an inspector's office could cover a district by measuring ten to fifteen trees.

**Is it just guessing a recent year?** We ran two checks. With the rings of the same photos shuffled, five logs caught 4% instead of 98%. Then we took one to five outer rings off every log, as if the trees had been cut sooner. The answer moved back by exactly that many years in 75% to 95% of loads.

We also asked alerce. 29 of 36 real alerce records were shown to run past 1976, from 150 measured ring widths each. 34 of them grew in Argentina and 2 in Chile, all checked against the date of Chile's ban. In 159 older cases, made by cutting the records back to a year before 1976, none were wrongly accused.

## Challenges
Our first reader kept missing one ring, the last one, and that is the one that matters. One set of training photos had left it unmarked, because those trees were cut while it was still growing, and the network had learned to ignore it.

Even after we fixed that, a single photo was often a year off. Asking for the whole load was the answer, because one bad log can't outvote the good ones.

## What it can't do yet
- One log often isn't enough. A single photo gave the exact year in 35 of 72 tries. In one of our three groups of trees, even four logs gave the exact year only 32% of the time, though they still caught the false dates.
- It needs a clean or sanded cut. We used 24 photos of rough saw logs from Finland to set the limit, and then it refused all 14 new ones.
- It needs measured forests nearby. Few records come from the tropics.
- The photo test used cleaned pine discs from one district in Uruguay, and we drew the loads from them ourselves. It has not been tried on a truck or on alerce photos. We changed two rules after seeing 2 of 2,000 honest five log loads called false, so the zeros in that table are not proof. The new trees were measured by scientists, not read from photos, though we added the mistakes our reader makes. On trees from around the world with 120 rings, 3 of 1,200 honest dates were called false.
- The alerce test used ring widths measured by scientists, not photos.
- Someone can hide the newest rings by taking off the outer wood. On half of our alerce records, everything grown after 1976 was less than 9 mm of wood. So a photo should show the bark. If two rings after 1976 are left, that was enough to catch about 31 of 36.
- Rings that agree with the papers don't prove them right. A result is a reason to call a tree ring lab, not proof on its own.

## What's next
First, teach it to read rough saw cuts, so nobody has to clean the log. Then photos of real alerce, taken with people who inspect timber in Chile.

## Built with
JavaScript, Python, PyTorch, ONNX Runtime Web, Graphify, OpenCV, HTML canvas

## Credits
Photos by the UruDendro project, and Finnish saw logs by Holmström and Raatevaara, both CC BY 4.0. Ring widths from the International Tree-Ring Data Bank, NOAA, and from open datasets of Belgian and Finnish trees, and the scientists who shared them. Built with help from Claude, which wrote much of the code and helped with this text.
