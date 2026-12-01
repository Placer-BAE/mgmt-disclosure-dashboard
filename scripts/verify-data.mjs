import fs from 'node:fs';
import path from 'node:path';

const rawFile = path.resolve(process.cwd(), 'src/data/holdingsRaw.ts');
const content = fs.readFileSync(rawFile, 'utf8');

const requiredHoldings = ['KB', 'SHINHAN', 'HANA', 'WOORI', 'NH'];
for (const id of requiredHoldings) {
  if (!content.includes(`id: '${id}'`)) {
    console.error(`Missing holding id: ${id}`);
    process.exit(1);
  }
}

console.log('Verified all 5 holding records exist in src/data/holdingsRaw.ts');
