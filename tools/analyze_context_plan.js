const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const plan = fs.readFileSync(path.join(ROOT, 'plan', '02_context_content_plan_v03_final_locked.txt'), 'utf8');

// Find all headings / section anchors / canonical IDs
const lines = plan.split(/\r?\n/);
console.log('Total lines in context plan:', lines.length);

const anchors = [];
const sections = [];
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (line.includes('ANCHOR:') || line.includes('anchor:') || line.includes('#') && (line.includes('id=') || line.includes('href='))) {
    // console.log(`L${i+1}:`, line.trim());
  }
  if (line.match(/^SECTION [A-Z]:/i) || line.match(/^[A-Z]\.\d+/) || line.match(/^[0-9]+\.[0-9]+/) || line.match(/^PART [0-9]/)) {
    sections.push(`L${i+1}: ${line.trim()}`);
  }
}

console.log('--- Key structural divisions found ---');
console.log(sections.slice(0, 40).join('\n'));
