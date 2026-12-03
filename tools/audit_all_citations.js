const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const plan = fs.readFileSync(path.join(ROOT, 'plan', '02_context_content_plan_v03_final_locked.txt'), 'utf8');

// Match any [SRC-...] block
const regex = /\[SRC-[^\]]+\]/g;
const matches = plan.match(regex) || [];
console.log('Total bracketed [SRC-...] occurrences:', matches.length);
console.log('Sample citations:');
matches.slice(0, 20).forEach(m => console.log(' ', m));
