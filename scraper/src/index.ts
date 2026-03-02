import * as fs from 'fs';
import * as path from 'path';
import { scrapeAllSets } from './scraper';

const DATA_OUTPUT = path.resolve(__dirname, '../../data/algorithms.json');

async function main() {
  console.log('🟦 AlgoMaster Scraper');
  console.log('====================\n');

  // Step 1: Scrape all sets
  console.log('Step 1: Scraping algorithm data (no browser needed — Cheerio + fetch)...');
  const sets = await scrapeAllSets();

  // Step 2: Save algorithms.json
  fs.mkdirSync(path.dirname(DATA_OUTPUT), { recursive: true });
  fs.writeFileSync(DATA_OUTPUT, JSON.stringify(sets, null, 2));

  const totalCases = sets.reduce((sum, s) => sum + s.cases.length, 0);
  const totalAlgs = sets.reduce(
    (sum, s) => sum + s.cases.reduce((cs, c) => cs + c.algorithms.length, 0),
    0
  );

  console.log('\n✅ Done!');
  console.log(`   Sets:       ${sets.length}`);
  console.log(`   Cases:      ${totalCases}`);
  console.log(`   Algorithms: ${totalAlgs}`);
  console.log(`   Output:     ${DATA_OUTPUT}`);

  console.log('\nPer-set summary:');
  for (const set of sets) {
    const algCount = set.cases.reduce((s, c) => s + c.algorithms.length, 0);
    const withDiagram = set.cases.filter(c => c.face_data).length;
    console.log(`  ${set.name.padEnd(14)} ${set.cases.length} cases, ${algCount} algs, ${withDiagram} with diagrams`);
  }
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
