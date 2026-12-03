const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const planDir = path.join(ROOT, 'plan');
for (const f of fs.readdirSync(planDir)) {
  const p = path.join(planDir, f);
  if (!fs.statSync(p).isFile()) continue;
  const c = fs.readFileSync(p, 'utf8');
  const matches = [...c.matchAll(/(?:context|context\.html|\/context)(#[a-zA-Z0-9\-_]+)/g)].map(m => m[1]);
  if (matches.length > 0) {
    console.log(f, [...new Set(matches)]);
  }
}
