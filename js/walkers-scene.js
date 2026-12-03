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
  // Lines from the published chapters, keyed to the fan's walker slugs.
  var WHISPERS = {
    rosa: 'She walked the last of the road at Pico’s speed, which was also hers.',
    ben: 'Somebody had stopped here before him and decided this spot was worth marking.',
    sarah: 'White, and the ice still knocking below, out of sight.',
    john: 'When he walked, the light walked.',
    tomas: 'Then he stood up, and the first ten steps were the worst of the day.',
    maya: 'Four steps in, four holding, four out, four holding.',
    priya: 'Somebody walking past this bench before the end of August would hear it, and she would never know who.',
    daniel: 'The crickets in the phone stopped. The others went on.',
    amara: 'When you stood still for those four minutes, which of the two lives were you standing in?',
    grace: 'I want to walk it with you.',
    elijah: 'He stopped once, halfway, with a hand on the bark of a pine, and waited for his breathing to come back level.',
    walter: 'Past the beach house the lake was the only light left.'
  };

  function currentMonth(now) { return now.getMonth() + 1; }

  function inkedSlugs(storage) {
    try {
      var v = JSON.parse(storage.getItem(KEY) || '[]');
      return Array.isArray(v) ? v.filter(function (s) { return typeof s === 'string'; }) : [];
    } catch (e) { return []; }
  }

  function currentRow(rows, now) {
    var month = currentMonth(now);
    for (var i = 0; i < rows.length; i++) {
      if (Number(rows[i].month) !== month) continue;
      var p = String(rows[i].walkDate).split('-');
      return {
        slug: rows[i].slug,
        name: rows[i].name,
        today: month === Number(p[1]) && now.getDate() === Number(p[2])
      };
    }
    return null;
  }

  function captionText(state, first) {
    var lead = state.today ? 'Today, ' + state.name + ' walks.' : 'this month';
    return first ? lead + ' · “' + first + '”' : lead;
  }

  function whisperFor(state) {
    var quote = state && WHISPERS[state.slug];
    if (typeof quote !== 'string') return null;
    return { quote: quote, href: 'walkers/' + state.slug + '/', label: state.name + '’s walk' };
  }

  var core = { KEY: KEY, currentMonth: currentMonth, inkedSlugs: inkedSlugs, currentRow: currentRow, captionText: captionText, whisperFor: whisperFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
  root.WalkersScene = core;
  if (typeof document === 'undefined') return;

  function svgEl(name, attrs) {
    var el = document.createElementNS(SVG_NS, name);
    Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    return el;
  }

  function lightMonth(fan, state) {
    var shape = fan.classList.contains('wf--portrait') ? 'portrait' : 'landscape';
    var row = fan.querySelector('.wf-row[data-slug="' + state.slug + '"]');
    var branch = fan.querySelector('.wf-branch[data-slug="' + state.slug + '"]');
    if (!row || !branch) return;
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

    var link = row.querySelector('.wf-link');
    link.setAttribute('aria-label', (state.today ? 'Today, ' + state.name + ' walks. ' : 'This month. ') + say.textContent);
    var first = row.getAttribute('data-first');
    var cap = svgEl('text', { 'class': 'wf-cap', 'aria-hidden': 'true', x: say.getAttribute('x'), y: say.getAttribute('y') });
    cap.textContent = captionText(state, first);
    link.appendChild(cap);
  }

  function isShown(fan) { return fan.getClientRects().length > 0; }

  function startMote(fan) {
    var mote = fan.querySelector('.wf-mote');
    var thread = fan.querySelector('.wf-thread--whisper');
    if (!mote || !thread || mote.firstChild) return;
    mote.setAttribute('cx', '0'); mote.setAttribute('cy', '0');
    var go = svgEl('animateMotion', { dur: '8s', repeatCount: 'indefinite', path: thread.getAttribute('d'), calcMode: 'linear' });
    var fade = svgEl('animate', { attributeName: 'opacity', dur: '8s', repeatCount: 'indefinite', values: '0;0.85;0.85;0', keyTimes: '0;0.15;0.85;1' });
    mote.appendChild(go); mote.appendChild(fade);
  }

  // The mote runs only on a drawing that is shown, while its scene is on
  // stage (always, when the story is not pinned).
  function syncMotes(fans, scene, story) {
    var onStage = !story || !story.classList.contains('walk-story--pinned') || !scene || scene.classList.contains('is-active');
    Array.prototype.forEach.call(fans, function (fan) {
      var run = onStage && isShown(fan);
      if (run) startMote(fan);
      if (typeof fan.pauseAnimations !== 'function') return;
      if (run) fan.unpauseAnimations(); else fan.pauseAnimations();
    });
  }

  function init() {
    var fans = document.querySelectorAll('.wf');
    if (!fans.length) return;
    var rows = Array.prototype.map.call(fans[0].querySelectorAll('.wf-row'), function (r) {
      return { slug: r.getAttribute('data-slug'), month: r.getAttribute('data-month'), walkDate: r.getAttribute('data-walk-date'), name: r.getAttribute('data-name') };
    });
    var now = currentRow(rows, new Date());
    var stone = document.querySelector('.hero-whisper');
    if (stone) {
      var refreshWhisper = function () {
        var note = whisperFor(currentRow(rows, new Date()));
        if (!note) return;
        stone.querySelector('blockquote').textContent = note.quote;
        stone.querySelector('a').setAttribute('href', note.href);
        stone.querySelector('.hero-whisper-walker').textContent = note.label;
      };
      refreshWhisper();
      stone.addEventListener('toggle', function () { if (stone.open) refreshWhisper(); });
    }
    var reduced = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var read = [];
    try { read = inkedSlugs(root.localStorage); } catch (e) { read = []; }
    Array.prototype.forEach.call(fans, function (fan) {
      if (now) lightMonth(fan, now);
      read.forEach(function (slug) {
        var b = fan.querySelector('.wf-branch[data-slug="' + slug + '"]');
        if (b) b.classList.add('wf--read');
      });
      fan.classList.add('wf--alive');
    });

    document.addEventListener('click', function (e) {
      var link = e.target.closest && e.target.closest('.wf-link');
      var slug = link && link.getAttribute('data-walker');
      if (slug && root.umami && typeof root.umami.track === 'function') root.umami.track('walkers-scene-click', { walker: slug });
    });

    if (reduced) return;
    var scene = fans[0].closest('.walk-story-scene');
    var story = fans[0].closest('.walk-story');
    var sync = function () { syncMotes(fans, scene, story); };
    sync();
    if (root.MutationObserver) {
      var watch = new root.MutationObserver(sync);
      if (scene) watch.observe(scene, { attributes: true, attributeFilter: ['class'] });
      if (story) watch.observe(story, { attributes: true, attributeFilter: ['class'] });
    }
    root.addEventListener('resize', sync);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(this);
