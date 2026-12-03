const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'context.html'), 'utf8');

const idMatches = [...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]);
const ids = new Set(idMatches);
console.log('Total IDs found in context.html:', idMatches.length, 'Unique:', ids.size);
if (idMatches.length !== ids.size) {
  const seen = new Set();
  const duplicates = [];
  for (const id of idMatches) {
    if (seen.has(id)) duplicates.push(id);
    seen.add(id);
  }
  console.error('Duplicate IDs found:', duplicates);
}

const hrefMatches = [...html.matchAll(/href="#([^"]+)"/g)].map(m => m[1]);
console.log('Total internal # hrefs:', hrefMatches.length);
let unresolved = 0;
for (const href of hrefMatches) {
  if (!ids.has(href)) {
    console.error('UNRESOLVED internal href: #' + href);
    unresolved++;
  }
}
if (unresolved === 0) console.log('ALL internal # hrefs successfully resolve! (100% PASS)');
