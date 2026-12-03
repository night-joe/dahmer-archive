const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const sourcesHtml = fs.readFileSync(path.join(ROOT, 'sources.html'), 'utf8');

const ctxSources = {
  1: 'census-1990', 2: 'frey-2005', 3: 'prb-2011', 4: 'massey-denton-1993',
  5: 'levine-1992', 6: 'chicago-fed-1998', 7: 'oxford-encyclopedia-2018',
  8: 'encyclopedia-milwaukee', 9: 'mpd-chiefs-registry-2020', 10: 'mphs-police-chiefs-2019',
  11: 'citizen-police-committee-1992', 12: 'lacy-inquest-1981', 13: 'shepherd-express-lacy-2020',
  14: 'nyt-1991-07-28', 15: 'wis-laws-1981-ch112', 16: 'wislgbtq-history-project',
  17: 'aclu-wi-2025', 18: 'wislgbtq-aids-chronology-2021', 19: 'map-arcw-records',
  20: 'wasielewski-2018', 21: 'egger-2002', 22: 'fbi-vault', 23: 'fbi-vault',
  24: 'fbi-vault', 25: 'wi-complaint-f912542', 26: 'oh-cr-91-08-1686',
  27: 'dahmer-1994', 28: 'backderf-2012', 29: 'kennedy-2022', 30: 'inside-edition-1993',
  31: 'wapo-1991-07-29', 32: 'mj-ms-reporting-series'
};

let missing = 0;
for (const [n, id] of Object.entries(ctxSources)) {
  const target = `id="src-${id}"`;
  if (!sourcesHtml.includes(target)) {
    console.error(`MISSING target in sources.html: ${target} for [SRC-${n}]`);
    missing++;
  }
}
if (missing === 0) console.log('ALL 32 canonical source targets exist in sources.html! (32/32 PASS)');
