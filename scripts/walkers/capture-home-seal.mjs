// Runs today's js/seal.js under a minimal DOM shim and writes the seal SVG it
// renders to js/fixtures/seal-home.svg. Re-run only if the homepage seal is
// changed on purpose. Moon mark is off (window.Moon absent), so the golden is
// date-independent.
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

const src = readFileSync(new URL('../../js/seal.js', import.meta.url), 'utf8');
let captured = '';
const stub = () => ({ style: {}, classList: { add() {}, remove() {} }, appendChild() {}, addEventListener() {}, querySelectorAll: () => [], querySelector: () => null, getAttribute: () => null });
const container = {
  style: {}, appendChild() {},
  set innerHTML(v) { captured = v; }, get innerHTML() { return captured; },
  querySelector: (sel) => (sel === '.seal-svg' ? stub() : null),
};
const ctx = {
  window: {}, crypto: webcrypto, TextEncoder,
  document: { querySelector: (s) => (s === '.goshuin-visual' ? container : null), createElement: stub, body: {} },
  getComputedStyle: () => ({ getPropertyValue: () => '' }),
  IntersectionObserver: function () { return { observe() {}, disconnect() {} }; },
};
vm.runInNewContext(src, ctx);
await new Promise((r) => setTimeout(r, 50));
const svg = captured.slice(0, captured.indexOf('</svg>') + '</svg>'.length);
if (!svg.startsWith('<svg')) throw new Error('capture failed: ' + captured.slice(0, 80));
writeFileSync(new URL('../../js/fixtures/seal-home.svg', import.meta.url), svg + '\n');
console.log('wrote js/fixtures/seal-home.svg (' + svg.length + ' chars)');
