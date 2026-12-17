/*
 * /walk — fetches the duck's feed, its road and its almanac, and hands them
 * to the opening (js/walk-opening.js) and the road (js/walk-road.js).
 */

(function () {
  "use strict";

  const Core = window.WalkCore;

  const FEED_URL =
    "https://cdn.jsdelivr.net/gh/walktalkmeditate/rubberduck-walk@main/feed.json";
  const ALMANAC_URL =
    "https://cdn.jsdelivr.net/gh/walktalkmeditate/rubberduck-walk@main/almanac.ics";
  const SVG_NS = "http://www.w3.org/2000/svg";
  const STALE_FEED_DAYS = Core.STALE_DAYS;

  // ---- Ambient delight: long-press ink ----
  // Theme + constellation handled by shared main.js + universe.js.

  // Long-press anywhere on the page → leave an ephemeral sumi-e mark at the
  // pointer position. Fades over 3s. Ignores links, buttons, and the moon
  // toggle so normal interactions still work. Listeners are on document (not
  // .walk-main) so the feature works in the wide side gutters too — on a
  // 1400px viewport the centered main is only 780px wide, leaving 310px of
  // gutter on each side that would otherwise be dead.
  function installLongPressBrush() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const THRESHOLD_MS = 450;
    const MOVE_TOL = 12;
    let timer = null;
    let startX = 0, startY = 0;
    const cancel = () => {
      if (timer) { clearTimeout(timer); timer = null; }
    };
    document.addEventListener("pointerdown", (e) => {
      if (e.target.closest("a, button, input, [role=button]")) return;
      startX = e.clientX; startY = e.clientY;
      timer = setTimeout(() => {
        spawnBrushMark(startX, startY);
        timer = null;
      }, THRESHOLD_MS);
    });
    document.addEventListener("pointerup", cancel);
    document.addEventListener("pointercancel", cancel);
    document.addEventListener("pointermove", (e) => {
      if (!timer) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > MOVE_TOL) cancel();
    });
  }
  // Calligraphy brush primitives — seven distinct stroke shapes inspired by
  // CJK brush fundamentals. Random pick combined with random scale, rotation,
  // width, opacity, and occasional red ink makes every long-press feel like
  // a real gesture instead of a stamped macro.
  const BRUSH_STROKES = [
    // Horizontal flick (ichi, 一)
    { d: "M 10 26 C 26 12, 52 10, 72 22 C 92 30, 108 30, 114 26" },
    // S-curve sweep
    { d: "M 10 30 C 30 10, 60 42, 90 18 C 105 8, 112 15, 115 20" },
    // Hook with kick
    { d: "M 10 22 C 40 20, 70 22, 90 28 L 108 42" },
    // Left-falling taper (pie, 丿)
    { d: "M 100 10 C 80 18, 45 30, 12 45" },
    // Right-falling taper (na, 乀)
    { d: "M 12 10 C 40 20, 75 30, 108 45" },
    // Dry-brush (horizontal flick, broken into dashes)
    { d: "M 10 26 C 26 12, 52 10, 72 22 C 92 30, 108 30, 114 26", dasharray: "3 4 6 3 8 3 5 5" },
    // Comma curl
    { d: "M 10 22 C 40 12, 80 20, 95 30 C 100 35, 98 40, 92 42" },
  ];

  function spawnBrushMark(x, y) {
    // Constellation mode swaps the ink stroke for a tiny starburst so the
    // gesture matches the cosmic palette of the mode.
    if (document.body.classList.contains("constellation")) {
      spawnStarPuff(x, y);
      return;
    }
    const stroke = BRUSH_STROKES[Math.floor(Math.random() * BRUSH_STROKES.length)];
    // 1-in-15 presses draw in vermilion — the same red the goshuin seal uses.
    // A tiny echo of the stamp, for anyone pressing often enough to notice.
    const isRed = Math.random() < 1 / 15;
    const color = isRed ? "var(--walk-red-seal, #a43a2e)" : "var(--walk-ink, #2c241e)";
    const strokeWidth = 4 + Math.random() * 5;       // 4-9 — bold to fine
    const strokeOpacity = 0.4 + Math.random() * 0.3; // 0.4-0.7 — fresh to dry
    const scale = 0.7 + Math.random() * 0.6;         // 0.7-1.3
    const rot = Math.random() * 360 - 180;           // full direction range

    const mark = document.createElementNS(SVG_NS, "svg");
    mark.setAttribute("class", "walk-brush-mark");
    mark.setAttribute("viewBox", "0 0 120 50");
    mark.setAttribute("aria-hidden", "true");
    mark.style.left = x + "px";
    mark.style.top = y + "px";
    mark.style.setProperty("--mark-rot", rot + "deg");
    mark.style.setProperty("--mark-scale", String(scale));

    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", stroke.d);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", String(strokeWidth));
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-opacity", String(strokeOpacity));
    path.setAttribute("filter", "url(#brush-fiber)");
    if (stroke.dasharray) path.setAttribute("stroke-dasharray", stroke.dasharray);
    path.style.color = color;
    mark.append(path);
    document.body.append(mark);
    setTimeout(() => mark.remove(), 3100);

    // 30% of presses fleck 1-3 ink dots outward from the stroke center.
    // Dots start AT the stroke origin and fly to their destination during the
    // opening of the animation — reads as ink flecking off the brush as it
    // lifts, which is the right mental model for the deliberate 450ms hold.
    if (Math.random() < 0.3) {
      const count = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        const dx = (Math.random() - 0.5) * 80;
        const dy = (Math.random() - 0.5) * 50;
        spawnSplatterDot(x, y, dx, dy, color);
      }
    }
  }

  function spawnSplatterDot(centerX, centerY, dx, dy, color) {
    const dot = document.createElement("div");
    dot.className = "walk-splatter";
    dot.setAttribute("aria-hidden", "true");
    dot.style.left = centerX + "px";
    dot.style.top = centerY + "px";
    // Bumped from 2-5px to 5-10px — the sumi-dot filter needs enough pixel
    // area to read as an ink droplet; anything smaller gets fragmented into
    // near-invisible speckle by the displacement map.
    dot.style.setProperty("--size", (5 + Math.random() * 5) + "px");
    dot.style.setProperty("--dx", dx + "px");
    dot.style.setProperty("--dy", dy + "px");
    // Stagger each dot slightly so they don't all launch at once.
    dot.style.setProperty("--delay", (Math.random() * 80) + "ms");
    dot.style.color = color;
    document.body.append(dot);
    setTimeout(() => dot.remove(), 3000);
  }

  function spawnStarPuff(x, y) {
    const count = 3 + Math.floor(Math.random() * 3); // 3-5 dots
    for (let i = 0; i < count; i++) {
      const star = document.createElement("div");
      star.className = "walk-star-puff";
      star.setAttribute("aria-hidden", "true");
      const angle = Math.random() * Math.PI * 2;
      const radius = 4 + Math.random() * 22;
      star.style.left = (x + Math.cos(angle) * radius) + "px";
      star.style.top = (y + Math.sin(angle) * radius) + "px";
      star.style.setProperty("--size", (2 + Math.random() * 3) + "px");
      star.style.setProperty("--delay", (Math.random() * 180) + "ms");
      document.body.append(star);
      setTimeout(() => star.remove(), 1900);
    }
  }

  // Lets a local server photograph any hour; production always uses now.
  function nowMs() {
    const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    const at = Date.parse(new URLSearchParams(location.search).get("at") || "");
    return local && !Number.isNaN(at) ? at : Date.now();
  }

  function almanacUrl() {
    const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    const override = new URLSearchParams(location.search).get("almanac");
    return local && override ? override : ALMANAC_URL;
  }

  // The duck's almanac (rubberduck-walk) says when it may set out again.
  // Missing or unreadable, the blank paper shows no countdown rather than a
  // wrong one.
  async function loadDeparture() {
    try {
      const res = await fetch(almanacUrl());
      if (res.ok) return window.WalkRoadCore.departureDate(window.WalkRoadCore.parseAlmanac(await res.text()));
      if (res.status !== 404) console.warn(`almanac: HTTP ${res.status}`);
    } catch (err) {
      console.warn("almanac:", err);
    }
    return null;
  }

  // A road baked after this page shipped may have no scroll yet; the opening
  // then drops the hour rather than guessing the time zone.
  async function loadScroll(route) {
    try {
      const res = await fetch(`assets/walk/scrolls/${encodeURIComponent(route)}.json`);
      if (res.ok) return await res.json();
      if (res.status !== 404) console.warn(`scroll for ${route}: HTTP ${res.status}`);
    } catch (err) {
      console.warn(`scroll for ${route}:`, err);
    }
    return null;
  }

  // Lets a local server preview fixture feeds; production always reads the CDN.
  function feedUrl() {
    const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    const override = new URLSearchParams(location.search).get("feed");
    return local && override ? override : FEED_URL;
  }


  const archives = new Map();
  let unfurlToken = 0;
  let unfurled = null;

  function reducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function fold(shelf, box) {
    for (const b of shelf.querySelectorAll(".walk-shelf-seal")) b.setAttribute("aria-expanded", "false");
    if (unfurled) {
      unfurled.destroy();
      unfurled = null;
    }
    box.replaceChildren();
    box.hidden = true;
  }

  async function unfurl(p, first, button, shelf, box) {
    const mine = ++unfurlToken;
    const open = button.getAttribute("aria-expanded") === "true";
    fold(shelf, box);
    if (open) return;
    button.setAttribute("aria-expanded", "true");
    box.hidden = false;
    const note = document.createElement("p");
    note.className = "walk-unfurl-note";
    note.setAttribute("role", "status");
    note.textContent = "Unfurling…";
    box.append(note);

    let archive;
    let scroll;
    try {
      if (!archives.has(p.archive)) {
        const res = await fetch(p.archive);
        if (!res.ok) throw new Error(`archive ${res.status}`);
        archives.set(p.archive, await res.json());
      }
      archive = archives.get(p.archive);
      scroll = await loadScroll(p.route);
    } catch (err) {
      if (mine !== unfurlToken) return;
      console.error(err);
      note.textContent = "The road could not be unfurled just now.";
      button.setAttribute("aria-expanded", "false");
      return;
    }
    if (mine !== unfurlToken) return;
    note.remove();
    const host = document.createElement("div");
    box.append(host);
    try {
      unfurled = window.WalkRoad.mount(host, {
        items: Core.groupRest(archive.entries || []),
        scroll,
        label: `The duck’s days on the ${p.name}`,
        plate: p,
        origin: { first, routeName: p.name },
        reduce: reducedMotion(),
      });
    } catch (err) {
      console.error(err);
      fold(shelf, box);
      box.hidden = false;
      note.textContent = "The road could not be unfurled just now.";
      box.append(note);
      return;
    }
    // The reader goes where the road went, not left behind on the shelf.
    const name = host.querySelector(".walk-road-plate-title");
    if (name) {
      name.tabIndex = -1;
      name.focus({ preventScroll: true });
    }
    host.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" });
  }

  function renderShelf(feed) {
    const shelf = document.getElementById("walk-shelf");
    const box = document.getElementById("walk-unfurled");
    const all = feed.pilgrimages || [];
    const done = all.filter((p) => p.route !== feed.duck.route && p.archive);
    if (!shelf || !box || done.length === 0) return;
    for (const p of done) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "walk-shelf-seal";
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-controls", "walk-unfurled");
      window.WalkRoad.seal(Core.sealFor(p), button, "walk-shelf-seal-mark");
      const caption = document.createElement("span");
      caption.textContent = Core.sealCaption(p);
      button.append(caption);
      button.addEventListener("click", () => unfurl(p, all.indexOf(p) === 0, button, shelf, box));
      shelf.append(button);
    }
    shelf.hidden = false;
  }

  async function main() {
    installLongPressBrush();

    const host = document.getElementById("walk-road");
    const empty = document.getElementById("walk-empty");
    if (!host) return;

    let feed;
    try {
      const res = await fetch(feedUrl(), { cache: "no-store" });
      if (!res.ok) throw new Error(`Feed fetch failed: ${res.status}`);
      feed = await res.json();
    } catch (err) {
      const stateEl = document.getElementById("walk-state-line");
      if (stateEl) stateEl.textContent = "The duck is somewhere.";
      const opening = document.getElementById("walk-opening");
      if (opening) opening.dataset.sky = "day";
      console.error(err);
      return;
    }

    const [scroll, departure] = await Promise.all([
      loadScroll(feed.duck.route),
      feed.duck.mode === "resting" ? loadDeparture() : null,
    ]);
    const items = Core.groupRest((feed.entries ?? []).filter((e) => e.route === feed.duck.route));
    const profile = scroll && scroll.profile ? scroll.profile : [];
    const kms = window.WalkRoadCore.placeDays(items, profile);
    try {
      window.WalkOpening.render(feed, { now: nowMs(), scroll, departure, duckKm: kms.find((k) => k !== null) ?? null });
    } catch (err) {
      console.error(err);
      document.getElementById("walk-opening").dataset.sky = "day";
      document.getElementById("walk-state-line").textContent = Core.stateLine(feed, STALE_FEED_DAYS, nowMs());
    }
    try {
      renderShelf(feed);
    } catch (err) {
      console.error(err);
    }

    if (items.length === 0) {
      if (empty) empty.hidden = false;
      return;
    }
    try {
      window.WalkRoad.mount(host, {
        items,
        kms,
        scroll,
        label: `The duck’s days on the ${feed.duck.routeName}`,
        plate: feed.duck.mode === "resting" ? (feed.pilgrimages || []).find((p) => p.route === feed.duck.route) || null : null,
        ongoingRest: feed.duck.mode === "resting",
        watch: feed.duck.watch ? { name: feed.duck.watch, ja: feed.duck.watchJa || null } : null,
        origin: {
          first: !(feed.pilgrimages || []).some((p) => p.route !== feed.duck.route),
          routeName: feed.duck.routeName,
        },
        reduce: reducedMotion(),
        walker: true,
        onRegion: washFor,
      });
      window.WalkOpening.path();
      if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(() => window.WalkOpening.path());
    } catch (err) {
      console.error(err);
    }
  }

  // A faint tint for the province the ink is crossing, washed over the page.
  function washFor(region) {
    const wash = document.getElementById("walk-wash");
    if (!wash) return;
    const tint = window.WalkRoadCore.regionTint(region);
    if (!tint) {
      wash.style.opacity = "0";
      return;
    }
    wash.style.backgroundColor = `rgba(${tint}, 0.08)`;
    wash.style.opacity = "1";
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", main);
  } else {
    main();
  }
})();
