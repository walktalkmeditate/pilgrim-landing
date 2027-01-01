/* Labyrinth: the sand on the graphics card. LabyrinthSand(canvas) is null without WebGL 2, and otherwise
 * { lay(garden, sand), drum(garden, now), draw(garden, now) }.
 */
(function () {
  'use strict';
  const C = window.LabyrinthCore, N = 4096;
  const HEAD = '#version 300 es\nprecision highp float; precision highp sampler2D;\n';
  const HASH = 'float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\n';
  const DAY = { hi: [1, 0.985, 0.94], lo: [0.36, 0.25, 0.13], wall: [0.19, 0.14, 0.1] }, NIGHT = { hi: [0.78, 0.84, 0.95], lo: [0.02, 0.02, 0.03], wall: [0.93, 0.9, 0.84] };

  const FLOOR = ['in vec2 a; out vec2 v; void main() { v = a * .5 + .5; gl_Position = vec4(a, 0, 1); }', HASH + `
    in vec2 v; out vec4 o; uniform sampler2D lab, bare; uniform float rake, dim, time, night, moon, edges, gap, hush; uniform vec2 light; uniform vec3 hi, lo, wall; uniform vec4 view, wave, ring, lamp;
    void main() {
      vec2 uv = vec2(v.x, 1. - v.y), P = vec2(view.x + uv.x * view.z, view.y - uv.y * view.w), sway = vec2(0, .0026 * sin(uv.x * 8. + time * .55) + .0015 * sin(uv.x * 21. - time * .8 + uv.y * 5.));
      vec4 L = texture(lab, uv), B = texture(bare, uv); vec2 still = texture(bare, uv + sway).rg;
      float s = (L.b * 255. * 256. + L.a * 255.) / 65535., on = B.a * step(s, rake) * dim;
      vec2 n = mix(still, L.rg, on) * 2. - 1.; n *= 1. - hush * smoothstep(wave.z, wave.z - 1.2, length(P));
      vec2 a = P - wave.xy; float d = length(a); n += a / max(d, .001) * sin(6.2832 * d / gap - time * 2.4) * wave.w * smoothstep(wave.z, wave.z - gap * .8, d) * smoothstep(0., gap, d);
      a = P - ring.xy; d = length(a); float e = (d - ring.z) / .55; n += a / max(d, .001) * ring.w * exp(-e * e) * sin((d - ring.z) * 5.);
      float lit = dot(n, light) * 1.5 + (h(gl_FragCoord.xy) - .5) * .16, edge = mix(1., smoothstep(0., .1, v.x) * smoothstep(0., .1, 1. - v.x) * smoothstep(0., .09, v.y) * smoothstep(0., .07, 1. - v.y), edges);
      vec3 c = lit > 0. ? hi : lo; float k = clamp(abs(lit) * (lit > 0. ? mix(.85, .36 * moon, night) : mix(.62, .8, night)), 0., .8);
      float w = B.b * on * mix(.8, .6, night); c = mix(c * k, wall, w); k = k + w - k * w; o = vec4(c, k) * edge; o.rgb = mix(o.rgb, c * edge, w);
      // The lantern: the near side of every ridge is lit, and the far side falls away from it.
      a = lamp.xy - P; d = length(a); float glow = lamp.w * exp(-d * d / (lamp.z * lamp.z)), side = dot(n, a / max(d, .4));
      o.rgb *= 1. - .5 * glow * max(-side, 0.); k = clamp(glow * (max(side, 0.) * .95 + .07 + .25 * w) * edge, 0., 1.); o = vec4(o.rgb + vec3(1., .7, .38) * k, min(1., o.a + k));
    }`];

  // Every grain of color runs along the path like water, so each ring flows the other way from its neighbor.
  const GRAIN = [`
    in vec4 misc; in vec2 at; out vec4 c; uniform sampler2D way; uniform vec3 pal[7]; uniform vec4 view, lamp;
    uniform float head, span, drift, form, back, leaving, rake, time, size, night, radius;
    vec2 dir(float r) { return vec2(cos(r * 6.2832), sin(r * 6.2832)); }
    float late(float f, float r) { float t = clamp((f - r * .5) / .5, 0., 1.); return t * t * (3. - 2. * t); }
    vec3 hue(float x) { x = clamp(x, 0., .9999) * 6.; int i = int(x); return mix(pal[i], pal[i + 1], fract(x)); }
    void main() {
      float u = misc.y, r = misc.z, q = misc.w, f = fract(misc.x + drift * (.55 + .5 * r) * (1.15 - 2.6 * u * u)), s = f * span, gone = s - head;
      float x = f * ${N - 1}.; int i = int(x); vec4 w = mix(texelFetch(way, ivec2(i, 0), 0), texelFetch(way, ivec2(min(i + 1, ${N - 1}), 0), 0), fract(x));
      vec2 p = w.xy + w.zw * (u + .05 * sin(time * (.6 + r) + q * 40.));
      float pulse = pow(.5 + .5 * sin(s * .85 - time * 1.9), 3.), here = 1., glow = .9 + .26 * pulse;
      if (gone < 0.) p += dir(r + time * .1) * exp(gone * 1.5) * .34;
      else if (leaving > .5) { float a = gone / 7.; here = a < 1. ? (1. - a) * (1. - a) : 0.; p += (dir(q + .15 * sin(time + r * 9.)) * .5 + vec2(.25 * sin(p.y * .8 + time), .55)) * gone * (.25 + .4 * r); }
      else here = f < rake && r < .3 ? .2 + .6 * pulse : 0.;
      float m = form > 0. && back < 1. ? late(form, r) * (1. - late(back, q)) : 0.; vec2 y = at * radius;
      p = mix(p, y, m) + dir(q + m * .6) * m * (1. - m) * 1.6; float far = length(at), nest = abs(floor(r * 7.) - 3.);
      vec3 t = mix(hue(f), hue(abs(fract(far * .55 + nest * .1 - time * .035 + .5) * 2. - 1.)), m);
      glow = mix(glow, (1.08 - .1 * nest) * (.84 + .36 * pow(.5 + .5 * sin(far * 13. - time * 1.7), 2.)), m);
      here = mix(here, 1., m); vec2 away = p - lamp.xy; float lit = lamp.w * exp(-dot(away, away) / (lamp.z * lamp.z)); t = mix(t * (1. - .3 * lamp.w), t * vec3(1.25, 1.08, .9) + .06, lit);
      c = vec4(min(t * glow * (.9 + .2 * q), 1.), 1.) * here;
      gl_Position = here > .01 ? vec4((p.x - view.x) / view.z * 2. - 1., (p.y - view.y) / view.w * 2. + 1., 0, 1) : vec4(2, 2, 2, 1); gl_PointSize = size * (.7 + .65 * fract(r * 5. + q));
    }`, 'in vec4 c; out vec4 o; void main() { vec2 q = gl_PointCoord - .5; if (dot(q, q) > .25) discard; o = c; }'];

  // On the drum, grains gather where the skin is still, and in six more lines nested around those, and then creep along them.
  const DRUM = [HASH + `
    in vec2 at; in vec4 misc; out vec2 next; uniform sampler2D bess; uniform vec4 was[3], now[3]; uniform float turn, time, grit, dt, shake, swell;
    float J(float n, float x) { float q = min(x / ${C.REACH}. * ${C.FINE - 1}., ${C.FINE - 2}.); int i = int(q), k = int(n); return mix(texelFetch(bess, ivec2(i, k), 0).r, texelFetch(bess, ivec2(i + 1, k), 0).r, fract(q)); }
    float f(vec2 p) { float r = length(p), a = atan(p.x, p.y), s = 0.; for (int i = 0; i < 3; i++) { float way = i == 2 ? -1. : 1.; vec4 m = was[i], n = now[i]; s += (1. - turn) * m.z * J(m.x, m.y * swell * r) * cos(m.x * (a + way * time * .035) + m.w) + turn * n.z * J(n.x, n.y * swell * r) * cos(n.x * (a + way * time * .035) + n.w); } return s; }
    void main() {
      vec2 p = at; float e = .003, v0 = f(p), v = v0 - (floor(misc.z * 7.) - 3.) * .085, a = h(vec2(misc.z * 917., grit)) * 6.2832, b = h(vec2(misc.w * 613., grit + 17.));
      vec2 g = vec2(f(p + vec2(e, 0)) - v0, f(p + vec2(0, e)) - v0) / e; float l = length(g) + .25; g /= l;
      p -= g * clamp(v / l, -.06, .06) * (1. - exp(-dt * 6.)); p += vec2(-g.y, g.x) * dt * .05 * (.5 + misc.z) + vec2(cos(a), sin(a)) * sqrt(dt) * b * (.011 + .04 * min(abs(v), .3) + shake * .05);
      if (b > 1. - dt * .12) p = vec2(cos(a), sin(a)) * sqrt(h(vec2(misc.w * 311., grit + 5.)));
      float r = length(p); if (r > 1.) p *= (1. - .04 * b) / r; next = p;
    }`, 'void main() {}', ['next']];

  window.LabyrinthSand = function (canvas) {
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false }); if (!gl) return null;
    function program(v, f, keep) {
      const p = gl.createProgram(), u = {};
      [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([type, text]) => { const s = gl.createShader(type); gl.shaderSource(s, HEAD + text); gl.compileShader(s); gl.attachShader(p, s); });
      if (keep) gl.transformFeedbackVaryings(p, keep, gl.SEPARATE_ATTRIBS);
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('\n'));
      for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
      return { p, u };
    }
    let floor, grain, drum; try { floor = program(...FLOOR); grain = program(...GRAIN); drum = program(...DRUM); } catch (e) { if (!gl.isContextLost()) console.warn('The sand could not be drawn.', e); return null; }
    const tex = { lab: gl.createTexture(), bare: gl.createTexture(), way: gl.createTexture(), bess: gl.createTexture() }, misc = gl.createBuffer(), rest = [gl.createBuffer(), gl.createBuffer()], looks = [gl.createVertexArray(), gl.createVertexArray()], moves = [gl.createVertexArray(), gl.createVertexArray()], quad = gl.createVertexArray(), hold = gl.createTransformFeedback();
    let count = 0, turn = 0;
    function attribute(p, name, buffer, size) { const l = gl.getAttribLocation(p, name); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); }
    function picture(t, w, h, data, inside, format, type, filter) {
      gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, inside, w, h, 0, format, type, data);
      [[gl.TEXTURE_MIN_FILTER, filter || gl.NEAREST], [gl.TEXTURE_MAG_FILTER, filter || gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    }
    function use(unit, t, where) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(where, unit); }
    gl.bindVertexArray(quad); { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); attribute(floor.p, 'a', b, 2); } gl.bindVertexArray(null);
    picture(tex.bess, C.FINE, C.ORDERS, C.bessel(), gl.R32F, gl.RED, gl.FLOAT);

    function lay(g, sand) {
      const roll = C.dice(g.seed ^ 77), last = g.path.length - 1, way = new Float32Array(N * 4);
      count = Math.min(120000, Math.round(canvas.clientWidth * g.base / g.W * 150)); turn = 0;
      picture(tex.lab, sand.w, sand.h, sand.lab, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE); picture(tex.bare, sand.w, sand.h, sand.bare, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
      for (let i = 0; i < N; i++) {
        const x = i / (N - 1) * last, j = Math.min(last - 1, Math.floor(x)), f = x - j, p = g.path[j], q = g.path[j + 1], a = g.path[Math.max(0, j - 2)], b = g.path[Math.min(last, j + 3)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        way.set([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, -(b[1] - a[1]) / d, (b[0] - a[0]) / d], i * 4);
      }
      picture(tex.way, N, 1, way, gl.RGBA32F, gl.RGBA, gl.FLOAT);
      const own = new Float32Array(count * 4), at = new Float32Array(count * 2);
      for (let i = 0; i < count; i++) { const a = roll() * 2 * Math.PI, r = Math.sqrt(roll()); own.set([roll(), (roll() + roll() - 1) * 0.42, roll(), roll()], i * 4); at[i * 2] = r * Math.cos(a); at[i * 2 + 1] = r * Math.sin(a); }
      gl.bindBuffer(gl.ARRAY_BUFFER, misc); gl.bufferData(gl.ARRAY_BUFFER, own, gl.STATIC_DRAW);
      rest.forEach((b) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, at, gl.DYNAMIC_COPY); });
      [[looks, grain], [moves, drum]].forEach(([set, by]) => set.forEach((v, i) => { gl.bindVertexArray(v); attribute(by.p, 'misc', misc, 4); attribute(by.p, 'at', rest[i], 2); }));
      gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
    }

    // now: { figure, turn, time, dt, shake, swell }
    function beat(g, now) {
      const u = drum.u; gl.useProgram(drum.p); use(0, tex.bess, u.bess);
      gl.uniform4fv(u['was[0]'], C.chord(g, now.figure)); gl.uniform4fv(u['now[0]'], C.chord(g, now.figure + 1));
      ['turn', 'time', 'dt', 'shake', 'swell'].forEach((k) => gl.uniform1f(u[k], now[k])); gl.uniform1f(u.grit, Math.random() * 100);
      gl.bindVertexArray(moves[turn]); gl.enable(gl.RASTERIZER_DISCARD); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, hold); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, rest[1 - turn]);
      gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, count); gl.endTransformFeedback();
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.disable(gl.RASTERIZER_DISCARD); gl.bindVertexArray(null); turn = 1 - turn;
    }

    // now: { night, moon, edges, lamp, time, light, head, rake, floorRake, dim, hush, wave, gap, ring, form, back, leaving, drift, swell, grains }
    function draw(g, now) {
      const w = canvas.width, h = canvas.height, ink = now.night ? NIGHT : DAY, night = now.night ? 1 : 0; let u = floor.u;
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(floor.p); use(0, tex.lab, u.lab); use(1, tex.bare, u.bare); gl.bindVertexArray(quad);
      Object.entries({ rake: now.floorRake, dim: now.dim, time: now.time, night, moon: now.moon, edges: now.edges, gap: now.gap, hush: now.hush }).forEach(([k, v]) => gl.uniform1f(u[k], v));
      gl.uniform2fv(u.light, now.light); gl.uniform3fv(u.hi, ink.hi); gl.uniform3fv(u.lo, ink.lo); gl.uniform3fv(u.wall, ink.wall); gl.uniform4f(u.view, g.left, g.top, g.W, g.H); gl.uniform4fv(u.wave, now.wave); gl.uniform4fv(u.ring, now.ring); gl.uniform4fv(u.lamp, now.lamp);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (now.grains) {
        u = grain.u; gl.useProgram(grain.p); use(0, tex.way, u.way); gl.bindVertexArray(looks[turn]); gl.uniform3fv(u['pal[0]'], g.colors.flat().map((v) => v / 255)); gl.uniform4f(u.view, g.left, g.top, g.W, g.H); gl.uniform4fv(u.lamp, now.lamp);
        Object.entries({ head: now.head, span: g.L, drift: now.drift, form: now.form, back: now.back, leaving: now.leaving ? 1 : 0, rake: now.rake, time: now.time, size: Math.max(1.5, w * g.base / g.W * 0.00255), night, radius: g.R * 0.97 * (2 - now.swell) }).forEach(([k, v]) => gl.uniform1f(u[k], v));
        gl.drawArrays(gl.POINTS, 0, count);
      }
      gl.bindVertexArray(null);
    }
    return { lay, drum: beat, draw };
  };
})();
