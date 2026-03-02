import * as cheerio from 'cheerio';
import { AlgorithmCase, AlgorithmSet, FaceData, ScrapeTarget } from './types';

export const SCRAPE_TARGETS: ScrapeTarget[] = [
  { url: 'https://speedcubedb.com/Beginner',           setId: 'beginner',     setName: 'Beginner',      type: 'beginner' },
  { url: 'https://speedcubedb.com/a/3x3/F2L',          setId: 'f2l',          setName: 'F2L',           type: 'standard' },
  { url: 'https://speedcubedb.com/a/3x3/AdvancedF2L',  setId: 'advanced-f2l', setName: 'Advanced F2L',  type: 'standard' },
  { url: 'https://speedcubedb.com/a/3x3/OLL',          setId: 'oll',          setName: 'OLL',           type: 'standard' },
  { url: 'https://speedcubedb.com/a/3x3/PLL',          setId: 'pll',          setName: 'PLL',           type: 'standard' },
];

function slugify(name: string): string {
  return name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
}

function makeCaseId(setId: string, caseName: string): string {
  return `${setId}-${slugify(caseName)}`;
}

function makeAlgId(caseId: string, index: number): string {
  return `${caseId}-alg-${index}`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseFaceData($el: cheerio.Cheerio<any>): FaceData | undefined {
  // OLL/PLL use jcube (top-down view)
  const jcube = $el.find('.jcube').first();
  if (jcube.length) {
    const us = jcube.attr('data-us') || '';
    if (us) {
      return {
        type: 'top',
        us,
        ub: jcube.attr('data-ub') || '',
        uf: jcube.attr('data-uf') || '',
        ul: jcube.attr('data-ul') || '',
        ur: jcube.attr('data-ur') || '',
      };
    }
  }

  // F2L/AdvancedF2L use icube (isometric view) with data-fl
  const icube = $el.find('.icube[data-rank]').first();
  if (icube.length) {
    const fl = icube.attr('data-fl') || '';
    if (fl && fl.length >= 27) {
      return { type: 'iso', fl };
    }
  }

  return undefined;
}

async function fetchHtml(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
      'Accept': 'text/html,application/xhtml+xml',
    },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.text();
}

/** Parse a standard set page (F2L, OLL, PLL, AdvancedF2L) */
export async function scrapeStandardPage(target: ScrapeTarget): Promise<AlgorithmCase[]> {
  console.log(`  Fetching ${target.url}...`);
  const html = await fetchHtml(target.url);
  const $ = cheerio.load(html);
  const cases: AlgorithmCase[] = [];

  $('.singlealgorithm').each((_i, el) => {
    const $el = $(el);
    const caseName = ($el.attr('data-alg') || '').trim();
    if (!caseName) return;

    const subgroup = ($el.attr('data-subgroup') || '').trim();
    const caseId = makeCaseId(target.setId, caseName);

    // Setup scramble — strip the "setup:" label
    const setupText = $el.find('.setup-case').text().trim();
    const setup = setupText.replace(/^setup:\s*/i, '').trim();

    // Face data from jcube/icube div (in-page rendered cube diagram data)
    const face_data = parseFaceData($el);

    // Algorithms — first listed = default
    const algStrings: string[] = [];
    $el.find('.formatted-alg').each((_j, algEl) => {
      const alg = $(algEl).text().trim();
      if (alg) algStrings.push(alg);
    });

    // Fallback: check standard alg panel if no formatted-alg found
    if (algStrings.length === 0) {
      const standard = $el.find('.scdb-panel').text()
        .replace(/Standard Alg:/i, '').trim();
      if (standard) algStrings.push(standard);
    }

    const algorithms = algStrings.map((moves, idx) => ({
      id: makeAlgId(caseId, idx),
      moves,
      is_default: idx === 0,
    }));

    if (algorithms.length === 0) return; // skip empty cases

    cases.push({
      id: caseId,
      name: caseName,
      set_id: target.setId,
      subgroup: subgroup || undefined,
      setup: setup || undefined,
      face_data,
      algorithms,
    });
  });

  return cases;
}

/** Parse the Beginner page (tutorial format with twisty-player elements) */
export async function scrapeBeginnerPage(target: ScrapeTarget): Promise<AlgorithmCase[]> {
  console.log(`  Fetching ${target.url}...`);
  const html = await fetchHtml(target.url);
  const $ = cheerio.load(html);
  const cases: AlgorithmCase[] = [];

  let caseIndex = 0;

  $('twisty-player').each((_i, el) => {
    const $el = $(el);
    const alg = ($el.attr('alg') || '').trim();

    // Skip single moves (R, U, F, etc.) — only multi-move sequences
    if (!alg || alg.split(/\s+/).length < 2) return;

    caseIndex++;
    const caseId = `beginner-${caseIndex}`;

    // Try to find a descriptive label from the nearest heading or label div
    let label = '';
    const parentDiv = $el.parent();
    const grandparent = parentDiv.parent();
    const heading = grandparent.children('div').first().text().trim();
    if (heading && heading.length < 80) label = heading;

    cases.push({
      id: caseId,
      name: label || `Beginner ${caseIndex}`,
      set_id: target.setId,
      algorithms: [{
        id: makeAlgId(caseId, 0),
        moves: alg,
        is_default: true,
      }],
    });
  });

  return cases;
}

export async function scrapeAllSets(): Promise<AlgorithmSet[]> {
  const sets: AlgorithmSet[] = [];

  for (const target of SCRAPE_TARGETS) {
    console.log(`\nScraping ${target.setName}...`);

    let cases: AlgorithmCase[];
    if (target.type === 'beginner') {
      cases = await scrapeBeginnerPage(target);
    } else {
      cases = await scrapeStandardPage(target);
    }

    console.log(`  Found ${cases.length} cases`);

    sets.push({
      id: target.setId,
      name: target.setName,
      cases,
    });
  }

  return sets;
}
