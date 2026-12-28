# Treestimony

**A photo of a cut tree shows if its papers can be true.**

Chile banned cutting living alerce trees in 1976. Wood from trees that died before then can still be sold with a permit, so the year a tree died decides if its timber is legal. The Royal Botanic Garden Edinburgh writes that finding that year "can be problematic".

Trees keep their own record. A dry year leaves a thin ring and a good year leaves a wide one, and every tree in a forest gets the same mix in the same order. Treestimony reads the rings in a photo, lines them up with forests that have already been measured, and says the last year the tree was alive. If that is after the date on the papers, the papers can't be true.

TABLE

## Try it
Serve the `web` folder and open it. Nothing needs installing and photos never leave the device.
```
cd web && python3 -m http.server 8000
```

## How it works
1. **Read.** The photo is unrolled around the centre of the log, so rings become lines. A small neural network (1.3 MB, trained for this project) marks where one ring ends and the next begins. `web/read.js` joins the marks into closed rings that never cross.
2. **Compare.** Each ring width is compared with its neighbours, which leaves only good and bad years. `web/date.js` slides that pattern along the records of nearby forests, year by year.
3. **Answer.** Scores become a chance for each year. The app only says papers are false when it is at least 95% sure. Otherwise it says it can't tell.

Stripping off bark and outer wood removes the newest rings. That makes a tree look older, never younger, so a ring that grew after the date on the papers still counts.

## How we use Graphify
A tool that calls papers false has to show its working. `npm run graph` runs [Graphify](https://github.com/Graphify-Labs/graphify) on this repository, then `graph/build.js` follows every claim the page makes along Graphify's call links, from the function that shows it to the function that works it out, and adds the tests that cover it. The page draws that path on the map of the whole project. If a claim loses its path or its test, the build stops, so the page can't point at code that isn't there.

The data source named at the end of each path is written by hand in `graph/data.json`. Everything between is found by Graphify.

RESULTS

## What it can't do
LIMITS

## Data and credits
- Photos and traced rings by the UruDendro project (UruDendro 1, 2 and 4 on Zenodo, records 15110647, 15652452 and 15653340, CC BY 4.0).
- Ring widths from the International Tree-Ring Data Bank, NOAA National Centers for Environmental Information, through the tidy copy at huggingface.co/datasets/taziksh/itrdb-tree-rings (snapshot of October 28, 2026). `web/ref/forests.json` keeps the study number of every forest, and `https://www.ncei.noaa.gov/access/paleo-search/study/<number>` leads to the people who measured it.
- Alerce facts from the Royal Botanic Garden Edinburgh's Threatened Conifers site.
- Map outline from Natural Earth. Fonts are Young Serif, Instrument Sans and Courier Prime (SIL Open Font License). ONNX Runtime Web runs the network (MIT).
- Built with help from Claude, which wrote much of the code, tests and page.

## Run the tests
```
npm test
```
