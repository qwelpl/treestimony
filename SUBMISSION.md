# Treestimony, Devpost text

**Title** Treestimony

**Tagline** A photo of a cut tree shows if its papers can be true.

## Inspiration
Chile banned cutting living alerce trees in 1976. They can live more than 3,600 years. Wood from alerces that died before 1976 can still be sold with a permit.

So one date decides if a truck of timber is legal. The Royal Botanic Garden Edinburgh says finding that date "can be problematic", and that forests have been set on fire on purpose to make more dead wood to sell.

This still happens. Chile's forest agency reported [eight illegal alerce cuts](https://www.ciperchile.cl/2024/06/24/nuevas-amenazas-contra-alerces/) from 2021 to 2023, and since 2022 [a Chilean law](https://insightcrime.org/news/how-illegal-logging-became-national-security-crisis-chile/) punishes people who trade wood with false papers. Tree rings can settle an argument like this. In Colombia, scientists used rings and radiocarbon on felled teak trees, and [the result agreed with the owner](https://doi.org/10.1017/RDC.2020.30) about when they were planted.

A permit can say anything. The tree was there.

## What it does
Take a photo of the cut end of a log and type in the year on its papers. Treestimony marks the rings, works out the last year the tree was growing, and tells you if the papers can be true.

You can try it on the first screen. A real pine log comes with a made up permit that says 2019. Tap once and its rings light up year by year, then keep going in red until 2023. That log was really cut in 2024, before that year's ring was done, so 2023 is right. It is one of the clearest logs in our test. The reader in the app never trained on any of the four sample trees.

Many logs are harder to read, so you can add more from the same load. Logs cut together share a last year. In our sample load the four logs say 2023, 2018, 2024 and 2023 on their own. Weighed together they say 2023, which is right.

You leave with an evidence sheet that has the photo, the red rings, the result and a fingerprint of the photo, ready to send to someone who can check the load.

**Who it's for.** Anyone who checks timber on the road or at a sawmill. They clean the ends of four or five logs, photograph each one, and see if the load is worth stopping. The sheet goes to a tree ring lab.

## Why plants
The plant is the witness. A dry year leaves a thin ring and a good year leaves a wide one, and trees in the same forest share the pattern. Every tree keeps a dated record of its own life that nobody can rewrite. INTERPOL and the UN Environment Programme estimated in 2012 that illegal logging makes up 15 to 30 percent of the global timber trade.

## How we built it
**Reading.** The app unrolls the photo around the centre of the log, so the rings turn into lines. A 1.3 MB neural network trained for this project marks the ring edges. Our own search joins them into closed rings that never cross, even around knots.

**Dating.** We turned the International Tree-Ring Data Bank into a 1.4 MB file with the good and bad years of 6,409 forests. The app slides the log's pattern along the nearest ones and gives every year a chance. That archive has no pines near the ones in our photos, so we also built three small records from 32 other pines there. All our photo results use those three.

**Doubting.** It tries again with every ring taken away and every ring split in two, in case the photo fooled it. It speaks up only when it is still 95% sure. If the best match is only one year after the papers it stays quiet, because one missed ring could explain that.

It all runs in the browser. Photos never leave the device.

## How we use Graphify
An app that calls papers false has to show its work. We run Graphify on our own code and use its graph inside the product. Under every result you can pick a sentence, such as "Its last ring fits 2023 best", and follow it through the functions that worked it out to the test that covers them. The path lights up on a map of the whole project.

It works backwards too. Tap any piece of code on the map and the page lists the sentences that would fall if that code were wrong.

The build follows those paths each time. We took out one function call to test it, and the build stopped with "No path from askRings to agree". So the page can't point at code that isn't there.

It also changed the project. Graphify showed that the code that unrolls the photo held up our claims and had no test of its own, so we wrote one. The first and last function of each path, which sentences lean on each other and the data source at the end are written by hand. Graphify finds the rest.

## Results
| Photos of a load | False date caught (four years too early) | Honest date called false |
|---|---|---|
| 1 log | 29% | 0 of 69 |
| 2 logs | 56% | 0 of 2,000 |
| 3 logs | 84% | 0 of 2,000 |
| 4 logs | 95% | 0 of 2,000 |
| 5 logs | 98% | 0 of 2,000 |

The size of the lie matters. Five logs caught 75% of dates two years too early, 94% at three years and 99% at six. It almost never calls a lie of one year. Five logs gave the exact last year in 79% of loads, so the app is better at saying papers are wrong than at naming the year.

Measured on 72 photos of 18 real pines cut in 2024. Every photo was read by a version of the reader that never trained on that tree. All of them were matched to three small records from 32 other pines nearby. The first row is each photo on its own. The other rows are loads we drew 2,000 times from the 69 photos the app could read, one photo per tree, so they reuse the same 18 trees. The honest date is the year the trees really stopped growing.

**Is it just guessing a recent year?** We ran two checks. With the rings of the same photos shuffled, five logs caught 4% instead of 98%. Then we took one to five outer rings off every log, as if the trees had been cut sooner. The answer moved back by exactly that many years in 75% to 95% of loads.

We also asked alerce. 29 of 36 real alerce records were shown to run past 1976, from 150 measured ring widths each. 34 of them grew in Argentina and 2 in Chile, all checked against the date of Chile's ban. In 159 older cases, made by cutting the records back to a year before 1976, none were wrongly accused. With 80 rings it caught 14 of 38 and wrongly accused 1 of 210.

## Challenges
Our first reader kept missing one ring, the last one, and that is the one that matters. One set of training photos had left it unmarked, because those trees were cut while it was still growing, and the network had learned to ignore it.

Even after we fixed that, a single photo was often a year off. Asking for the whole load was the answer, because one bad log can't outvote the good ones.

## What it can't do yet
- One log often isn't enough. A single photo gave the exact year in 35 of 72 tries.
- It needs a clean or sanded cut. We used 24 photos of rough saw logs from Finland to set the limit, and then it refused all 14 new ones.
- It needs measured forests nearby. Few records come from the tropics.
- The photo test used cleaned pine discs from one district in Uruguay, and we drew the loads from them ourselves. It has not been tried on a truck or on alerce photos. We added the one year rule after seeing 2 of 2,000 honest five log loads called false, so the zeros above need a fresh set of logs to confirm them.
- The alerce test used ring widths measured by scientists, not photos.
- Rings that agree with the papers don't prove them right, because outer wood can be stripped off. A result is a reason to call a tree ring lab, not proof on its own.

## What's next
First, teach it to read rough saw cuts, so nobody has to clean the log. Then photos of real alerce, taken with people who inspect timber in Chile.

## Built with
JavaScript, Python, PyTorch, ONNX Runtime Web, Graphify, OpenCV, HTML canvas

## Credits
Photos by the UruDendro project, and Finnish saw logs by Holmström and Raatevaara, both CC BY 4.0. Ring widths from the International Tree-Ring Data Bank, NOAA, and the scientists who shared them. Built with help from Claude, which wrote much of the code and helped with this text.
