/*
 * /walk — fetches the duck's feed and renders it as a sumi-e ink journey.
 *
 * Port + elaboration of CalligraphyPathRenderer + WalkDotView from the
 * Pilgrim iOS app (Pilgrim/Scenes/Home/*.swift).
 */

(function () {
  "use strict";

  const Core = window.WalkCore;
  const formatDate = Core.formatDate;

  const FEED_URL =
    "https://cdn.jsdelivr.net/gh/walktalkmeditate/rubberduck-walk@main/feed.json";
  const DUCK_GIF = "assets/duck/duck.gif";
  const DUCK_STILL_PNG = "assets/duck/duck-still.png";
  const DUCK_LINK = "https://chiefrubberduck.org";

  // kind priority: threshold > letter > meditation > offering. Used to pick the
  // "latest" entry when two entries share a date (e.g., a recovery + meditation).
  const KIND_PRIORITY = { threshold: 4, letter: 3, meditation: 2, stillness: 2, offering: 1 };

  function latestEntry(entries) {
    if (!entries || entries.length === 0) return null;
    // entries are already sorted by date desc in feed builder. Tiebreak on kind, then array order.
    const top = entries[0];
    const sameDate = entries.filter((e) => e.date === top.date);
    if (sameDate.length === 1) return top;
    sameDate.sort((a, b) => (KIND_PRIORITY[b.kind] ?? 0) - (KIND_PRIORITY[a.kind] ?? 0));
    return sameDate[0];
  }

  function duckMarkerSrc(entries) {
    const top = latestEntry(entries);
    if (top && (top.kind === "meditation" || top.kind === "stillness")) return DUCK_STILL_PNG;
    return DUCK_GIF;
  }
  const SVG_NS = "http://www.w3.org/2000/svg";
  const XLINK_NS = "http://www.w3.org/1999/xlink";
  const STALE_FEED_DAYS = 10;

  // Layout constants (matching CalligraphyPathRenderer's verticalSpacing/maxMeander/topInset).
  const VERTICAL_SPACING = 124;
  const MAX_MEANDER = 32;  // ~1/4 of vertical spacing, like the app
  const TOP_INSET = 40;
  const BOTTOM_INSET = 72;
  const STROKE_MIN = 1.6;
  const STROKE_MAX = 3.6;
  const PATH_WIDTH = 110;
  const PATH_WIDTH_MOBILE = 54;

  // Seasonal palette (spring → moss, summer → rust, autumn → dawn, winter → ink).
  function seasonForDate(iso) {
    const m = Number(iso.slice(5, 7));
    if (m >= 3 && m <= 5) return "moss";
    if (m >= 6 && m <= 8) return "rust";
    if (m >= 9 && m <= 11) return "dawn";
    return "ink";
  }

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function seasonColor(key) {
    return cssVar(`--walk-${key}`) || "#7a8b6f";
  }

  // Dot body radius by kind.
  const DOT_RADIUS = {
    offering: 9,
    notice: 8,
    threshold: 13,
    letter: 10,
    meditation: 9,
  };

  // Deterministic x-meander per entry — stable hash so a given entry
  // always sits at the same horizontal position across reloads.
  function meanderHash(entry) {
    const s = `${entry.date}:${entry.route}:${entry.stage}:${entry.glyph}`;
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) / 0xffffffff; // 0..1
  }
  function meanderOffset(entry) {
    return (meanderHash(entry) - 0.5) * MAX_MEANDER * 1.6;
  }

  function ageClass(ageDays) {
    if (ageDays <= 30) return "";
    if (ageDays <= 90) return "walk-entry--age-soft";
    return "walk-entry--age-distant";
  }

  // Absolute days between two ISO date strings (date-only, UTC-normalized).
  function daysBetween(isoA, isoB) {
    if (!isoA || !isoB) return 0;
    const a = new Date(isoA + "T00:00:00Z").getTime();
    const b = new Date(isoB + "T00:00:00Z").getTime();
    if (Number.isNaN(a) || Number.isNaN(b)) return 0;
    return Math.abs((b - a) / 86_400_000);
  }

  function feedAgeDays(feed) {
    if (!feed.generatedAt) return 0;
    const generated = new Date(feed.generatedAt).getTime();
    if (Number.isNaN(generated)) return 0;
    return Math.floor((Date.now() - generated) / (1000 * 60 * 60 * 24));
  }

  function renderStateLine(feed) {
    const el = document.getElementById("walk-state-line");
    if (el) el.textContent = Core.stateLine(feed, STALE_FEED_DAYS, Date.now());
  }

  function renderStatsLine(feed) {
    const el = document.getElementById("walk-stats-line");
    if (!el) return;
    const d = feed.duck;
    const parts = [];
    if (typeof d.daysOnRoute === "number") {
      parts.push(`day ${Math.max(1, d.daysOnRoute)}`);
    }
    if (typeof d.kmFromStart === "number" && typeof d.totalKm === "number") {
      parts.push(`${formatKm(d.kmFromStart)} of ${d.totalKm} km`);
    } else if (typeof d.kmFromStart === "number") {
      parts.push(`${formatKm(d.kmFromStart)} km`);
    }
    if (parts.length === 0) {
      el.textContent = "";
      return;
    }
    el.textContent = "";
    parts.forEach((p, i) => {
      if (i > 0) {
        const sep = document.createElement("span");
        sep.className = "walk-stats-sep";
        sep.setAttribute("aria-hidden", "true");
        sep.textContent = "·";
        el.append(sep);
      }
      const span = document.createElement("span");
      span.textContent = p;
      el.append(span);
    });
  }

  function formatKm(v) {
    if (v >= 10) return String(Math.round(v));
    return v.toFixed(1).replace(/\.0$/, "");
  }

  // Render a small red-ink goshuin at bottom-left showing the current stage's
  // kanji — circular to match the Pilgrim app and the landing-page seal.
  function renderStageSeal(feed) {
    const el = document.getElementById("walk-stage-seal");
    if (!el) return;
    const kanji = Core.kanjiFor(feed.duck);
    if (!kanji) {
      el.hidden = true;
      return;
    }
    const chars = [...kanji].length;
    const fontSize = chars <= 2 ? 26 : chars === 3 ? 20 : chars === 4 ? 16 : 13;

    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 80 80");
    svg.setAttribute("aria-hidden", "true");

    const outer = document.createElementNS(SVG_NS, "circle");
    outer.setAttribute("class", "walk-stage-seal-frame");
    outer.setAttribute("cx", "40");
    outer.setAttribute("cy", "40");
    outer.setAttribute("r", "36");
    svg.append(outer);

    const inner = document.createElementNS(SVG_NS, "circle");
    inner.setAttribute("class", "walk-stage-seal-frame-inner");
    inner.setAttribute("cx", "40");
    inner.setAttribute("cy", "40");
    inner.setAttribute("r", "32");
    svg.append(inner);

    const text = document.createElementNS(SVG_NS, "text");
    text.setAttribute("class", "walk-stage-seal-kanji");
    text.setAttribute("x", "40");
    text.setAttribute("y", "46");
    text.setAttribute("font-size", String(fontSize));
    text.textContent = kanji;
    svg.append(text);

    while (el.firstChild) el.removeChild(el.firstChild);
    el.append(svg);
  }

  // Render the duck's real geographic route as a faint watermark behind the
  // page. Always draws the full outline so there's geographic context even
  // at stage 1; overlays the walked portion more prominently.
  function renderBgMap(feed) {
    const container = document.getElementById("walk-bgmap");
    if (!container) return;
    const path = feed.routePath ? feed.routePath[feed.duck.route] : null;
    if (!Array.isArray(path) || path.length < 2) return;

    const currentStage = Math.max(1, Math.min(path.length, feed.duck.stage));
    const walked = path.slice(0, currentStage);

    const allLons = path.map((p) => p[0]);
    const allLats = path.map((p) => p[1]);
    const frameLonMin = Math.min(...allLons);
    const frameLonMax = Math.max(...allLons);
    const frameLatMin = Math.min(...allLats);
    const frameLatMax = Math.max(...allLats);
    const lonRange = frameLonMax - frameLonMin || 1;
    const latRange = frameLatMax - frameLatMin || 1;

    const W = 800;
    const H = 800;
    const PAD = 60;

    function project(lon, lat) {
      const x = PAD + ((lon - frameLonMin) / lonRange) * (W - 2 * PAD);
      const y = PAD + ((frameLatMax - lat) / latRange) * (H - 2 * PAD);
      return [x, y];
    }

    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svg.setAttribute("class", "walk-bgmap-svg");

    // Full outline of the route (geographic context — faint)
    const fullPts = path.map((p) => project(p[0], p[1]).join(",")).join(" ");
    const full = document.createElementNS(SVG_NS, "polyline");
    full.setAttribute("points", fullPts);
    full.setAttribute("class", "walk-bgmap-full");
    svg.append(full);

    // Walked portion (only if >= 2 points — else just show the current-pos dot)
    if (walked.length >= 2) {
      const walkedPts = walked.map((p) => project(p[0], p[1]).join(",")).join(" ");
      const w = document.createElementNS(SVG_NS, "polyline");
      w.setAttribute("points", walkedPts);
      w.setAttribute("class", "walk-bgmap-walked");
      svg.append(w);
    }

    // Mark duck's current position
    const last = project(walked[walked.length - 1][0], walked[walked.length - 1][1]);
    const dot = document.createElementNS(SVG_NS, "circle");
    dot.setAttribute("cx", String(last[0]));
    dot.setAttribute("cy", String(last[1]));
    dot.setAttribute("r", "5");
    dot.setAttribute("class", "walk-bgmap-duck");
    svg.append(dot);

    while (container.firstChild) container.removeChild(container.firstChild);
    container.append(svg);
  }

  // Draw a small moon SVG for a given date, sized to inline with meta text.
  function buildEntryMoon(iso) {
    if (!window.Moon || typeof window.Moon.getMoonPhase !== "function") return null;
    const phase = window.Moon.getMoonPhase(new Date(iso + "T12:00:00Z"));
    const size = 11;
    const half = size / 2;
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "walk-entry-moon");
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));

    const bg = document.createElementNS(SVG_NS, "circle");
    bg.setAttribute("cx", String(half));
    bg.setAttribute("cy", String(half));
    bg.setAttribute("r", String(half));
    bg.setAttribute("fill", "currentColor");
    bg.setAttribute("fill-opacity", "0.65");
    svg.append(bg);

    const shadow = document.createElementNS(SVG_NS, "path");
    let d;
    if (phase < 0.5) {
      const sweep = 1 - phase * 4;
      d = [
        `M ${half} 0`,
        `A ${half} ${half} 0 0 1 ${half} ${size}`,
        `C ${half + half * sweep} ${half + half * 0.55}, ${half + half * sweep} ${half - half * 0.55}, ${half} 0`,
        "Z",
      ].join(" ");
    } else {
      const sweep = (phase - 0.5) * 4 - 1;
      d = [
        `M ${half} ${size}`,
        `A ${half} ${half} 0 0 1 ${half} 0`,
        `C ${half - half * sweep} ${half - half * 0.55}, ${half - half * sweep} ${half + half * 0.55}, ${half} ${size}`,
        "Z",
      ].join(" ");
    }
    shadow.setAttribute("d", d);
    shadow.setAttribute("fill", "var(--walk-parchment)");
    svg.append(shadow);

    svg.setAttribute("aria-label", window.Moon.getMoonPhaseName(phase));
    return svg;
  }

  // ---- Entry card ----

  function buildEntryCard(entry, opts) {
    const el = document.createElement("article");
    el.className = `walk-entry walk-entry--${entry.kind} ${opts && opts.ageless ? "" : ageClass(entry.ageDays)}`.trim();
    el.style.setProperty("--dot-i", String(entry._index));

    const meta = document.createElement("div");
    meta.className = "walk-entry-meta";
    const date = document.createElement("span");
    date.className = "walk-entry-date";
    date.textContent = formatDate(entry.date);
    const stage = document.createElement("span");
    stage.className = "walk-entry-stage";
    stage.textContent = entry.stageName;
    const kanji = Core.kanjiFor(entry);
    if (kanji) {
      const ja = document.createElement("span");
      ja.className = "walk-entry-stage-ja";
      ja.textContent = kanji;
      stage.append(ja);
    }
    const moon = buildEntryMoon(entry.date);
    meta.append(date);
    if (moon) meta.append(moon);
    meta.append(stage);
    el.append(meta);

    // Sub-meta: weather + distance-from-last on their own soft line
    const subBits = [];
    if (entry.weather) subBits.push({ cls: "walk-entry-weather", text: entry.weather });
    if (typeof entry.kmSinceLastEntry === "number" && entry.kmSinceLastEntry > 0) {
      subBits.push({
        cls: "walk-entry-km",
        text: `${formatKm(entry.kmSinceLastEntry)} km from the last offering`,
      });
    }
    if (subBits.length > 0) {
      const sub = document.createElement("div");
      sub.className = "walk-entry-meta-sub";
      subBits.forEach((b, i) => {
        if (i > 0) {
          const sep = document.createElement("span");
          sep.className = "walk-stats-sep";
          sep.setAttribute("aria-hidden", "true");
          sep.textContent = "·";
          sub.append(sep);
        }
        const span = document.createElement("span");
        span.className = b.cls;
        span.textContent = b.text;
        sub.append(span);
      });
      el.append(sub);
    }

    const glyph = document.createElement("div");
    glyph.className = "walk-entry-glyph";
    glyph.textContent = entry.glyph;
    el.append(glyph);

    const body = document.createElement("div");
    body.className = "walk-entry-body";
    const paragraphs = Array.isArray(entry.paragraphs) ? entry.paragraphs : [];
    for (const p of paragraphs) {
      const pEl = document.createElement("p");
      pEl.textContent = p;
      body.append(pEl);
    }
    el.append(body);

    if (entry.heard && (entry.kind === "offering" || entry.kind === "threshold")) {
      const heardEl = document.createElement("div");
      heardEl.className = "walk-entry-heard";
      heardEl.textContent = "— " + entry.heard;
      el.appendChild(heardEl);
    }

    if (entry.kind === "letter" && entry.author) {
      const author = document.createElement("p");
      author.className = "walk-entry-author";
      author.textContent = entry.author;
      el.append(author);
    }

    return el;
  }

  // Origin note — a quiet serif line beneath the oldest entry, marking where
  // the duck began. Leading kanji 鴨 ("duck") in vermilion so the origin
  // carries the same ink color as the goshuin at the bottom-left corner.
  function buildOriginNote(oldest, ctx) {
    if (!oldest) return null;
    const div = document.createElement("div");
    div.className = "walk-origin";
    const duck = document.createElement("span");
    duck.className = "walk-origin-duck";
    duck.setAttribute("aria-hidden", "true");
    duck.textContent = "鴨";
    const text = document.createElement("span");
    text.className = "walk-origin-text";
    text.textContent = Core.originLine(oldest, ctx);
    div.append(duck, text);
    return div;
  }

  // ---- SVG path + dots ----

  // Build a single curved stroke segment between two dots. Uses a filter
  // for organic brush-edge variation instead of stacking multiple paths.
  function buildBrushSegment(a, b, strokeWidth, swayEntry, dayGap, pathWidth) {
    const midY = (a.cy + b.cy) / 2;
    // Control-point offset scales with the actual segment height so the curve
    // looks the same whether entries are 100px or 300px apart.
    const segHeight = Math.abs(b.cy - a.cy) || VERTICAL_SPACING;
    // Days between the two entries amplify the sway — same-day entries draw
    // as tight straight-ish segments (continuous motion), multi-day gaps draw
    // as wide sweeping arcs (rest days). Geometry encodes cadence.
    //   0 days  → pace 0.25 (barely curved whisper)
    //   1 day   → pace 1.10 (normal)
    //   2 days  → pace 1.95
    //   3+ days → pace up to 3.00 (dramatic sweeping arc)
    const gap = typeof dayGap === "number" ? dayGap : 1;
    const pace = Math.min(3, 0.25 + gap * 0.85);
    // Scale sway to the viewBox width so the curve bows the same fraction
    // of column width on both desktop (viewBox=110) and mobile (viewBox=54).
    // Without this, the unscaled sway overflowed the narrow mobile column.
    const widthScale = (pathWidth || PATH_WIDTH) / PATH_WIDTH;
    const sway = (meanderHash(swayEntry) - 0.5) * MAX_MEANDER * 0.6 * pace * widthScale;
    const cp1x = a.cx + sway;
    const cp1y = midY - segHeight * 0.18;
    const cp2x = b.cx - sway;
    const cp2y = midY + segHeight * 0.18;

    const d = `M ${a.cx} ${a.cy} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${b.cx} ${b.cy}`;

    const seg = document.createElementNS(SVG_NS, "path");
    seg.setAttribute("d", d);
    seg.setAttribute("stroke-width", String(strokeWidth));
    seg.setAttribute("stroke-linecap", "round");
    seg.setAttribute("stroke-linejoin", "round");
    seg.setAttribute("fill", "none");
    return seg;
  }

  function buildPathSvg(entries, totalHeight, pathWidth, isNewestPulsing, centers, withDuck) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "walk-path");
    svg.setAttribute("viewBox", `0 0 ${pathWidth} ${totalHeight}`);
    svg.setAttribute("preserveAspectRatio", "xMidYMin meet");
    svg.style.height = `${totalHeight}px`;

    const centerX = pathWidth / 2;

    // When `centers` is passed in (measured from real card positions), use
    // those Y values so the dots align with entries regardless of how tall
    // each card's body copy ends up on any viewport. Fallback to the old
    // fixed-spacing math is kept for defensive callers.
    const positions = entries.map((entry, i) => ({
      cx: centerX + meanderOffset(entry) * (pathWidth / PATH_WIDTH),
      cy: centers ? centers[i] : TOP_INSET + i * VERTICAL_SPACING + VERTICAL_SPACING / 2,
      entry,
      index: i,
    }));

    // Path segments — one stroked curve per pair, plus a thin fiber overlay
    // offset slightly for an optical brush-hair effect.
    for (let i = 0; i < positions.length - 1; i++) {
      const a = positions[i];
      const b = positions[i + 1];
      const t = positions.length > 1 ? i / (positions.length - 1) : 0;
      // Newer segments thicker; older segments thinner (ink drying out).
      const width = STROKE_MIN + (STROKE_MAX - STROKE_MIN) * (1 - t);
      // Days between these two entries — b is older than a (feed is newest-
      // first), so dayGap measures the rest/travel time between writings.
      const dayGap = daysBetween(a.entry.date, b.entry.date);

      const main = buildBrushSegment(a, b, width, a.entry, dayGap, pathWidth);
      main.setAttribute("filter", "url(#brush-fiber)");
      let cls = "walk-path-stroke";
      if (t > 0.7) cls += " walk-path-stroke--oldest";
      else if (t > 0.4) cls += " walk-path-stroke--older";
      main.setAttribute("class", cls);
      main.style.setProperty("--seg-i", String(i));
      svg.append(main);

      // Single thin fiber overlay, offset 0.6px for brush-hair texture
      const fiber = buildBrushSegment(a, b, Math.max(0.6, width * 0.35), b.entry, dayGap, pathWidth);
      fiber.setAttribute("class", "walk-path-fiber");
      fiber.setAttribute("transform", "translate(0.6, 0.3)");
      fiber.style.setProperty("--seg-i", String(i));
      svg.append(fiber);
    }

    // Dots
    const filterIds = ["sumi-dot", "sumi-dot-2", "sumi-dot-3"];
    for (const pos of positions) {
      const { entry, cx, cy, index } = pos;
      const baseR = DOT_RADIUS[entry.kind] ?? 8;
      const color = seasonColor(seasonForDate(entry.date));

      if (entry.kind === "stillness") {
        const g = document.createElementNS(SVG_NS, "g");
        g.setAttribute("class", "walk-dot-group walk-dot-group--still");
        g.setAttribute("transform", `translate(${cx} ${cy})`);
        g.style.setProperty("--dot-i", String(index));
        const bleed = document.createElementNS(SVG_NS, "circle");
        bleed.setAttribute("class", "walk-dot-bleed");
        bleed.setAttribute("r", "24");
        bleed.setAttribute("fill", color);
        const ring = document.createElementNS(SVG_NS, "circle");
        ring.setAttribute("class", "walk-still-ring");
        ring.setAttribute("r", "15");
        ring.setAttribute("stroke", color);
        ring.setAttribute("filter", "url(#sumi-dot-3)");
        const pool = document.createElementNS(SVG_NS, "circle");
        pool.setAttribute("class", "walk-dot-pool");
        pool.setAttribute("r", "3.5");
        pool.setAttribute("fill", cssVar("--walk-ink"));
        g.append(bleed, ring, pool);
        svg.append(g);
        continue;
      }

      const group = document.createElementNS(SVG_NS, "g");
      group.setAttribute("class", "walk-dot-group");
      group.setAttribute("transform", `translate(${cx} ${cy})`);
      group.style.setProperty("--dot-i", String(index));

      // Ambient bleed (lighter, larger, distorted)
      const bleed = document.createElementNS(SVG_NS, "circle");
      bleed.setAttribute("class", "walk-dot-bleed");
      bleed.setAttribute("r", String(baseR * 2.1));
      bleed.setAttribute("fill", color);
      group.append(bleed);

      // Main dot body — sumi-e filter gives irregular edge
      const body = document.createElementNS(SVG_NS, "circle");
      const filterPick = filterIds[(meanderHash(entry) * 100 | 0) % filterIds.length];
      body.setAttribute("class", "walk-dot-body" + (filterPick !== "sumi-dot" ? " walk-dot-body--irregular" : ""));
      body.setAttribute("r", String(baseR));
      body.setAttribute("fill", color);
      body.setAttribute("filter", `url(#${filterPick})`);
      group.append(body);

      // Dark ink pool at center
      const pool = document.createElementNS(SVG_NS, "circle");
      pool.setAttribute("class", "walk-dot-pool");
      pool.setAttribute("r", String(baseR * 0.42));
      pool.setAttribute("fill", cssVar("--walk-ink"));
      group.append(pool);

      // Highlight sheen
      const hl = document.createElementNS(SVG_NS, "circle");
      hl.setAttribute("class", "walk-dot-highlight");
      hl.setAttribute("r", String(baseR * 0.3));
      hl.setAttribute("cx", String(-baseR * 0.25));
      hl.setAttribute("cy", String(-baseR * 0.3));
      group.append(hl);

      // Letter ring
      if (entry.kind === "letter") {
        const ring = document.createElementNS(SVG_NS, "circle");
        ring.setAttribute("class", "walk-dot-ring");
        ring.setAttribute("r", String(baseR + 4));
        ring.setAttribute("stroke", color);
        group.append(ring);
      }

      svg.append(group);
    }

    // Ripples on newest dot
    if (isNewestPulsing && positions.length > 0) {
      const top = positions[0];
      const topColor = seasonColor(seasonForDate(top.entry.date));
      for (let k = 0; k < 2; k++) {
        const r = document.createElementNS(SVG_NS, "circle");
        r.setAttribute("class", "walk-dot-ripple" + (k ? " walk-dot-ripple--delayed" : ""));
        r.setAttribute("cx", String(top.cx));
        r.setAttribute("cy", String(top.cy));
        r.setAttribute("r", "12");
        r.setAttribute("fill", "none");
        r.setAttribute("stroke", topColor);
        svg.append(r);
      }
    }

    // Duck marker — wrapped in an <a> that links to chiefrubberduck.org.
    // The duck's center sits on the dot's center so it reads as perched on it.
    if (withDuck && positions.length > 0) {
      const top = positions[0];
      const duckSize = 36;

      const anchor = document.createElementNS(SVG_NS, "a");
      anchor.setAttribute("class", "walk-duck-link");
      anchor.setAttribute("href", DUCK_LINK);
      anchor.setAttributeNS(XLINK_NS, "xlink:href", DUCK_LINK);
      anchor.setAttribute("target", "_blank");
      anchor.setAttribute("rel", "noopener noreferrer");

      const img = document.createElementNS(SVG_NS, "image");
      const markerSrc = duckMarkerSrc(entries);
      img.setAttributeNS(XLINK_NS, "xlink:href", markerSrc);
      img.setAttribute("href", markerSrc);
      img.setAttribute("class", "walk-duck-marker");
      img.setAttribute("x", String(top.cx - duckSize / 2));
      img.setAttribute("y", String(top.cy - duckSize / 2));
      img.setAttribute("width", String(duckSize));
      img.setAttribute("height", String(duckSize));

      anchor.append(img);
      svg.append(anchor);

      // Click the duck → a tiny sumi-e plink ring blooms around her center and
      // fades. The anchor opens chiefrubberduck.org in a new tab (target=_blank)
      // so this page keeps running and the ring animates to completion.
      anchor.addEventListener("click", () => {
        const cx = parseFloat(img.getAttribute("x")) + parseFloat(img.getAttribute("width")) / 2;
        const cy = parseFloat(img.getAttribute("y")) + parseFloat(img.getAttribute("height")) / 2;
        const ring = document.createElementNS(SVG_NS, "circle");
        ring.setAttribute("class", "walk-duck-plink");
        ring.setAttribute("aria-hidden", "true");
        ring.setAttribute("cx", String(cx));
        ring.setAttribute("cy", String(cy));
        ring.setAttribute("r", "4");
        svg.append(ring);
        setTimeout(() => ring.remove(), 700);
      });
    }

    return { svg, positions };
  }

  // ---- Ambient delights: seasonal drift, long-press ink ----
  // Theme + constellation handled by shared main.js + universe.js.

  // Seasonal drift — spawn one particle every 12s. Respects reduced-motion.
  const DRIFT_SYMBOLS = { spring: "🌸", autumn: "🍁", winter: "❄" };
  function currentSeason() {
    const m = new Date().getMonth() + 1;
    if (m >= 3 && m <= 5) return "spring";
    if (m >= 6 && m <= 8) return "summer";
    if (m >= 9 && m <= 11) return "autumn";
    return "winter";
  }
  function spawnDriftParticle() {
    const season = currentSeason();
    const el = document.createElement("div");
    el.className = "walk-drift";
    el.setAttribute("aria-hidden", "true");
    if (season === "summer") {
      el.classList.add("walk-drift--firefly");
      el.style.left = Math.random() * 100 + "vw";
      el.style.top = (55 + Math.random() * 25) + "vh";
      el.style.setProperty("--drift", (Math.random() * 80 - 40) + "px");
    } else {
      el.textContent = DRIFT_SYMBOLS[season];
      el.style.fontSize = (12 + Math.random() * 12) + "px";
      el.style.left = Math.random() * 100 + "vw";
      el.style.setProperty("--drift", (Math.random() * 200 - 100) + "px");
      el.style.setProperty("--rot", Math.random() * 360 + "deg");
      el.style.animationDuration = (18 + Math.random() * 8) + "s";
    }
    document.body.append(el);
    setTimeout(() => el.remove(), 30000);
  }
  function startSeasonalDrift() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Stagger the first particle past the draw-in animation, then keep a
    // steady 12s cadence. Recursive setTimeout instead of setInterval so the
    // first→second gap matches every subsequent gap.
    const step = () => {
      spawnDriftParticle();
      setTimeout(step, 12000);
    };
    setTimeout(step, 4000);
  }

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

  // Lets a local server preview fixture feeds; production always reads the CDN.
  function feedUrl() {
    const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    const override = new URLSearchParams(location.search).get("feed");
    return local && override ? override : FEED_URL;
  }

  async function renderJourney(container, items, opts) {
    const pathWidth = window.matchMedia("(max-width: 640px)").matches ? PATH_WIDTH_MOBILE : PATH_WIDTH;
    items = items.map((item, i) => Object.assign({}, item, { _index: i }));

    // Pre-compute day-gap between each item and its neighbor above. Feed is
    // newest-first, so items[i-1] is later in time than items[i]. A 0-day
    // gap means same-day entries (tight continuous walking); bigger gaps are
    // rest/silent days and will draw as wider arcs AND leave more vertical
    // space between cards, so the path geometry reads as walking cadence.
    for (let i = 1; i < items.length; i++) {
      items[i]._dayGap = daysBetween(items[i - 1].date, items[i].date);
    }

    // Render the cards in natural flex-column flow so each one is exactly as
    // tall as its content needs, regardless of how the body copy wraps at the
    // current viewport. The old approach placed cards at fixed
    // VERTICAL_SPACING intervals with position: absolute, which overlapped on
    // narrow screens where poems wrapped to 3-4 lines.
    const col = document.createElement("div");
    col.className = "walk-entries";
    const cards = items.map((item, i) => {
      const card = item.kind === "stillness"
        ? buildStillnessCard(item, opts.ongoingRest && i === 0)
        : buildEntryCard(item, opts);
      // Top margin scales with dayGap so rest days breathe visually. Caps at
      // 3 days; anything longer is still just a long sweeping arc.
      if (item._dayGap && item._dayGap > 0) {
        card.style.marginTop = Math.min(3, item._dayGap) * 0.7 + "rem";
      }
      col.append(card);
      return card;
    });

    // Origin note — rendered as the last flex item in the column so it sits
    // below the oldest entry. It has no dot (the SVG path ends at the last
    // dot), it's purely a small serif inscription marking where the duck
    // began. Vermilion 鴨 (the duck kanji) as a colored leading mark.
    const origin = buildOriginNote(items[items.length - 1], opts.origin);
    if (origin) col.append(origin);
    container.append(col);

    // Wait for fonts to load before measuring — text rendered in the fallback
    // font has different line-height and glyph widths than Cormorant Garamond,
    // so measuring pre-font-ready gives us card heights that become wrong the
    // moment the real font paints, and dots end up misaligned from entries.
    if (document.fonts && document.fonts.ready) {
      try { await document.fonts.ready; } catch { /* no-op */ }
    }

    // Measure each card's meta-row center. Anchoring to the meta
    // row (the date/stage line) reads better than the geometric center: the
    // dot sits at the entry's "header" line no matter how long the body is.
    const colRect = col.getBoundingClientRect();
    const centers = cards.map((card) => {
      const anchor = card.querySelector(".walk-entry-meta") || card;
      const r = anchor.getBoundingClientRect();
      return r.top - colRect.top + r.height / 2;
    });
    const totalHeight = col.offsetHeight + BOTTOM_INSET;

    const { svg } = buildPathSvg(items, totalHeight, pathWidth, opts.pulsing, centers, opts.withDuck);
    container.insertBefore(svg, col);
  }

  // Temporary until the stillness card and seal book land.
  const STILL_ADVANCE_MS = 9000;
  const STILL_FADE_MS = 420;

  function buildStillnessCard(item, ongoing) {
    const el = document.createElement("article");
    el.className = "walk-entry walk-entry--stillness";
    el.style.setProperty("--dot-i", String(item._index));

    const meta = document.createElement("div");
    meta.className = "walk-entry-meta";
    const span = document.createElement("span");
    span.className = "walk-entry-date walk-still-span";
    span.textContent = Core.stillnessSpan(item, ongoing);
    const stage = document.createElement("span");
    stage.className = "walk-entry-stage";
    stage.textContent = item.stageName;
    const kanji = Core.kanjiFor(item);
    if (kanji) {
      const ja = document.createElement("span");
      ja.className = "walk-entry-stage-ja";
      ja.textContent = kanji;
      stage.append(ja);
    }
    meta.append(span, stage);

    const glyph = document.createElement("div");
    glyph.className = "walk-entry-glyph walk-still-glyph";
    const line = document.createElement("p");
    line.className = "walk-entry-body walk-still-line";
    line.setAttribute("aria-live", "off");
    el.append(meta, glyph, line);

    let idx = 0;
    const paint = () => {
      glyph.textContent = item.lines[idx].glyph;
      line.textContent = item.lines[idx].text;
    };
    paint();

    if (item.lines.length < 2) return el;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Without auto-advance there is nothing to silence, and a region that
    // turns polite in the same task as the paint is not announced.
    if (reduced) line.setAttribute("aria-live", "polite");
    let turning;
    const show = (next) => {
      idx = (next + item.lines.length) % item.lines.length;
      if (reduced) { paint(); return; }
      el.classList.add("is-turning");
      clearTimeout(turning);
      turning = setTimeout(() => { paint(); el.classList.remove("is-turning"); }, STILL_FADE_MS);
    };

    const steps = document.createElement("div");
    steps.className = "walk-still-steps";
    const earlier = document.createElement("button");
    earlier.type = "button";
    earlier.className = "walk-still-step";
    earlier.setAttribute("aria-label", "an earlier line");
    earlier.textContent = "‹";
    const later = document.createElement("button");
    later.type = "button";
    later.className = "walk-still-step";
    later.setAttribute("aria-label", "a later line");
    later.textContent = "›";
    let restartAdvance = () => {};
    const step = (next) => {
      if (!reduced) line.setAttribute("aria-live", "polite");
      show(next);
      restartAdvance();
    };
    earlier.addEventListener("click", () => step(idx + 1));
    later.addEventListener("click", () => step(idx - 1));
    steps.append(earlier, later);
    el.append(steps);

    if (!reduced) {
      let visible = false;
      let held = false;
      el.addEventListener("pointerenter", () => { held = true; });
      el.addEventListener("pointerleave", () => { held = false; });
      el.addEventListener("focusin", () => { held = true; });
      el.addEventListener("focusout", () => { held = false; });
      new IntersectionObserver((records) => { visible = records[0].isIntersecting; }).observe(el);
      let timer;
      restartAdvance = () => {
        clearInterval(timer);
        timer = setInterval(() => {
          if (visible && !held && !document.hidden) {
            line.setAttribute("aria-live", "off");
            show(idx + 1);
          }
        }, STILL_ADVANCE_MS);
      };
      restartAdvance();
    }
    return el;
  }
  function buildSealSvg(seal) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 80 80");
    svg.setAttribute("class", "walk-goshuin");
    svg.setAttribute("aria-hidden", "true");
    for (const r of [36, 32]) {
      const c = document.createElementNS(SVG_NS, "circle");
      c.setAttribute("class", r === 36 ? "walk-stage-seal-frame" : "walk-stage-seal-frame-inner");
      c.setAttribute("cx", "40");
      c.setAttribute("cy", "40");
      c.setAttribute("r", String(r));
      svg.append(c);
    }
    const text = document.createElementNS(SVG_NS, "text");
    text.setAttribute("x", "40");
    text.setAttribute("y", seal.kind === "kanji" ? "47" : "44");
    if (seal.kind === "kanji") {
      const n = [...seal.text].length;
      text.setAttribute("class", "walk-stage-seal-kanji");
      text.setAttribute("font-size", String(n <= 2 ? 24 : n === 3 ? 19 : 15));
    } else {
      text.setAttribute("class", "walk-goshuin-name");
      text.setAttribute("font-size", "13");
      if ([...seal.text].length > 7) {
        text.setAttribute("textLength", "56");
        text.setAttribute("lengthAdjust", "spacingAndGlyphs");
      }
    }
    text.textContent = seal.text;
    svg.append(text);
    return svg;
  }

  const archiveCache = new Map();
  let unfoldToken = 0;

  async function unfoldPilgrimage(p, first, button, chapter) {
    const mine = ++unfoldToken;
    const open = button.getAttribute("aria-expanded") === "true";
    for (const b of document.querySelectorAll(".walk-goshuin-item[aria-expanded]")) {
      b.setAttribute("aria-expanded", "false");
    }
    chapter.replaceChildren();
    chapter.hidden = true;
    if (open) return;

    button.setAttribute("aria-expanded", "true");
    chapter.hidden = false;
    const note = document.createElement("p");
    note.className = "walk-chapter-note";
    note.setAttribute("role", "status");
    note.textContent = "unfolding…";
    chapter.append(note);

    try {
      if (!archiveCache.has(p.archive)) {
        const res = await fetch(p.archive);
        if (!res.ok) throw new Error(`archive ${res.status}`);
        archiveCache.set(p.archive, await res.json());
      }
    } catch (err) {
      if (mine !== unfoldToken) return;
      console.error(err);
      note.textContent = "the walk could not be unfolded just now";
      button.setAttribute("aria-expanded", "false");
      return;
    }

    if (mine !== unfoldToken) return;
    const archive = archiveCache.get(p.archive);
    note.remove();
    const title = document.createElement("h2");
    title.className = "walk-chapter-title";
    title.textContent = Core.sealCaption(p);
    const journey = document.createElement("div");
    journey.className = "walk-journey walk-journey--chapter";
    chapter.append(title, journey);
    await renderJourney(journey, Core.groupRest(archive.entries || []), {
      pulsing: false, withDuck: false, ageless: true, ongoingRest: false,
      origin: { first, routeName: p.name },
    });
    if (mine !== unfoldToken) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    title.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
  }

  function renderSealBook(feed) {
    const row = document.getElementById("walk-goshuin-row");
    const list = Array.isArray(feed.pilgrimages) ? feed.pilgrimages : [];
    if (!row || list.length === 0) return;

    const chapter = document.createElement("section");
    chapter.id = "walk-chapter";
    chapter.className = "walk-chapter";
    chapter.hidden = true;
    row.after(chapter);

    list.forEach((p, i) => {
      const resting = p.route === feed.duck.route;
      const item = document.createElement(resting ? "div" : "button");
      item.className = "walk-goshuin-item";
      const caption = document.createElement("span");
      caption.className = "walk-goshuin-caption";
      caption.textContent = Core.sealCaption(p);
      item.append(buildSealSvg(Core.sealFor(p)), caption);
      if (!resting) {
        item.type = "button";
        item.setAttribute("aria-expanded", "false");
        item.setAttribute("aria-controls", "walk-chapter");
        item.addEventListener("click", () => unfoldPilgrimage(p, i === 0, item, chapter));
      }
      row.append(item);
    });
  }

  // ---- Main ----

  async function main() {
    startSeasonalDrift();
    installLongPressBrush();

    const journey = document.querySelector(".walk-journey");
    const empty = document.getElementById("walk-empty");
    if (!journey) return;

    let feed;
    try {
      const res = await fetch(feedUrl(), { cache: "no-store" });
      if (!res.ok) throw new Error(`Feed fetch failed: ${res.status}`);
      feed = await res.json();
    } catch (err) {
      const stateEl = document.getElementById("walk-state-line");
      if (stateEl) stateEl.textContent = "the duck is somewhere";
      console.error(err);
      return;
    }

    renderStateLine(feed);
    renderStatsLine(feed);
    renderBgMap(feed);
    renderStageSeal(feed);
    try {
      renderSealBook(feed);
    } catch (err) {
      console.error(err);
    }

    const entries = (feed.entries ?? []).filter((e) => e.route === feed.duck.route);
    if (entries.length === 0) {
      if (empty) empty.hidden = false;
      return;
    }
    await renderJourney(journey, Core.groupRest(entries), {
      pulsing: feedAgeDays(feed) < STALE_FEED_DAYS,
      withDuck: true,
      ageless: false,
      ongoingRest: feed.duck.mode === "resting",
      origin: {
        first: !(feed.pilgrimages || []).some((p) => p.route !== feed.duck.route),
        routeName: feed.duck.routeName,
      },
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", main);
  } else {
    main();
  }
})();
