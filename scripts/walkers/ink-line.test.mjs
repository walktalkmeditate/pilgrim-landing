// Run via: node scripts/walkers/ink-line.test.mjs
import { readFileSync } from 'node:fs';
import { inkPath } from './ink-line.mjs';
let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };

const square = [[0,0],[0,0.01],[0.01,0.01],[0.01,0],[0,0]].map(([a,b]) => ({ lat: 45 + a, lon: -92 + b, alt: 0 }));
const d = inkPath(square, { width: 200, height: 100 });
const nums = d.match(/-?\d+(\.\d+)?/g).map(Number);
const xs = nums.filter((_, i) => i % 2 === 0), ys = nums.filter((_, i) => i % 2 === 1);

ok(d.startsWith('M') && /C/.test(d), 'starts with M and is drawn in cubic curves');
ok(Math.min(...xs) >= 8 - 1e-9 && Math.max(...xs) <= 192 + 1e-9, 'stays inside the box horizontally, honouring pad');
ok(Math.min(...ys) >= 8 - 1e-9 && Math.max(...ys) <= 92 + 1e-9, 'stays inside the box vertically');
ok(!/\.\d\d/.test(d), 'numbers rounded to one decimal');
ok(inkPath(square, { width: 200, height: 100 }) === d, 'deterministic');
const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
ok(w > 0 && h > 0, 'closed square draws with nonzero width and height');
ok((d.match(/C/g) || []).length > 1, 'closed square has more than one curve segment');
ok(w < 100,'a square at 45°N is drawn narrower than the box: aspect kept, cos(lat) applied');
ok(Math.abs(nums[1] - nums[nums.length - 1]) < 2 && Math.abs(nums[0] - nums[nums.length - 2]) < 2, 'a loop closes where it began');
const north = inkPath([{lat:45,lon:-92,alt:0},{lat:45.01,lon:-92,alt:0},{lat:45.02,lon:-92,alt:0},{lat:45.03,lon:-92,alt:0}], { width: 100, height: 100 });
const ny = north.match(/-?\d+(\.\d+)?/g).map(Number);
ok(ny[1] > ny[ny.length - 1], 'north is up: walking north draws upward');

const sarah = JSON.parse(readFileSync(new URL('../../walkers/_src/sarah/walk.json', import.meta.url), 'utf8')).route;
const sarahD = inkPath(sarah, { width: 600, height: 160 });
const sarahNums = sarahD.match(/-?\d+(\.\d+)?/g).map(Number);
const sarahXs = sarahNums.filter((_, i) => i % 2 === 0), sarahYs = sarahNums.filter((_, i) => i % 2 === 1);
ok((sarahD.match(/C/g) || []).length > 5, 'Sarah closed walk draws more than five curve segments');
ok(sarahXs.every((x) => x >= 0 && x <= 600) && sarahYs.every((y) => y >= 0 && y <= 160), 'Sarah walk stays inside 600x160');

const pts = (path) => { const n = path.match(/-?\d+(\.\d+)?/g).map(Number); return { xs: n.filter((_, i) => i % 2 === 0), ys: n.filter((_, i) => i % 2 === 1), n }; };
const northLine = [0, 1, 2, 3].map((k) => ({ lat: 45 + k * 0.01, lon: -92 + k * 0.001, alt: 0 }));
const across = pts(inkPath(northLine, { width: 90, height: 16, pad: 1, orient: true }));
ok(Math.max(...across.xs) - Math.min(...across.xs) > 80, 'orient: a walk north lies across the box (' + (Math.max(...across.xs) - Math.min(...across.xs)).toFixed(1) + ' wide)');
ok(across.n[0] < across.n[across.n.length - 2], 'orient: it sets out from the left');
const sarahAcross = pts(inkPath(sarah, { width: 90, height: 16, pad: 1, orient: true }));
ok(Math.max(...sarahAcross.xs) - Math.min(...sarahAcross.xs) > 30, 'orient: Sarah\'s loop is wider than tall, not a 4-unit sliver');
const atEnd = pts(inkPath(square, { width: 200, height: 100, justify: 'end' }));
ok(Math.abs(Math.max(...atEnd.xs) - 192) < 0.2 && Math.min(...atEnd.xs) > 8 + 50, 'justify end: the drawing meets the right edge, not the centre');
ok(inkPath(square, { width: 200, height: 100, orient: false, justify: 'center' }) === d, 'the defaults draw what they always drew');

let threwInk = ''; try { inkPath([{ lat: 1, lon: 1, alt: 0 }], { width: 10, height: 10 }); } catch (e) { threwInk = e.message; }
ok(/at least 2 route points/.test(threwInk), 'a one-point route throws a clear error');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
