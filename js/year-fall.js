/* Falling through the year: twelve paintings, each inside the one before it, and January again inside December.
 * js/year.js loads this, with js/year-way.js (where everything is) and js/year-air.js (what moves by itself),
 * only once someone falls in. The paintings in assets/year-fall/ are made by scripts/year-fall/bake.sh.
 */
(function (root) {
  'use strict';
  const Way = root.YearWay, TAU = Math.PI * 2, DWELL = 0.86, WHITE = [1, 1, 1], NONE = [0, 0, 0, 0], PAPER = [0.945, 0.942, 0.92];
  const clamp = (v) => Math.min(1, Math.max(0, v)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
  // You arrive slowly, stand a moment, and go on.
  const paced = (u) => u - (Math.sin(u * TAU) / TAU) * DWELL;
  // Which months are written on in light ink, and which find their clear paper elsewhere. The rest are dark, at the top.
  const LIGHT = ['rosa', 'ben', 'priya', 'daniel'], PLACE = { sarah: 'is-low', amara: 'is-foot' };
  // The light a painting is first seen in, and how near you must be before it shows.
  const MEET = {
    lantern: { lit: [1, 0.885, 0.62], ink: [2.5, 13] }, mist: { show: [1.4, 7] }, water: { lit: [0.8, 0.9, 0.89], show: [1.5, 6], ink: [2, 9] },
    ripple: { lit: [0.86, 0.91, 0.88], show: [1.3, 3.5], ink: [2.2, 8] }, moon: { lit: [0.93, 0.83, 0.7], show: [1.15, 2.6], ink: [1.7, 5.5] }, paper: { blank: 1 },
  };
  // ---- one painting, from up to three of its plates ----
  const VERT = `#version 300 es
  in vec2 q; out vec2 at; uniform vec4 sight; void main() { at = sight.xy + (q * .5) * sight.zw; gl_Position = vec4(q.x, -q.y, 0., 1.); }`;
  const GRAIN = `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float grain(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`;
  const FRAG = `#version 300 es
  precision highp float; in vec2 at; out vec4 ink;
  uniform sampler2D p0, p1, p2; uniform vec4 b0, b1, b2, disc, clip, stir, calm; uniform vec3 on, lit, tint; uniform vec3 lamp; uniform float glow, show, reveal, dpr;
  // A plate's own edge is soft, so a finer one lies in a coarser one without a line.
  vec2 here;
  float soft(vec4 b, float e) { vec2 u = (here - b.xy) / b.zw, d = min(u, 1. - u); return smoothstep(0., e, d.x) * smoothstep(0., e, d.y); }
  vec4 see(sampler2D p, vec4 b) { return texture(p, (here - b.xy) / b.zw); }${GRAIN}
  // What the air and the water do. stir is what kind, how far, and the time; calm is a box that keeps still.
  vec2 moved(vec2 p) {
    float t = stir.z, a = 0.; vec2 d = vec2(0.);
    if (stir.x == 1.) { a = smoothstep(stir.w, stir.w + 60., p.y) * (1. - (stir.w < 800. ? smoothstep(1205., 1262., p.y) : smoothstep(1380., 1440., p.y))); float lake = step(stir.w, 800.); d.x = sin(p.y * .105 + t * 1.25) * mix(.14, .55, lake) + sin(p.y * mix(.016, .043, lake) - t * mix(1.15, .8, lake) + p.x * mix(.021, .004, lake)) * mix(1., .6, lake); }
    if (stir.x == 2.) { a = smoothstep(650., 960., p.y); d.x = sin(t * .95 - p.x * .0062 + p.y * .002) + .35 * sin(t * 2.3 - p.x * .021); d.y = .16 * sin(t * .95 - p.x * .0062 + 1.3); }
    if (stir.x == 4.) { a = smoothstep(120., 180., distance(p, vec2(300., 450.))) * (1. - smoothstep(780., 850., p.y)); d = vec2(grain(p * .0062 + vec2(t * .16, 0.)) - .5, grain(p * .0062 + vec2(9., t * .16)) - .5) * 2.; }
    if (stir.x == 5.) { a = smoothstep(1500., 760., p.y) * smoothstep(566., 660., p.y); d.x = sin(t * 1.05 - p.x * .0075) + .32 * sin(t * 2.6 - p.x * .026 + p.y * .006); d.y = -.12 * d.x; }
    vec2 c = smoothstep(calm.xy - 30., calm.xy, p) * (1. - smoothstep(calm.zw, calm.zw + 30., p));
    return p + d * a * stir.y * (1. - c.x * c.y);
  }
  void main() {
    here = stir.x > 0. ? moved(at) : at;
    vec4 c = see(p0, b0) * step(.001, soft(b0, .002));
    if (on.y > 0.) c = mix(c, see(p1, b1), soft(b1, .09) * on.y);
    if (on.z > 0.) c = mix(c, see(p2, b2), soft(b2, .09) * on.z);
    // Mist going by between the peaks.
    if (stir.x == 3.) { float m = smoothstep(.44, .8, grain(at * vec2(.0024, .0075) + vec2(-stir.z * .045, 0.)) * .65 + grain(at * vec2(.006, .017) + vec2(-stir.z * .08, 4.)) * .35); c.rgb = mix(c.rgb, c.a * vec3(.95, .945, .918), m * stir.y * smoothstep(330., 560., at.y) * (1. - smoothstep(1180., 1330., at.y))); }
    // Ink on lit paper, faint until you are near.
    c.rgb = mix(c.a * lit, c.rgb * tint, reveal);
    // The rib that holds a lantern's paper.
    if (glow > 0.) { vec2 d = abs(at - lamp.xy); float rib = 1. - smoothstep(lamp.z * .026, lamp.z * .03, abs(at.x - lamp.x - lamp.z * .005)); c += vec4(vec3(.6, .53, .36), 1.) * (1. - c.a) * step(d.y, lamp.z * .8) * rib * .8 * glow; }
    // Met in a moon, or in a moon on the water, which is never quite round.
    if (disc.z > 0.) { vec2 d = (at - disc.xy) / disc.z; d.x += disc.w * ((grain(vec2(d.x * 1.3 + 7. + stir.z * .3, d.y * 34.)) - .5) * .2 + (grain(vec2(d.x * 2.1 - stir.z * .22, d.y * 11.)) - .5) * .14); c *= 1. - smoothstep(.985 - disc.w * .05, 1. + disc.w * .02, length(d)); }
    // Seen between the posts of the last gate on an avenue.
    if (clip.z > 0.) { vec2 d = (at - clip.xy) / clip.z; c *= step(abs(d.x), mix(.345, .31, -d.y / .685)) * step(-.688, d.y) * (1. - smoothstep(-.1, -.015, d.y + (grain(vec2(d.x * 9., d.y * 14.)) * .6 + grain(vec2(d.x * 21., d.y * 33.)) * .4 - .5) * .09)); }
    // The paper it is all painted on lies still.
    vec2 s = gl_FragCoord.xy / dpr; float g = (grain(s * .9) - .5) * .03 + (grain(s * .013) * .6 + grain(s * .027) * .4 - .5) * .05 + (grain(vec2(s.x * .02, s.y * .55)) - .5) * .014;
    c.rgb += c.a * g * (.45 + .75 * c.rgb);
    ink = c * show;
  }`;
  // ---- the walker ----
  const WALK_VERT = `#version 300 es
  in vec2 q; out vec2 uv; uniform vec4 box; uniform vec2 frame; void main() { vec2 u = q * .5 + .5; uv = vec2((frame.x + (frame.y > 0. ? u.x : 1. - u.x)) / 9., u.y); gl_Position = vec4(box.xy + u * box.zw, 0., 1.); }`;
  const WALK_FRAG = `#version 300 es
  precision highp float; in vec2 uv; out vec4 ink; uniform sampler2D p0; uniform vec2 seen; void main() { ink = texture(p0, uv) * seen.x * (1. - smoothstep(.97 - seen.y, 1.001 - seen.y * .55, uv.y)); }`;

  function room(names) {
    const box = document.createElement('dialog');
    box.className = 'fall';
    box.setAttribute('aria-label', 'The year, each month painted inside the one before it');
    box.innerHTML = '<canvas class="fall-sheet"></canvas><canvas class="fall-air" aria-hidden="true"></canvas>' +
      '<a class="fall-words" data-umami-event="year-open" data-umami-event-placement="fall"><span class="when"></span><span class="who"></span></a>' +
      '<p class="fall-blank">Yours is still blank. <a href="/draw" data-umami-event="year-open-draw" data-umami-event-placement="fall">Draw a walk</a></p>' +
      '<p class="fall-note">Scroll, or drag up, to walk in.</p><button type="button" class="fall-stand">Stand still</button>' +
      '<button type="button" class="fall-close" aria-label="Back to the scroll"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M4 4 L16 16 M16 4 L4 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>';
    const sheet = box.querySelector('.fall-sheet');
    sheet.setAttribute('role', 'img');
    sheet.setAttribute('aria-label', names.map((w) => w.when + ', ' + w.who).join(' '));
    return box;
  }

  // names: each month's { when, who, href }. at: how many months in to begin. done: told the month you came out at.
  async function open(o) {
  const base = o.base || '/assets/year-fall/', still = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const months = await (await fetch(base + 'way.json')).json(), n = months.length, wrap = (k) => ((k % n) + n) % n, month = (k) => months[wrap(k)];
  const box = room(o.names), find = (c) => box.querySelector('.fall-' + c), sheet = find('sheet'), words = find('words'), blank = find('blank'), note = find('note'), stand = find('stand');
  const gl = sheet.getContext('webgl2', { alpha: false, antialias: false });
  if (!gl) throw new Error('no WebGL 2');
  const air = root.YearAir(find('air')), ears = new AbortController(), hear = (on, what, f, how) => on.addEventListener(what, f, Object.assign({ signal: ears.signal }, how));
  let W, H, dpr, aspect, p = o.at || 0, speed = 0, hand = -1e9, last = 0, sights = [], time = 0, standing = still || !!o.stopped, frame = 0, painted = false;
  const narrow = () => W / H < 0.8, holed = (m) => Way.HOLES.includes(m.door.kind);

  const make = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); return h; };
  function program(v, f, names) {
    const p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, v)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, 'q'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = { it: p }; names.forEach((n) => { u[n] = gl.getUniformLocation(p, n); }); return u;
  }
  const U = program(VERT, FRAG, ['sight', 'p0', 'p1', 'p2', 'b0', 'b1', 'b2', 'on', 'lamp', 'glow', 'show', 'dpr', 'lit', 'tint', 'reveal', 'disc', 'clip', 'stir', 'calm']), P = program(WALK_VERT, WALK_FRAG, ['box', 'frame', 'seen', 'p0']);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(U.it); gl.uniform1i(U.p0, 0); gl.uniform1i(U.p1, 1); gl.uniform1i(U.p2, 2);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  // ---- plates come when they are wanted, and leave when they are not ----
  const shelf = new Map(), WALKER = { file: 'walker', z: 0 }; let clock = 0;
  // A narrow screen never sees the sides of a close-up, so it keeps the middle 1400 of 2600.
  const slim = (p) => narrow() && p.w && p.z > 0.5, MIDDLE = 1400 / 2600;
  function want(p) {
    const cutIt = slim(p), key = p.file + (cutIt ? '~' : '');
    let e = shelf.get(key);
    if (!e) {
      e = { tex: null, since: 0 }; shelf.set(key, e);
      fetch(base + p.file + '.webp').then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then((b) => createImageBitmap(b, { premultiplyAlpha: 'premultiply' })).then((im) => {
        const all = im.width, keep = cutIt ? Math.round(all * MIDDLE) : all, cut = Math.floor((all - keep) / 2);
        return keep === all ? [im, 0, 1] : createImageBitmap(im, cut, 0, keep, im.height).then((c) => { im.close(); return [c, cut / all, keep / all]; });
      }).then(([im, from, part]) => {
        e.tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, e.tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        e.box = p.w ? [p.x0 + p.w * from, p.y0, p.w * part, p.h] : null; e.since = performance.now(); im.close();
      }).catch(() => { setTimeout(() => shelf.delete(key), 2500); });
    }
    e.used = clock;
    // When a phone is turned, what it had will do until the other cut comes.
    const other = e.tex ? null : shelf.get(p.file + (cutIt ? '' : '~'));
    if (other && other.tex) { other.used = clock; return other; }
    return e;
  }
  function tidy() { if (shelf.size > 16) for (const [k, e] of shelf) if (e.tex && clock - e.used > 200) { gl.deleteTexture(e.tex); shelf.delete(k); } }

  function size() {
    dpr = Math.min(root.devicePixelRatio || 1, 2); W = root.innerWidth; H = root.innerHeight; aspect = W / H;
    sheet.width = Math.round(W * dpr); sheet.height = Math.round(H * dpr); air.size(W, H, dpr);
    gl.viewport(0, 0, sheet.width, sheet.height); gl.useProgram(U.it); gl.uniform1f(U.dpr, dpr);
  }

  const inside = (e, v, side = slim(e) ? (e.w * (1 - MIDDLE)) / 2 : 0) => v.cx - v.w / 2 >= e.x0 + side && v.cx + v.w / 2 <= e.x0 + e.w - side && v.cy - v.h / 2 >= e.y0 && v.cy + v.h / 2 <= e.y0 + e.h;
  // The finest plate that covers the whole view, and the finer ones that lie in the middle of it.
  function plates(ps, v, s, o) {
    let i = 0; for (let j = 1; j < ps.length; j++) if (s >= ps[j].z && inside(ps[j], v)) i = j;
    const pick = [ps[i], ps[i + 1], o.few ? null : ps[i + 2]].map((e) => e && want(e));
    while (i > 0 && !pick[0].tex) { i--; pick.splice(0, 3, want(ps[i]), pick[0], pick[1]); }
    if (!pick[0] || !pick[0].tex || o.show <= 0.002) return;
    gl.useProgram(U.it);
    gl.uniform4f(U.sight, v.cx, v.cy, v.w, v.h);
    pick.forEach((e, j) => { gl.activeTexture(gl.TEXTURE0 + j); gl.bindTexture(gl.TEXTURE_2D, e && e.tex ? e.tex : pick[0].tex); gl.uniform4fv(U['b' + j], (e && e.tex ? e : pick[0]).box); });
    const come = (e) => (e && e.tex ? clamp((performance.now() - e.since) / 500) : 0);
    gl.uniform3f(U.on, 1, come(pick[1]), come(pick[2]));
    gl.uniform3fv(U.lamp, o.lamp || [0, 0, 1]); gl.uniform1f(U.glow, o.glow || 0);
    gl.uniform3fv(U.lit, o.lit || WHITE); gl.uniform3fv(U.tint, o.tint || WHITE); gl.uniform1f(U.reveal, o.reveal === undefined ? 1 : o.reveal); gl.uniform1f(U.show, o.show);
    gl.uniform4fv(U.disc, o.disc || NONE); gl.uniform4fv(U.clip, o.clip || NONE);
    const w = STIR[o.who]; gl.uniform4f(U.stir, w ? w[0] : 0, w ? w[1] / Math.pow(Math.max(1, s), 0.85) : 0, time, w ? w[2] || 0 : 0); gl.uniform4fv(U.calm, (w && w[3]) || AWAY);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); painted = true;
  }
  // What stirs in each painting: kind, how far on its page, where the water starts, and what keeps still.
  const STIR = { ben: [1, 3.2, 912, [20, 1270, 345, 1500]], john: [2, 9], tomas: [3, 1], daniel: [1, 3, 764, [90, 1195, 300, 1280]], grace: [4, 17], elijah: [5, 13] }, AWAY = [1e6, 1e6, 1e6 + 1, 1e6 + 1];

  // How a painting is met in the one around it.
  function meeting(q, from) {
    const m = q.m, door = from && from.m.door, meet = (door && MEET[door.kind]) || {}, o = { who: m.slug, show: 1, reveal: 1, lit: meet.lit || WHITE };
    if (meet.show) o.show = ss(meet.show[0], meet.show[1], from.s);
    if (meet.ink) o.reveal = ss(meet.ink[0], meet.ink[1], from.s);
    if (meet.blank) { o.show = ss(0.05, 0.2, q.s); o.reveal = ss(0.3, 0.9, q.s); o.lit = PAPER; o.tint = WHITE; }
    else { const cool = meet.lit ? ss(0.22, 0.92, q.s) : 1; o.tint = o.lit.map((c) => mix(c, 1, cool)); }
    if (door) {
      const r = Way.inner(from.m, aspect), full = Way.view(m, aspect), e = full.h / r.h, x = full.cx + (door.x - r.cx) * e, y = full.cy + (door.y - r.cy) * e;
      if (door.kind === 'moon' || door.kind === 'ripple') o.disc = [x, y, door.h * e, door.kind === 'ripple' ? 1 : 0];
      if (from.m.avenue && from.s > 1) o.clip = [x, y, door.h * e, 1];
    }
    if (m.door.kind === 'lantern') { o.lamp = [m.door.x, m.door.y, m.door.h]; o.glow = 1 - ss(6, 26, q.s); }
    return o;
  }

  // A painting and all that is in it. What stands behind an opening goes first; what comes out over a painting goes after it.
  function render(j, much) {
    const q = sights[j]; if (!q) return;
    const m = q.m, o = meeting(q, sights[j - 1]), next = much * o.show * o.reveal;
    o.show *= much;
    if (m.avenue && q.s > 1) { avenue(j, q, o, next); return; }
    if (holed(m) && !m.avenue) render(j + 1, next);
    plates(m.plates, q.v, q.s, o); person(q, sights[j - 1], next);
    if (!holed(m)) render(j + 1, next);
  }
  // Six gates, and between them the walker.
  function avenue(j, q, o, next) {
    const m = q.m, a = m.avenue, t = Way.deep(m, aspect, q.s), w = Way.climb(m, t), v = Way.along(m, aspect, q.s, w.d);
    let there = !v;
    const walker = () => { there = true; figure(w, v, next * w.seen, 0); };
    plates(m.sky, Way.view(m, aspect), 1, Object.assign({}, o, { few: 1 }));
    render(j + 1, next * ss(1, 1.35, q.s));
    for (let i = a.gates - 1; i >= 0; i--) {
      if (!there && w.z > i + 0.02) walker();
      const e = Way.along(m, aspect, q.s, m.gates[i].d); if (!e) continue;
      plates(m.gates[i].plates, e, e.s, { show: o.show * ss(0.08, 0.15, e.d), few: 1 });
    }
    // The first step away from the painting is not a sudden one.
    if (q.s < 1.06) { plates(m.plates, q.v, q.s, Object.assign({}, o, { show: o.show * (1 - ss(1, 1.06, q.s)) })); there = !v; }
    if (!there) walker();
  }
  // ---- the walker goes ahead of you through the gates, and is there when you come out ----
  function person(q, from, much) {
    if (!q.m.stand) return;
    const w = Way.stride(q.m, Way.deep(q.m, aspect, q.s)), out = from ? Way.leaves(from.m) : 0;
    figure(w, q.v, much * w.seen * (out ? ss(out + 0.04, out + 0.18, Way.deep(from.m, aspect, from.s)) : 1), q.m.deep || 0);
  }
  function figure(w, v, seen, sunk) {
    const e = want(WALKER), px = (w.h / v.h) * H; if (!e.tex || seen <= 0.002 || px < 1.2 || px > H * 3) return;
    // The walker's sheet is 400 by 560 a step, 498 high in it, feet at 540, middle at 186.
    const u = w.h / 498, left = w.x - (w.dir > 0 ? 186 : 214) * u, top = w.y - (540 + (w.hop || 0) * 498) * u, X = (x) => ((x - v.cx) / v.w) * 2, Y = (y) => -((y - v.cy) / v.h) * 2;
    gl.useProgram(P.it); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, e.tex); gl.uniform1i(P.p0, 0);
    gl.uniform4f(P.box, X(left), Y(top), X(left + 400 * u) - X(left), Y(top + 560 * u) - Y(top)); gl.uniform2f(P.frame, w.f, w.dir); gl.uniform2f(P.seen, seen, sunk);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }


  // The painting, and in its way in the next one, and in that the next.
  function look() {
    const k = Math.floor(p), t = paced(p - k), m = month(k), s0 = Way.near(m, aspect, t);
    sights = [{ k, m, v: Way.sight(m, aspect, s0), s: s0 }];
    for (let j = 1; j < 3; j++) {
      const up = sights[j - 1], r = Way.inner(up.m, aspect), next = month(k + j), full = Way.view(next, aspect), e = full.h / r.h, s = up.s / e;
      if (s < 0.004) break;
      sights.push({ k: k + j, m: next, s, v: { cx: full.cx + (up.v.cx - r.cx) * e, cy: full.cy + (up.v.cy - r.cy) * e, w: up.v.w * e, h: up.v.h * e } });
    }
    return t;
  }
  function draw() {
    time = still ? 40 : performance.now() / 1000;
    const t = look(), here = sights[0].m, next = month(sights[0].k + 1);
    // Behind an opening there is paper: a lantern's is lit.
    const lamp = sights.findIndex((q, i) => sights[i + 1] && q.m.door.kind === 'lantern'), warm = lamp < 0 ? 0 : 1 - ss(0.22, 0.92, sights[lamp + 1].s);
    gl.clearColor(mix(PAPER[0], 1, warm), mix(PAPER[1], 0.885, warm), mix(PAPER[2], 0.62, warm), 1); gl.clear(gl.COLOR_BUFFER_BIT);
    render(0, 1);
    // Have the next ones at hand before they are needed.
    if (!here.avenue) here.plates.filter((q) => q.z > sights[0].s).slice(0, 4).forEach(want);
    if (t > 0.2) next.plates.slice(0, 3).forEach(want);
    if (t > 0.45 && next.avenue) { next.sky.forEach(want); next.gates.forEach((e) => e.plates.slice(0, 2).forEach(want)); }
    air.draw(sights, time); say();
  }

  let said = -1;
  const appear = (el, a) => { el.style.opacity = a; el.style.visibility = a > 0.08 ? '' : 'hidden'; };
  function say() {
    const u = p - Math.floor(p), at = Math.round(p), m = month(at);
    if (said !== at) {
      said = at; const w = o.names[wrap(at)];
      words.href = w.href; words.dataset.umamiEventWalker = m.slug; words.children[0].textContent = w.when; words.children[1].textContent = w.who;
      words.className = ['fall-words', LIGHT.includes(m.slug) ? 'is-light' : '', PLACE[m.slug] || ''].join(' ').trim();
    }
    appear(words, 1 - ss(0.13, 0.24, Math.abs(p - at)));
    appear(blank, month(Math.floor(p)).door.kind === 'paper' ? ss(0.42, 0.52, u) * (1 - ss(0.64, 0.72, u)) : 0);
  }

  // ---- your hand ----
  const push = (d) => { speed += d; hand = performance.now(); note.style.opacity = 0; };
  function rest(on) { standing = on; stand.textContent = on ? 'Walk on' : 'Stand still'; hand = -1e9; }
  let held = null;
  hear(box, 'wheel', (e) => { if (e.ctrlKey) return; e.preventDefault(); push(e.deltaY * (e.deltaMode ? 16 : 1) * 0.0011); }, { passive: false });
  // One finger, or the left button, and only the one that began it.
  hear(sheet, 'pointerdown', (e) => { if (held || e.button) return; held = { id: e.pointerId, y: e.clientY }; sheet.setPointerCapture(e.pointerId); });
  hear(sheet, 'pointermove', (e) => { if (!held || e.pointerId !== held.id) return; if (!e.buttons) { held = null; return; } push((held.y - e.clientY) * 0.0042); held.y = e.clientY; });
  ['pointerup', 'pointercancel'].forEach((name) => hear(sheet, name, (e) => { if (held && e.pointerId === held.id) held = null; }));
  // On the window, since the focus falls to the page when the words it was on fade.
  hear(root, 'keydown', (e) => {
    const d = { ArrowDown: 0.35, ArrowRight: 0.35, PageDown: 0.8, ArrowUp: -0.35, ArrowLeft: -0.35, PageUp: -0.8 }[e.key];
    if (d) { e.preventDefault(); push(d); }
  });
  hear(stand, 'click', () => rest(!standing));
  hear(find('close'), 'click', () => o.leave());
  hear(box, 'cancel', (e) => { e.preventDefault(); o.leave(); });
  hear(sheet, 'webglcontextlost', () => o.leave());
  hear(root, 'resize', size);

  // A deeper way in takes longer to walk.
  const seconds = (m) => (m.avenue ? 24 : 5 + 4 * Math.log(Way.sight(m, aspect, 1).S));
  function step(now) {
    const by = Math.min(0.05, (now - last) / 1000 || 0); last = now; clock++;
    p += speed * by; speed *= Math.pow(0.03, by);
    if (!standing && held === null) p += (by / seconds(month(Math.floor(p)))) * (o.pace || 1) * ss(700, 2400, now - hand);
    if (p < 0) p += n; if (p >= n * 1e3) p -= n * 1e3;
    draw(); tidy(); frame = root.requestAnimationFrame(step);
    if (painted) box.classList.add('is-in');
  }

  stand.hidden = still; if (o.stopped) note.hidden = stand.hidden = true;
  box.tabIndex = -1; document.body.append(box); box.showModal(); box.focus(); size();
  setTimeout(() => { note.style.opacity = 0; }, 7000);
  frame = root.requestAnimationFrame(step);
  return {
    month: () => Way.landing(p, n), where: () => p, ready: () => [...shelf.values()].every((e) => e.tex),
    at: (v) => { p = v; speed = 0; draw(); },
    close: () => { ears.abort(); root.cancelAnimationFrame(frame); box.close(); box.remove(); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
  };
  }

  root.YearFall = { open };
})(window);
