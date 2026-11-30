/* Scene 09 · Others: the fan of twelve walkers comes alive. Marks this
 * month with a moonlit halo and a caption, inks the branches of chapters
 * already read (localStorage, never sent), and starts the whisper's mote
 * and the footsteps. The core is DOM-free so js/walkers-scene.test.js can
 * run it under node. The fan is drawn and every link works without this.
 */
(function (root) {
  'use strict';
  var KEY = 'pilgrim.walkers.read';
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function currentMonth(now) { return now.getMonth() + 1; }

  function inkedSlugs(storage) {
    try {
      var v = JSON.parse(storage.getItem(KEY) || '[]');
      return Array.isArray(v) ? v.filter(function (s) { return typeof s === 'string'; }) : [];
    } catch (e) { return []; }
  }

  function slugForMonth(rows, month) {
    for (var i = 0; i < rows.length; i++) if (Number(rows[i].month) === month) return rows[i].slug;
    return null;
  }

  var core = { KEY: KEY, currentMonth: currentMonth, inkedSlugs: inkedSlugs, slugForMonth: slugForMonth };
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
  root.WalkersScene = core;
  if (typeof document === 'undefined') return;

  function svgEl(name, attrs) {
    var el = document.createElementNS(SVG_NS, name);
    Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    return el;
  }

  function lightMonth(fan, rows, slug) {
    var shape = fan.classList.contains('wf--portrait') ? 'portrait' : 'landscape';
    var row = fan.querySelector('.wf-row[data-slug="' + slug + '"]');
    var branch = fan.querySelector('.wf-branch[data-slug="' + slug + '"]');
    if (!row || !branch) return;
    row.classList.add('wf--now');
    branch.classList.add('wf--now');

    var halo = branch.cloneNode(false);
    halo.removeAttribute('data-slug');
    halo.style.stroke = '';
    halo.setAttribute('class', 'wf-branch wf-halo');
    halo.setAttribute('aria-hidden', 'true');
    halo.setAttribute('filter', 'url(#wf-soft-' + shape + ')');
    branch.parentNode.insertBefore(halo, branch);

    var say = row.querySelector('.wf-say');
    var glow = say.cloneNode(true);
    glow.setAttribute('class', 'wf-halotxt');
    glow.setAttribute('aria-hidden', 'true');
    glow.setAttribute('filter', 'url(#wf-soft-' + shape + ')');
    row.insertBefore(glow, row.firstChild);

    var first = row.getAttribute('data-first');
    if (first) {
      var cap = svgEl('text', { 'class': 'wf-cap', x: say.getAttribute('x'), y: say.getAttribute('y') });
      cap.textContent = 'this month · “' + first + '”';
      row.querySelector('.wf-link').appendChild(cap);
    }
  }

  function startMote(fan) {
    var mote = fan.querySelector('.wf-mote');
    var thread = fan.querySelector('.wf-thread--whisper');
    if (!mote || !thread) return;
    mote.setAttribute('cx', '0'); mote.setAttribute('cy', '0');
    var go = svgEl('animateMotion', { dur: '8s', repeatCount: 'indefinite', path: thread.getAttribute('d'), calcMode: 'linear' });
    var fade = svgEl('animate', { attributeName: 'opacity', dur: '8s', repeatCount: 'indefinite', values: '0;0.85;0.85;0', keyTimes: '0;0.15;0.85;1' });
    mote.appendChild(go); mote.appendChild(fade);
  }

  function init() {
    var fans = document.querySelectorAll('.wf');
    if (!fans.length) return;
    var reduced = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var read = [];
    try { read = inkedSlugs(root.localStorage); } catch (e) { read = []; }
    Array.prototype.forEach.call(fans, function (fan) {
      var rows = Array.prototype.map.call(fan.querySelectorAll('.wf-row'), function (r) {
        return { slug: r.getAttribute('data-slug'), month: r.getAttribute('data-month') };
      });
      var now = slugForMonth(rows, currentMonth(new Date()));
      if (now) lightMonth(fan, rows, now);
      read.forEach(function (slug) {
        var b = fan.querySelector('.wf-branch[data-slug="' + slug + '"]');
        if (b) b.classList.add('wf--read');
      });
      fan.classList.add('wf--alive');
      if (!reduced) startMote(fan);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(this);
