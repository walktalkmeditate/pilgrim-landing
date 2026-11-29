/* Twelve Walkers, the chapter page. Reading state stays in this browser
 * (localStorage, never sent); sounds load only when pressed. The core is
 * DOM-free so js/walkers.test.js can run it under node.
 */
(function (root) {
  'use strict';
  var KEY = 'pilgrim.walkers.read';

  function readSet(storage) {
    try { var v = JSON.parse(storage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }
  function addRead(storage, slug) {
    var list = readSet(storage);
    if (list.indexOf(slug) === -1) list.push(slug);
    try { storage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* storage blocked: reading still works */ }
    return list;
  }
  function isWalkDay(walkDate, now) {
    var p = walkDate.split('-');
    return now.getMonth() + 1 === Number(p[1]) && now.getDate() === Number(p[2]);
  }
  var playing = new WeakMap();
  function playSound(button, AudioCtor) {
    var current = playing.get(button);
    if (current) {
      current.audio.pause(); playing.delete(button);
      button.textContent = current.label; button.setAttribute('data-state', 'stopped');
      return Promise.resolve('stopped');
    }
    if (!button.dataset.label) button.dataset.label = button.textContent;
    var label = button.dataset.label;
    var fail = function () { playing.delete(button); button.textContent = 'Couldn’t play this clip'; button.setAttribute('data-state', 'failed'); return 'failed'; };
    try {
      var audio = new AudioCtor(button.dataset.src);
      audio.addEventListener('ended', function () { playing.delete(button); button.textContent = label; button.setAttribute('data-state', 'stopped'); });
      audio.addEventListener('error', fail);
      playing.set(button, { audio: audio, label: label });
      return audio.play().then(function () { button.textContent = 'Stop'; button.setAttribute('data-state', 'playing'); return 'playing'; }, fail);
    } catch (e) { return Promise.resolve(fail()); }
  }

  var api = { readSet: readSet, addRead: addRead, isWalkDay: isWalkDay, playSound: playSound };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.WalkersPage = api;

  function track(name, data) { if (typeof umami !== 'undefined') umami.track(name, data); }
  function storage() { try { return root.localStorage; } catch (e) { return null; } }

  document.addEventListener('DOMContentLoaded', function () {
    var walker = (document.querySelector('.w-end') || {}).dataset;
    var slug = walker && walker.walker;
    var name = document.body.dataset.walkerName;

    var day = document.querySelector('.w-walk-day');
    if (day && isWalkDay(day.dataset.walkDate, new Date())) { day.textContent = 'Today, ' + name + ' walks.'; day.hidden = false; }

    var played = {};
    document.querySelectorAll('.w-sound').forEach(function (b) {
      b.hidden = false;
      b.addEventListener('click', function () {
        playSound(b, root.Audio).then(function (state) {
          if (state === 'playing' && !played[b.dataset.src]) { played[b.dataset.src] = true; track('walker-whisper-play', { walker: slug }); }
        });
      });
    });

    var ink = document.querySelector('.w-ink');
    if (ink && !root.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      ink.classList.add('w-ink--animate');
      var update = function () {
        var p = Math.min(1, Math.max(0, root.scrollY / (root.innerHeight * 0.6)));
        ink.style.setProperty('--w-ink-progress', String(1 - (0.35 + 0.65 * p)));
      };
      update(); root.addEventListener('scroll', update, { passive: true });
    }

    var end = document.querySelector('.w-end');
    if (end && 'IntersectionObserver' in root) {
      var io = new IntersectionObserver(function (entries) {
        if (!entries.some(function (e) { return e.isIntersecting; })) return;
        io.disconnect();
        var st = storage(); if (st) addRead(st, slug);
        track('walker-chapter-end', { walker: slug });
      });
      io.observe(end);
    }
  });
})(this);
