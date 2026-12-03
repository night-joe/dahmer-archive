const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
for (const file of ['overview.html', 'victims.html', 'timeline.html', 'sources.html']) {
  const content = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const matches = content.match(/<a href="[^"]+" class="nav-link[^"]*"[^>]*>/g) || [];
  console.log(`=== ${file} ===`);
  matches.forEach(m => {
    if (m.includes('active')) console.log('  Active link:', m);
  });
}
