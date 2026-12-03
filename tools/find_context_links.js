const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
for (const f of fs.readdirSync(ROOT).filter(x => x.endsWith('.html'))) {
  const c = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const matches = [...c.matchAll(/href="context\.html([^"]*)"/g)].map(m => m[1]);
  if (matches.length > 0) {
    console.log(f, [...new Set(matches)]);
  }
}
