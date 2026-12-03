const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const plan = fs.readFileSync(path.join(ROOT, 'plan', '02_context_content_plan_v03_final_locked.txt'), 'utf8');

const regex = /\[SRC-(\d+)((?::[^\]]+)?)\]/g;
let m;
const occurrences = {};
const details = [];

while ((m = regex.exec(plan)) !== null) {
  const num = parseInt(m[1], 10);
  const loc = m[2] ? m[2].slice(1).trim() : '';
  occurrences[num] = (occurrences[num] || 0) + 1;
  details.push({ num, loc, index: m.index });
}

console.log('Total citation clusters found:', details.length);
console.log('Unique source numbers found:', Object.keys(occurrences).length);
for (let i = 1; i <= 32; i++) {
  console.log(`SRC-${String(i).padStart(2, '0')}: ${occurrences[i] || 0} times`);
}
