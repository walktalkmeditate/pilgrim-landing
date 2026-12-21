'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const BreatheTint = require('./breathe-tint.js');

const script = readFileSync(join(__dirname, 'now.js'), 'utf8');
const settle = () => new Promise(resolve => setImmediate(resolve));

function page({ reducedMotion = false } = {}) {
  let time = new Date(2026, 11, 20, 18).getTime();
  let tick;
  let pulses = 0;
  let reply = { total_walks: 3, last_walk_at: new Date(time - 60000).toISOString() };
  const nodes = new Map();
  const classes = new Set();
  const motion = { matches: reducedMotion, addEventListener() {} };

  function node(id) {
    if (!nodes.has(id)) nodes.set(id, {
      hidden: true,
      textContent: '',
      addEventListener() {}
    });
    return nodes.get(id);
  }

  node('lantern').classList = {
    remove(...names) { names.forEach(name => classes.delete(name)); },
    toggle(name, on) { if (on) classes.add(name); else classes.delete(name); },
    add(name) { classes.add(name); if (name === 'is-catching') pulses++; }
  };

  runInNewContext(script, {
    AbortSignal,
    BreatheTint,
    Date: class extends Date {
      constructor() { super(time); }
      static now() { return time; }
    },
    document: { hidden: false, getElementById: node, addEventListener() {} },
    window: { matchMedia: () => motion, addEventListener() {} },
    fetch(url) {
      // Leave the routes request pending to check that presence renders independently.
      if (!url.endsWith('/api/now')) return new Promise(() => {});
      return Promise.resolve({ ok: Boolean(reply), json: () => Promise.resolve(reply) });
    },
    setInterval(fn) { tick = fn; }
  });

  return {
    node,
    pulses: () => pulses,
    async poll(response, minutes = 0) {
      time += minutes * 60000;
      reply = response;
      tick();
      await settle();
    },
    walk(minutesAgo = 0) {
      return { total_walks: 4, last_walk_at: new Date(time - minutesAgo * 60000).toISOString() };
    }
  };
}

test('the lantern catches once for a newer walk and ignores repeated or older samples', async () => {
  const now = page();
  await settle();
  assert.equal(now.pulses(), 1);
  assert.equal(now.node('recent-line').textContent, 'Someone finished a walk in the last hour.');
  assert.equal(now.node('cumulative-count').textContent, '3');

  const latest = now.walk();
  await now.poll(latest);
  assert.equal(now.pulses(), 2);
  await now.poll(latest);
  await now.poll(now.walk(2));
  await now.poll(latest);
  assert.equal(now.pulses(), 2);
});

test('recent activity expires, while the prompt and totals survive an unavailable counter', async () => {
  const now = page();
  await settle();
  await now.poll(null);
  assert.equal(now.node('recent-line').textContent, 'Someone finished a walk in the last hour.');

  await now.poll(null, 60);
  assert.equal(now.node('recent-line').textContent, 'The collective is out of earshot for now.');
  assert.equal(now.node('cumulative-count').textContent, '3');
  assert.equal(now.node('walk-prompt').textContent, 'Notice the first window with a light on.');
  await now.poll(now.walk(65));
  assert.equal(now.node('recent-line').textContent, 'It’s quiet on the path for now.');
  assert.equal(now.pulses(), 1);
});

test('reduced motion keeps the lantern still through arrival and a new walk', async () => {
  const now = page({ reducedMotion: true });
  await settle();
  await now.poll(now.walk());
  assert.equal(now.pulses(), 0);
  assert.equal(now.node('recent-line').textContent, 'Someone finished a walk in the last hour.');
});
