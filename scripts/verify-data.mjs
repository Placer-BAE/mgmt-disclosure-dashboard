import fs from 'node:fs';
import path from 'node:path';

const rawFile = path.resolve(process.cwd(), 'src/data/holdingsRaw.ts');
const seriesFile = path.resolve(process.cwd(), 'src/data/quarterlySeries.json');

const content = fs.readFileSync(rawFile, 'utf8');
const series = JSON.parse(fs.readFileSync(seriesFile, 'utf8'));

const requiredHoldings = ['KB', 'SHINHAN', 'HANA', 'WOORI', 'NH'];
let checkedQuarters = 0;

for (const id of requiredHoldings) {
  if (!content.includes(`id: '${id}'`)) {
    console.error(`Missing holding id: ${id}`);
    process.exit(1);
  }
  const groupSeries = series[id] || {};
  for (const [q, rec] of Object.entries(groupSeries)) {
    checkedQuarters++;
    if (rec.totalRwaEok && rec.creditRwaEok && rec.operationalRwaEok && rec.marketRwaEok) {
      const sum = rec.creditRwaEok + rec.operationalRwaEok + rec.marketRwaEok;
      if (Math.abs(sum - rec.totalRwaEok) > 2) {
        console.error(`RWA mismatch for ${id} ${q}: ${sum} != ${rec.totalRwaEok}`);
        process.exit(1);
      }
    }
  }
}

console.log(`Verified 5 holdings and ${checkedQuarters} quarterly snapshots.`);
