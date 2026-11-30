// Run via: node scripts/walkers/validate-chapters.test.mjs
import { readFileSync } from 'node:fs';
import { validateChapters } from './validate-chapters.mjs';
let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };

const walk = JSON.parse(readFileSync(new URL('../../walkers/_src/sarah/walk.json', import.meta.url), 'utf8'));
const chapter = (html, patch = {}) => ({ walk: { ...JSON.parse(JSON.stringify(walk)), ...patch }, sourceHtml: html });
const body = (inner) => `<moment at="0:01"><p>x</p>${inner}</moment>`;

ok(validateChapters([chapter(body(''))]).length === 0, 'sarah alone is valid');
ok(validateChapters([chapter(body('<cross to="nobody">c</cross>'))]).some((e) => /<cross to="nobody">/.test(e)), 'a <cross> to a missing chapter is an error');
ok(validateChapters([chapter(body(''), { crossings: [{ with: 'nobody', kind: 'whisper', note: 'n' }] })]).some((e) => /crossings names "nobody"/.test(e)), 'a crossing with a missing chapter is an error');
const other = { ...chapter(body('')), walk: { ...walk, slug: 'priya', chapter: 1, start: walk.start.replace(/^\d{4}-\d{2}-\d{2}/, '2026-01-15') } };
ok(validateChapters([chapter(body('<cross to="priya">c</cross>')), other]).length === 0, 'a <cross> to a real chapter passes');
ok(validateChapters([chapter(body('<sound id="stillness-3" kind="whisper">p</sound>'))]).some((e) => /stillness-3/.test(e)), 'a <sound> missing from walk.sounds is an error');
const withSound = chapter(body('<sound id="stillness-3" kind="whisper">p</sound>'), { sounds: [{ kind: 'whisper', id: 'stillness-3', label: 'L' }] });
ok(validateChapters([withSound]).length === 0, 'a <sound> listed in walk.sounds passes');
const wrongKind = chapter(body('<sound id="stillness-3" kind="bell">p</sound>'), { sounds: [{ kind: 'whisper', id: 'stillness-3', label: 'L' }] });
ok(validateChapters([wrongKind]).length === 1, 'the same id under another kind is an error');

const dup = { ...chapter(body('')), walk: { ...walk, slug: 'priya' } };
ok(validateChapters([chapter(body('')), dup]).some((e) => /already taken/.test(e)), 'two chapters with one number is an error');
ok(validateChapters([chapter(body(''), { chapter: walk.chapter === 1 ? 2 : 1 })]).some((e) => /local month/.test(e)), 'a chapter number off the walk month is an error');
ok(validateChapters([chapter(body(''))]).every((e) => !/local month|shares the turning/.test(e)), 'the real chapter matches its month');
const sameTurning = { ...chapter(body('')), walk: { ...walk, slug: 'priya', chapter: walk.chapter } };
ok(validateChapters([chapter(body('')), sameTurning]).some((e) => /shares the turning/.test(e) || /already taken/.test(e)), 'two chapters on one turning are flagged');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
