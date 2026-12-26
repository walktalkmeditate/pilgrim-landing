/* The film: one walk in 30 seconds. The walker standing on the page is its first frame, so opening it washes the page
   to bare paper around them, and then they start to walk. The films are made in pilgrim-ios, docs/app-store/header. */
(function (root) {
  'use strict';
  // foot: where the walker stands in the first frame, tall: how tall they are there, keep: which side stays when edges are lost,
  // end: where the last line goes, in the dark sky above the moon.
  const FILMS = {
    wide: { src: '/assets/film/walk-wide.mp4', first: '/assets/film/first-wide.webp', w: 2560, h: 1440, foot: [126.3, 1057.7], tall: 150, keep: 0.1, end: [0.324, 0.115] },
    tall: { src: '/assets/film/walk-tall.mp4', first: '/assets/film/first-tall.webp', w: 1440, h: 2560, foot: [194.4, 945.6], tall: 140, keep: 0.5, end: [0.5, 0.062] },
  };
  const MOST_LOST = 0.11, NIGHT = 20.6;
  const shape = (w, h) => (w < h ? FILMS.tall : FILMS.wide);
  // Fills the screen when that costs little of the picture, and shows all of it when it would cost more.
  function fit(f, w, h) {
    const cover = Math.max(w / f.w, h / f.h), whole = Math.min(w / f.w, h / f.h), s = 1 - whole / cover <= MOST_LOST ? cover : whole, bw = f.w * s, bh = f.h * s;
    return { s: s, w: bw, h: bh, x: (w - bw) * (bw > w ? f.keep : 0.5), y: (h - bh) / 2 };
  }
  const walkerAt = (f, box) => ({ x: box.x + f.foot[0] * box.s, y: box.y + f.foot[1] * box.s, h: f.tall * box.s });
  if (typeof module !== 'undefined' && module.exports) { module.exports = { FILMS: FILMS, shape: shape, fit: fit, walkerAt: walkerAt }; return; }

  const calm = root.matchMedia('(prefers-reduced-motion: reduce)');
  const el = (tag, name, text) => { const e = document.createElement(tag); if (name) e.className = name; if (text) e.textContent = text; return e; };
  const button = (text) => { const b = el('button', '', text); b.type = 'button'; return b; };

  function open(door) {
    const film = shape(root.innerWidth, root.innerHeight), stage = el('dialog', 'film'), paper = el('div', 'film-paper'), picture = el('video', 'film-picture');
    const hands = el('div', 'film-hands'), hold = button('Pause'), hush = button('Sound off'), leave = button('Close'), last = el('p', 'film-last'), draw = el('a', '', 'Now draw yours');
    stage.setAttribute('aria-label', 'One walk, in 30 seconds'); draw.href = '/draw'; draw.dataset.umamiEvent = 'film-draw'; last.hidden = true; last.append(draw);
    Object.assign(picture, { playsInline: true, preload: 'auto', poster: film.first, src: film.src }); hands.append(hold, hush, leave); stage.append(paper, picture, last, hands); document.body.append(stage);
    let box, arrived = false, begun = false, rest = 0;
    stage.classList.toggle('is-tall', film === FILMS.tall);
    const place = () => {
      box = fit(film, stage.clientWidth || root.innerWidth, stage.clientHeight || root.innerHeight);
      Object.assign(picture.style, { left: box.x + 'px', top: box.y + 'px', width: box.w + 'px', height: box.h + 'px' });
      picture.classList.toggle('is-low', box.y > 1); picture.classList.toggle('is-narrow', box.x > 1);
      Object.assign(last.style, { left: box.x + box.w * film.end[0] + 'px', top: Math.max(34, box.y + box.h * film.end[1]) + 'px' });
    };
    const wake = () => { stage.classList.remove('is-resting'); clearTimeout(rest); rest = setTimeout(() => { if (!picture.paused) stage.classList.add('is-resting'); }, 2600); };
    const label = () => { hold.textContent = picture.ended ? 'Watch again' : picture.paused && begun ? 'Play' : 'Pause'; hush.textContent = picture.muted ? 'Sound on' : 'Sound off'; };
    // A browser may refuse sound. Then the walk goes on without it, and the button says so.
    const play = () => picture.play().catch((e) => { if (e.name !== 'NotAllowedError' || picture.muted) return; picture.muted = true; return picture.play(); }).then(label, label);
    const begin = () => { if (stage.classList.contains('is-closing') || begun || !arrived || picture.readyState < 3) return; begun = true; picture.currentTime = 0; play(); wake(); };
    const close = () => {
      if (stage.classList.contains('is-closing')) return;
      stage.classList.add('is-closing'); picture.pause(); clearTimeout(rest); root.removeEventListener('resize', place);
      setTimeout(() => { stage.close(); picture.removeAttribute('src'); picture.load(); stage.remove(); document.documentElement.classList.remove('film-open'); document.dispatchEvent(new Event('film:close')); door.focus(); }, calm.matches ? 0 : 500);
    };

    // The stage takes the focus, not its first button, so that nobody who tapped sees a ring around Pause.
    stage.tabIndex = -1; stage.showModal(); stage.focus(); document.documentElement.classList.add('film-open'); document.dispatchEvent(new Event('film:open'));
    if (root.umami) root.umami.track(door.dataset.film);
    place(); root.addEventListener('resize', place);
    // Safari lets a video speak later only if it was started by the tap itself.
    picture.play().then(() => { if (!begun) picture.pause(); }, () => {});
    picture.addEventListener('canplay', begin);
    for (const e of ['play', 'pause', 'volumechange']) picture.addEventListener(e, () => { label(); if (begun) wake(); });
    picture.addEventListener('timeupdate', () => stage.classList.toggle('is-night', picture.currentTime > NIGHT));
    picture.addEventListener('ended', () => { last.hidden = false; label(); wake(); });
    picture.addEventListener('error', () => { if (stage.classList.contains('is-closing')) return; last.hidden = false; hold.hidden = hush.hidden = true; last.classList.add('is-ink'); last.setAttribute('role', 'alert'); last.textContent = 'The film did not arrive. Please try again in a moment.'; });
    hold.onclick = () => { if (!begun) return; if (!picture.paused) return picture.pause(); last.hidden = true; play(); };
    hush.onclick = () => { picture.muted = !picture.muted; };
    leave.onclick = close; picture.onclick = () => { if (!stage.classList.contains('is-resting')) hold.click(); }; stage.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
    for (const e of ['pointermove', 'click', 'keydown', 'focusin']) stage.addEventListener(e, wake);

    const there = () => { arrived = true; stage.classList.add('is-there'); begin(); };
    if (calm.matches) { there(); return; }
    const figure = door.querySelector('.film-walker'), at = walkerAt(film, box), from = figure.getBoundingClientRect(), walker = el('img', 'film-walker is-crossing');
    // the picture of the walker is as wide as they are tall, with their feet a twelfth from its foot
    walker.src = figure.currentSrc || figure.src; walker.alt = ''; Object.assign(walker.style, { width: at.h + 'px', height: at.h * 1.2 + 'px', left: at.x - at.h / 2 + 'px', top: at.y - at.h * 1.1 + 'px' }); stage.insertBefore(walker, hands);
    const k = from.width / at.h, way = walker.animate([{ transform: 'translate(' + (from.left - at.x + at.h / 2) + 'px,' + (from.top - at.y + at.h * 1.1) + 'px) scale(' + k + ')' }, { transform: 'none' }], { duration: 1300, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'both' });
    way.finished.then(there, there);
  }

  for (const door of document.querySelectorAll('.film-door')) {
    let warm = false; const near = () => { if (warm) return; warm = true; const l = el('link'); l.rel = 'preload'; l.as = 'image'; l.href = shape(root.innerWidth, root.innerHeight).first; document.head.append(l); };
    door.addEventListener('pointerenter', near); door.addEventListener('focus', near);
    door.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || !root.HTMLDialogElement || document.querySelector('dialog.film')) return; e.preventDefault(); open(door); });
  }
})(typeof window !== 'undefined' ? window : this);
