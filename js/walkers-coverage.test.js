/* =============================================
   Walkers coverage — across the book, every feature appears somewhere

   Run via:  node js/walkers-coverage.test.js           (report)
             node js/walkers-coverage.test.js --strict  (fail on gaps; Plan 2 turns this on)
   ============================================= */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
// All twelve chapters exist (Plan 2), so gaps fail by default; --report only prints.
const STRICT = !process.argv.includes('--report');
(async () => {
  const { FEATURES } = await import(path.join(ROOT, 'scripts/walkers/features.mjs'));
  const src = path.join(ROOT, 'walkers/_src');
  const walks = fs.readdirSync(src).filter((s) => fs.existsSync(path.join(src, s, 'walk.json')))
    .map((s) => JSON.parse(fs.readFileSync(path.join(src, s, 'walk.json'), 'utf8')));
  const seen = new Set(walks.flatMap((w) => w.features));
  const styles = new Set(walks.map((w) => w.prompt.style).filter(Boolean));
  const missing = FEATURES.filter((f) => !seen.has(f.id));
  const missingStyles = ['contemplative', 'reflective', 'creative', 'gratitude', 'philosophical', 'journaling'].filter((s) => !styles.has(s));
  console.log(`\n${walks.length} chapter(s); ${FEATURES.length - missing.length}/${FEATURES.length} features shown; styles used: ${[...styles].join(', ') || 'none'}`);
  if (missing.length) console.log('not yet shown:\n  ' + missing.map((f) => `${f.id} (${f.label})`).join('\n  '));
  if (missingStyles.length) console.log('styles not yet used: ' + missingStyles.join(', '));
  const gaps = missing.length + missingStyles.length;
  if (STRICT && gaps) { console.log('\nFAIL: coverage gaps'); process.exit(1); }
  console.log(STRICT ? '\nall green' : '\n(report mode)');
})();
