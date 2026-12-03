const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const spec = fs.readFileSync(path.join(ROOT, 'plan', '09_phase_c_design_and_citation_spec_v01_final_locked.txt'), 'utf8');

const lines = spec.split(/\r?\n/);
console.log('Total lines in spec 09:', lines.length);

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (line.match(/context\.html/i) || line.match(/Phase D Step 5/i) || line.match(/Tab 4/i)) {
    console.log(`L${i+1}: ${line}`);
  }
}
