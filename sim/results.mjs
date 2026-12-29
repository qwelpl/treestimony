/* Puts the measured numbers on the page. */
import fs from 'node:fs';
const rd = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url))), d = rd('dating.json'), k = rd('control.json'), gap = n => { const q = rd('gaps.json').find(q => q.gap === n); return Math.round(q.caught / q.times * 100); }, sh = k.shuffled.find(q => q.size === 5), p = rd('photos.json'), lim = rd('limits.json'), two = lim.trimmed.find(q => q.left === 2), l5 = rd('loads.json').find(l => l.size === 5), a = d.alerce[150], w = d[120];
fs.writeFileSync(new URL('../web/results.json', import.meta.url), JSON.stringify({
  nums: [
    [Math.round(l5.caught / l5.times * 100) + '%', ` of dates four years too early caught from five clean pine logs, using our own records of 32 pines nearby`],
    [`${l5.accused} in ${l5.times.toLocaleString('en')}`, ' honest test loads called false. All redrawn from the same 18 trees, after two rule changes'],
    [`${a.caught} of ${a.alive}`, ' alerces shown to be alive after 1976, from ring widths measured by scientists']],
  tests: [
    `Photos. ${p.photos} photos of ${p.trees} real pines, each read by a version of the reader that never trained on that tree, then matched to three records we built from 32 other pines nearby. We drew the loads from them, 2,000 times per size. Five logs caught ${gap(2)}% of dates two years too early, ${gap(3)}% at three years and ${gap(4)}% at four. Public records alone could date none of these young pines, because it needs 34 rings there and they have about 20. Five logs gave the exact year in ${Math.round(l5.right / l5.times * 100)}% of loads. ${p.list.filter(q => !q.mix).length} photos were too hard to read and were left out of the loads. We changed two rules after seeing 2 of 2,000 honest loads called false, so the zero needs fresh trees to confirm it.`,
    `One log alone caught ${Math.round(p.caught / p.photos * 100)}% and gave the exact year in ${p.right} of ${p.photos} tries.`,
    `Is it guessing? With the rings of the same photos shuffled, five logs caught ${Math.round(sh.caught / sh.times * 100)}%. With one to five outer rings taken off, its answer moved back by the same number of years in ${Math.floor(Math.min(...k.trimmed.slice(1).map(q => q.right / q.times)) * 100)}% to ${Math.round(Math.max(...k.trimmed.slice(1).map(q => q.right / q.times)) * 100)}% of loads.`,
    `Alerce. Ring widths measured by scientists, 150 rings each, 34 records from Argentina and 2 from Chile. They run 9 to 35 years past the ban. Two rings after 1976 were enough to catch ${two.caught} of ${two.trees}, and it still caught ${lim.old.find(q => q.gap === 40).caught} of ${two.trees} when the forest records stopped 40 years before the tree did. In ${a.dead} older cases, made by cutting their records back, ${a.accused === 0 ? 'none was' : a.accused + ' were'} wrongly accused.`,
    `The world. With 120 rings and 1,200 checks, ${w.accused} honest dates were called false, and ${Math.round(w.caught / w.lies * 100)}% of dates ten years too early were caught.`],
  limits: [
    'Read rough saw cuts. We set the limit with 24 Finnish saw logs, and it refused all 14 new ones.',
    'Date a tree with no measured forest nearby, which rules out most of the tropics, or a young tree away from our own records.',
    'Always settle it from one log, or call papers false over a gap of one year.',
    `Catch someone who takes off the outer wood. On half of our alerce records, everything grown after 1976 was less than ${Math.ceil(lim.alerce.mm[1])} mm of wood.`,
    'Prove papers right.',
    'Vouch for photos of alerce yet. The photo test was clean pine discs from one district in Uruguay.'],
  sources: [['Photos by the UruDendro project, CC BY 4.0.', 'https://zenodo.org/records/15653340'], ['Rough log photo by Holmström and Raatevaara, CC BY 4.0.', 'https://zenodo.org/records/7281916'], ['Ring records from the International Tree-Ring Data Bank, NOAA.', 'https://www.ncei.noaa.gov/products/paleoclimatology/tree-ring'], ['Alerce facts from the Royal Botanic Garden Edinburgh.', 'https://threatenedconifers.rbge.org.uk/conifers/fitzroya-cupressoides'], ['Built with help from Claude.']]
}));
