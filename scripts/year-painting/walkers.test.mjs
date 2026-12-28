// Run via: node scripts/year-painting/walkers.test.mjs
import { readFileSync } from 'node:fs';
import * as W from './walkers.mjs';
let passed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failures.push(l); console.log('  ✗ ' + l); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const SRC = new URL('../../walkers/_src/', import.meta.url), apart = (r) => Math.hypot(r.at(-1)[0] - r[0][0], r.at(-1)[1] - r[0][1]);

console.log('\n=== a walk that ends at home ===\n');
const outward = W.outward || (() => []);
ok(same(outward([[0, 0], [3, 0], [9, 1], [4, 2], [0, 0]]), [[0, 0], [3, 0], [9, 1]]), 'is painted as far as it went');
ok(same(outward([[0, 0], [5, 0], [10, 0], [9, 0]]), [[0, 0], [5, 0], [10, 0], [9, 0]]), 'one that ends far from home is painted whole');
ok(same(outward([[2, 2], [2, 2]]), [[2, 2], [2, 2]]), 'one that never left is left alone');

console.log('\n=== the walker in the bluebells ===\n');
const john = W.summary(JSON.parse(readFileSync(new URL('john/walk.json', SRC))));
ok(apart(john.route) === 0, 'John comes back to where he began');
ok(!!john.out && apart(john.out) > 100, 'so the brush is given his way out, which it can place him on');
const months = readFileSync(new URL('months.js', import.meta.url), 'utf8');
ok(/john: \{[^\n]*\bout: true\b/.test(months) && /plan\.out \? w\.out : w\.route/.test(months), 'and his month asks for it');

console.log(`\npassed: ${passed}\nfailed: ${failures.length}`);
if (failures.length) process.exit(1);
