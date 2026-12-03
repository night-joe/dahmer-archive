const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const plan = fs.readFileSync(path.join(ROOT, 'plan', '02_context_content_plan_v03_final_locked.txt'), 'utf8');
const lines = plan.split(/\r?\n/);

console.log('--- Search for Anchor/Alias/ID in plan ---');
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (line.match(/anchor/i) || line.match(/alias/i) || line.match(/id=/i) || line.match(/href=/i) || line.match(/\[SRC-\d+\]/)) {
    if (line.includes('ANCHOR') || line.includes('anchor') || line.includes('Alias') || line.includes('alias')) {
      console.log(`L${i+1}: ${line.trim()}`);
    }
  }
}
