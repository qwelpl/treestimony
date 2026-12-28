/* Puts the measured numbers on the page. */
import fs from 'node:fs';
const rd = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url))), d = rd('dating.json'), p = rd('photos.json'), a = d.alerce[150], w = d[120], one = n => n === 1 ? '1 time' : n === 0 ? 'Never' : n + ' times';
fs.writeFileSync(new URL('../web/results.json', import.meta.url), JSON.stringify({
  nums: [
    [`${p.right} of ${p.photos}`, ` photos of cut pines gave the right last year, from ${p.trees} trees the reader never trained on. An honest date was called false ${one(p.accused).toLowerCase()}.`],
    [`${a.caught} of ${a.alive}`, ` real alerce trees were shown to be alive after the 1976 ban, from 150 measured rings each. In ${a.dead} older cases, made by cutting their records back, ${a.accused === 0 ? 'none was' : a.accused + ' were'} wrongly accused.`],
    [`${w.accused} in ${w.honest.toLocaleString('en')}`, ` honest dates were called false in a wider test on trees from around the world with 120 rings each. The app caught ${Math.round(w.caught / w.lies * 100)}% of dates that were ten years too early.`]],
  limits: [
    'It needs the whole cut end in one sharp photo. Cracked, rotten or very dirty wood can hide rings.',
    'It needs measured forests nearby. Most of the world\'s records come from North America and Europe, and few come from the tropics, where many trees grow without clear yearly rings.',
    'Young trees are hard. With 30 rings the wider test gave the exact year only ' + Math.round(d[30].right / d[30].n * 100) + '% of the time. The Uruguay pines work with about 20 because the app has records from the same district.',
    'All the test photos are of pine from one district in Uruguay, on cleaned discs. It has not been tried on a truck, at a border or on alerce photos.',
    'The alerce test used ring widths measured by scientists, not photos.',
    'Rings that agree with the papers do not prove them right, because outer wood can be stripped off.',
    'An answer is a reason to look closer and call a tree ring lab. It is not proof on its own.'],
  sources: [['Photos by the UruDendro project, CC BY 4.0.', 'https://zenodo.org/records/15653340'], ['Ring records from the International Tree-Ring Data Bank, NOAA.', 'https://www.ncei.noaa.gov/products/paleoclimatology/tree-ring'], ['Alerce facts from the Royal Botanic Garden Edinburgh.', 'https://threatenedconifers.rbge.org.uk/conifers/fitzroya-cupressoides'], ['Built with help from Claude.']]
}));
