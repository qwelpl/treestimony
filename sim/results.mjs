/* Puts the measured numbers on the page. */
import fs from 'node:fs';
const rd = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url))), d = rd('dating.json'), p = rd('photos.json'), l5 = rd('loads.json').find(l => l.size === 5), a = d.alerce[150], w = d[120];
fs.writeFileSync(new URL('../web/results.json', import.meta.url), JSON.stringify({
  nums: [
    [Math.round(l5.caught / l5.times * 100) + '%', ` of loads with a date four years too early were caught from photos of five logs. One log alone caught ${Math.round(p.caught / p.photos * 100)}%. ${l5.accused ? l5.accused + ' of 2,000' : 'None of 2,000'} honest loads ${l5.accused === 1 ? 'was' : 'were'} called false. Every tree was new to the reader.`],
    [`${a.caught} of ${a.alive}`, ` real alerce trees were shown to be alive after the 1976 ban, from 150 measured rings each. In ${a.dead} older cases, made by cutting their records back, ${a.accused === 0 ? 'none was' : a.accused + ' were'} wrongly accused.`],
    [`${w.accused} in ${w.honest.toLocaleString('en')}`, ` honest dates were called false in a wider test on trees from around the world with 120 rings each. The app caught ${Math.round(w.caught / w.lies * 100)}% of dates that were ten years too early.`]],
  limits: [
    'It needs a clean or sanded cut and the whole end in one sharp photo. We also tried 38 rough saw logs from Finland. Their rings were too faint for it, and it refused to guess on all of them. 24 of those photos set the limit for refusing and 14 checked it.',
    `One log often isn't enough. The app picked the exact year from a single photo in ${p.right} of ${p.photos} tries, and it stays quiet when it isn't sure.`,
    'The loads were made up by drawing photos of 18 trees from one forest that really were cut in the same year. Logs cut at different times should be asked one by one.',
    'It needs measured forests nearby. Most of the world\'s records come from North America and Europe, and few come from the tropics, where many trees grow without clear yearly rings.',
    'Young trees are hard. With 30 rings the wider test gave the exact year only ' + Math.round(d[30].right / d[30].n * 100) + '% of the time. The Uruguay pines work with about 20 because the app has records from the same district.',
    'All the test photos are of pine from one district in Uruguay, on clean discs. It has not been tried on a truck, at a border or on alerce photos.',
    'The alerce test used ring widths measured by scientists, not photos.',
    'Rings that agree with the papers do not prove them right, because outer wood can be stripped off.',
    'An answer is a reason to look closer and call a tree ring lab. It is not proof on its own.'],
  sources: [['Photos by the UruDendro project, CC BY 4.0.', 'https://zenodo.org/records/15653340'], ['Ring records from the International Tree-Ring Data Bank, NOAA.', 'https://www.ncei.noaa.gov/products/paleoclimatology/tree-ring'], ['Alerce facts from the Royal Botanic Garden Edinburgh.', 'https://threatenedconifers.rbge.org.uk/conifers/fitzroya-cupressoides'], ['Built with help from Claude.']]
}));
