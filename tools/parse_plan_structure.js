const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const planText = fs.readFileSync(path.join(ROOT, 'plan', '02_context_content_plan_v03_final_locked.txt'), 'utf8');

const lines = planText.split(/\r?\n/);

let currentSection = null;
const sectionHeaders = [];

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const m = /^([AB]\.\d+)\s+(.+)$/.exec(line);
  if (m) {
    sectionHeaders.push({ line: i + 1, code: m[1], title: m[2] });
  }
}

console.log('Detected Subsections in Plan:');
sectionHeaders.forEach(s => console.log(`  L${s.line}: ${s.code} ${s.title}`));
