# Treestimony, Devpost text

**Title** Treestimony

**Tagline** A photo of a cut tree shows if its papers can be true.

## Inspiration
Chile banned cutting living alerce trees in 1976. They can live more than 3,600 years. Wood from alerces that died before 1976 can still be sold with a permit.

So one date decides if a truck of timber is legal. The Royal Botanic Garden Edinburgh says finding that date "can be problematic", and that forests have been burned on purpose to make more dead wood to sell.

A permit can say anything. The tree was there.

## What it does
You take a photo of the cut end of a log and type in the year on its papers. Treestimony finds the rings, works out the last year the tree was growing, and tells you if the papers can be true.

The first screen lets you try it. A real pine log comes with a permit that says 2019. Tap once and its rings light up year by year, 2017, 2018, 2019, and then keep going in red until 2023. That log was really cut in 2024, and the app was not told. The permit is made up for the demo.

One log can be hard to read, so you can add more from the same load. Logs that were cut together share a last year. In the sample load the four logs say 2023, 2011, 2024 and 2024 on their own. Weighed together they say 2023, which is right.

You leave with an evidence sheet that has the photo, the red rings, the result and a fingerprint of the photo, ready to send to someone who can check the load.

## Why plants
The plant is the witness. A dry year leaves a thin ring and a good year leaves a wide one, and trees in the same forest share the pattern. That makes every tree a dated record of its own life that nobody can rewrite. INTERPOL and the UN Environment Programme estimated in 2012 that illegal logging makes up 15 to 30 percent of the global timber trade.

## How we built it
**Reading.** The app unrolls the photo around the centre of the log, so the rings turn into lines. A 1.3 MB neural network trained for this project marks the ring edges. Then our own search joins them into closed rings that never cross, even around knots.

**Dating.** We turned the International Tree-Ring Data Bank into a 1.4 MB file with the good and bad years of 6,409 forests. The app slides the log's pattern along the nearest ones and gives every year a chance. Then it doubts itself. It tries again with every ring taken away and every ring split in two, in case the photo fooled it. It speaks up only when it is still 95% sure.

**Privacy.** It all runs in the browser. Photos never leave the device.

## How we use Graphify
An app that calls papers false has to show its work. We run Graphify on our own code and use its graph inside the product. Under every result you can pick a sentence, such as "Its last ring grew in 2023", and see the path from that sentence through the functions that worked it out to the test that checks them. The path lights up on a map of the whole project.

The build follows those paths each time. If a claim loses its path or its test, the build stops. So the page can't point at code that isn't there. The data source at the end of each path is the one part we write by hand.

## Results
| Photos of a load | False date caught (four years too early) | Honest date called false |
|---|---|---|
| 1 log | 29% | 0 of 72 |
| 2 logs | 43% | 4 of 2,000 |
| 3 logs | 72% | 4 of 2,000 |
| 4 logs | 87% | 2 of 2,000 |
| 5 logs | 93% | 1 of 2,000 |

Measured on 72 photos of 18 real pines cut in 2024. Every photo was read by a version of the reader that never trained on that tree.

**Photos.** 72 photos, 18 trees. The reader found 1,250 of 1,352 rings traced by hand, plus 75 that are not in the tracing. One photo gave the exact last year 35 times out of 72. Loads were made up by drawing one photo each from different trees, 2,000 times per size.

**Alerce.** 29 of 36 real alerce trees were shown to be alive after the 1976 ban, from 150 measured ring widths each. In 159 older cases, made by cutting the records back to a year before the ban, none were wrongly accused. With 80 rings it caught 14 of 38 and wrongly accused 1 of 210.

**The world.** 1,200 checks for each ring count, on trees never used for tuning and never compared with their own forest.

| Rings | Exact year | Date ten years too early caught | Honest date called false |
|---|---|---|---|
| 30 | 34% | 15% | 0 of 1,200 |
| 50 | 55% | 29% | 1 of 1,200 |
| 80 | 75% | 51% | 2 of 1,200 |
| 120 | 84% | 67% | 3 of 1,200 |

## Challenges
Our first reader found every ring except one. It always missed the last ring, the only one that matters. One set of training photos had left that ring unmarked, because those trees were cut while it was still growing, and the network had learned to ignore it.

Even after we fixed that, a single photo was often one ring off. Asking for the whole load solved it. One bad log can't outvote four good ones.

## What it can't do yet
- It needs the whole cut end in one sharp photo. Cracked, rotten or very dirty wood can hide rings.
- One log often isn't enough. The app picked the exact year from a single photo in 35 of 72 tries, and it stays quiet when it isn't sure.
- The loads were made up by drawing photos of 18 trees from one forest that really were cut in the same year. Logs cut at different times should be asked one by one.
- It needs measured forests nearby. Most of the world's records come from North America and Europe, and few come from the tropics, where many trees grow without clear yearly rings.
- Young trees are hard. With 30 rings the wider test gave the exact year only 34% of the time. The Uruguay pines work with about 20 because the app has records from the same district.
- All the test photos are of pine from one district in Uruguay, on cleaned discs. It has not been tried on a truck, at a border or on alerce photos.
- The alerce test used ring widths measured by scientists, not photos.
- Rings that agree with the papers do not prove them right, because outer wood can be stripped off.
- An answer is a reason to look closer and call a tree ring lab. It is not proof on its own.

## What's next
Photos of real alerce, taken with people who inspect timber in Chile.

## Built with
JavaScript, Python, PyTorch, ONNX Runtime Web, Graphify, OpenCV, HTML canvas

## Credits
Photos by the UruDendro project, CC BY 4.0. Ring widths from the International Tree-Ring Data Bank, NOAA, and the scientists who shared them. Built with help from Claude, which wrote much of the code and helped with this text.
