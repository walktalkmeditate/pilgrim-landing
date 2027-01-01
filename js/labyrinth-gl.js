/* Labyrinth: the sand on the graphics card. LabyrinthSand(canvas) is null without WebGL 2, and otherwise
 * { lay(garden, sand), drum(now), draw(garden, now) }.
 */
(function () {
  'use strict';
  const C = window.LabyrinthCore, N = 4096;
  const HEAD = '#version 300 es\nprecision highp float; precision highp sampler2D;\n';
  const HASH = 'float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\n';
  const DAY = { hi: [1, 0.985, 0.94], lo: [0.36, 0.25, 0.13], wall: [0.19, 0.14, 0.1] }, NIGHT = { hi: [0.78, 0.84, 0.95], lo: [0.02, 0.02, 0.03], wall: [0.93, 0.9, 0.84] };

  // The colors of sand, by day and by night, each with how much of it is laid over the page.
  const SAND = [[[0.96, 0.94, 0.9, 0.75], [0.1, 0.09, 0.08, 0.5]], [[0.9, 0.8, 0.6, 0.72], [0.15, 0.11, 0.05, 0.75]], [[0.82, 0.81, 0.79, 0.75], [0.1, 0.11, 0.13, 0.75]], [[0.91, 0.79, 0.72, 0.7], [0.15, 0.09, 0.08, 0.75]], [[0.83, 0.84, 0.74, 0.7], [0.08, 0.11, 0.08, 0.75]]];
  const MOSS = { winter: [0.25, 0.28, 0.19], spring: [0.3, 0.4, 0.19], summer: [0.2, 0.33, 0.16], autumn: [0.33, 0.31, 0.17] };

  const FLOOR = ['in vec2 a; out vec2 v; void main() { v = a * .5 + .5; gl_Position = vec4(a, 0, 1); }', HASH + `
    in vec2 v; out vec4 o; uniform sampler2D slopes, facts, rocks; uniform float rake, dim, time, night, moon, edges, gap, hush, peak, rise, snow; uniform int islands; uniform vec4 isle[8];
    uniform vec2 light, along; uniform vec4 ground; uniform vec3 hi, lo, wall, green; uniform vec4 view, wave, ring, lamp;
    float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    float fb(vec2 p) { return vn(p) * .55 + vn(p * 2.1 + 3.7) * .28 + vn(p * 4.3 + 9.1) * .17; }
    vec2 place(vec2 P) { return vec2((P.x - view.x) / view.z, (view.y - P.y) / view.w); }
    // How much of a light is kept from P by the stones between them: the light lies that way, and its rays climb this fast.
    float shadow(vec2 P, vec2 way, float climb, float from, float far) {
      float dark = 0.; for (int i = 1; i <= 16; i++) { float t = far * float(i * i) / 256.; dark = max(dark, smoothstep(0., .03 * peak + .22 * t, texture(rocks, place(P + way * t)).b * peak - from - t * climb)); } return dark;
    }
    void over(vec3 c, float a) { o = vec4(c * a, a) + o * (1. - a); }
    void main() {
      vec2 uv = vec2(v.x, 1. - v.y), P = vec2(view.x + uv.x * view.z, view.y - uv.y * view.w), sway = vec2(-along.y, -along.x * view.z / view.w) * (.0026 * sin(dot(P, along) / view.z * 8. + time * .55) + .0015 * sin(dot(P, along) / view.z * 21. - time * .8 + uv.y * 5.));
      vec4 F = texture(facts, uv), K = texture(rocks, uv); float high = K.b * peak, stone = smoothstep(.01, .05, K.b), moss = smoothstep(.25, .6, K.a) * (1. - stone);
      float s = (F.r * 255. * 256. + F.g * 255.) / 65535., near = 0.; for (int i = 0; i < islands; i++) near = max(near, step(length(P - isle[i].xy), isle[i].z + peak * 3.5));
      // The path is raked and wiped away dot by dot, and the open sand around it more softly, as the outermost ring goes by.
      float in_ = step(s, rake) * dim, out_ = clamp((rake * 1.08 - s) / .08, 0., 1.), on = mix(out_, in_, F.a);
      vec4 still = texture(slopes, uv + sway * (1. - K.a) * (1. - F.a)); vec2 n = mix(still.ba, mix(still.rg, texture(slopes, uv).rg, F.a), on) * 2. - 1.; n *= 1. - hush * smoothstep(wave.z, wave.z - 1.2, length(P));
      vec2 a = P - wave.xy; float d = length(a); n += a / max(d, .001) * sin(6.2832 * d / gap - time * 2.4) * wave.w * smoothstep(wave.z, wave.z - gap * .8, d) * smoothstep(0., gap, d);
      a = P - ring.xy; d = length(a); float e = (d - ring.z) / .55; n += a / max(d, .001) * ring.w * exp(-e * e) * sin((d - ring.z) * 5.);
      float edge = mix(1., smoothstep(0., ${C.EDGE[0]}, uv.x) * smoothstep(0., ${C.EDGE[0]}, 1. - uv.x) * smoothstep(0., ${C.EDGE[1]}, uv.y) * smoothstep(0., ${C.EDGE[2]}, 1. - uv.y), edges);

      // Sand: lit and shaded, warmer here and cooler there, with a dark grain now and then, and a few that catch the light as it moves.
      vec2 cell = floor(gl_FragCoord.xy / 1.6); float one = h(cell), two = h(cell + 71.3), lit = dot(n, light) * 1.5 + (h(gl_FragCoord.xy) - .5) * .16 + (fb(P * .9) - .5) * .22;
      vec3 c = lit > 0. ? hi : lo; float k = clamp(abs(lit) * (lit > 0. ? mix(.85, .36 * moon, night) : mix(.62, .8, night)), 0., .8);
      float w = F.b * on * mix(.8, .6, night); c = mix(c * k, wall, w); k = k + w - k * w; o = vec4(ground.rgb * ground.a, ground.a); o = vec4(c, k) + o * (1. - k);
      over(lo * .8, step(.986, one) * .3 * (1. - night * .6));
      float shine = step(.9935, two) * pow(.5 + .5 * sin(one * 60. + time * .7 + dot(light, vec2(11., 7.))), 10.); over(hi, shine * mix(.9, .5 * moon, night));

      float shade = near > 0. ? shadow(P, light, rise, high, peak * 3.4 / max(.5, rise)) : 0.; over(mix(vec3(.17, .11, .05), vec3(0), night), shade * mix(.58, .7, night) * (1. - stone));
      // The sand runs out toward the edge of the picture, and the stones and their moss stay whole.
      o *= edge; vec2 rim = smoothstep(vec2(0), vec2(.02), min(uv, 1. - uv)); moss *= mix(1., rim.x * rim.y, edges);
      a = lamp.xy - P; d = length(a); vec2 to = a / max(d, .4); float flame = .42 * peak + .5, glow = lamp.w * exp(-d * d / (lamp.z * lamp.z)), wide = lamp.w * exp(-d * d / (lamp.z * lamp.z * 4.));
      float hid = near > 0. && wide > .01 ? shadow(P, to, (flame - high) / max(d, .4), high, min(d, peak * 7.)) : 0.; glow *= 1. - hid;

      vec3 sun = normalize(vec3(light, rise)), fire = normalize(vec3(to * min(d, 4.), flame - high + .25)), air = mix(vec3(.5, .48, .45), vec3(.07, .08, .11) * (.6 + .6 * moon), night), beam = mix(vec3(.9, .85, .75), vec3(.44, .5, .64) * moon, night);
      if (moss > 0.) {
        vec2 q = P / peak; float f = fb(q * 9.), g = vn(q * 46.); vec3 N = normalize(vec3(vec2(fb(q * 9. + vec2(.25, 0)) - f, fb(q * 9. + vec2(0, .25)) - f) * -3.4 + (vec2(g, vn(q * 46. + 5.)) - .5) * .7, 1.));
        c = mix(green, vec3(dot(green, vec3(.35, .5, .15))), .22) * (.5 + .95 * f) * mix(vec3(1), vec3(1.16, 1.1, .86), g); c = mix(c, vec3(.93, .95, .98), snow * smoothstep(.42, .78, fb(q * 3.4 + 40.)) * .8);
        over(c * (air + beam * max(dot(N, sun), 0.) * (1. - shade) + vec3(1.5, .95, .45) * wide * (1. - hid) * max(dot(N, fire), 0.)), moss);
      }
      if (stone > 0.) {
        // Stone: two grays in clouds, speckled, veined, with pale lichen, and dark where it is damp at the foot.
        vec2 q = P / peak; float f = fb(q * 7.); vec2 m = K.rg * 2. - 1.; m += vec2(fb(q * 7. + vec2(.12, 0)) - f, fb(q * 7. + vec2(0, .12)) - f) * -1.3 + (vec2(one, two) - .5) * .09; m *= min(1., .97 / max(length(m), .001)); vec3 N = vec3(m, sqrt(1. - dot(m, m)));
        c = mix(vec3(.56, .52, .46), vec3(.33, .35, .37), smoothstep(.35, .65, fb(q * 1.7 + 11.))) * (.84 + .32 * one) * (.8 + .4 * f); c *= 1. - .38 * smoothstep(.035, 0., abs(fb(q * 2.3 + 5.) - .5));
        c = mix(c, vec3(.66, .67, .52), smoothstep(.6, .68, fb(q * 4.1 + 23.)) * .5); c = mix(c, green * 1.1, smoothstep(.34, .1, K.b + .25 * (f - .5)) * .55); c *= mix(.5, 1., smoothstep(0., .22, K.b));
        float cap = snow * smoothstep(.62, .8, N.z + .35 * (fb(q * 5. + 60.) - .5)) * smoothstep(.3, .5, K.b); c = mix(c, vec3(.8, .82, .86), cap * .9); N = normalize(mix(N, vec3(K.rg * 2. - 1., 1.3), cap * .7));
        float self = shadow(P, light, rise, high + .02 * peak, peak * 2.) * .8, shy = pow(1. - N.z, 2.);
        over(c * (air + beam * .86 * max(dot(N, sun), 0.) * (1. - self) + vec3(1.7, 1.02, .46) * wide * (1. - hid) * max(dot(N, fire), 0.)) + beam * shy * .07, stone);
      }

      // The lantern: the near side of every ridge is lit, and the far side falls away from it.
      float side = dot(n, to), bareOf = (1. - stone) * (1. - moss); o.rgb *= 1. - .5 * glow * max(-side, 0.) * bareOf; k = clamp(glow * (max(side, 0.) * .95 + .07 + .25 * w) * bareOf * edge, 0., 1.);
      o = vec4(o.rgb + vec3(1., .7, .38) * k, min(1., o.a + k));
    }`];

  // Every grain of color runs along the path like water, so each ring flows the other way from its neighbor.
  const GRAIN = [`
    in vec4 misc; in vec3 at; out vec4 c; uniform sampler2D way; uniform vec3 pal[7]; uniform vec4 view, lamp;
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
      float m = form > 0. && back < 1. ? late(form, r) * (1. - late(back, q)) : 0.; vec2 y = at.xy * radius;
      p = mix(p, y, m) + dir(q + m * .6) * m * (1. - m) * 1.6; float far = length(at.xy), nest = abs(floor(r * 7.) - 3.);
      vec3 t = mix(hue(f), hue(abs(fract(far * .55 + nest * .1 - time * .035 + .5) * 2. - 1.)), m);
      glow = mix(glow, (1.08 - .1 * nest) * (.84 + .36 * pow(.5 + .5 * sin(far * 13. - time * 1.7), 2.)) * (1. + .34 * at.z), m);
      here = mix(here, 1., m); vec2 away = p - lamp.xy; float lit = lamp.w * exp(-dot(away, away) / (lamp.z * lamp.z)); t = mix(t * (1. - .3 * lamp.w), t * vec3(1.25, 1.08, .9) + .06, lit);
      c = vec4(min(t * glow * (.9 + .2 * q), 1.), 1.) * here;
      gl_Position = here > .01 ? vec4((p.x - view.x) / view.z * 2. - 1., (p.y - view.y) / view.w * 2. + 1., 0, 1) : vec4(2, 2, 2, 1); gl_PointSize = size * (.7 + .65 * fract(r * 5. + q)) * (1. + .22 * at.z * m);
    }`, 'in vec4 c; out vec4 o; void main() { vec2 q = gl_PointCoord - .5; if (dot(q, q) > .25) discard; o = c; }'];

  // On the drum, grains gather where the skin is still, and in six more lines nested around those, and then creep along them. In a
  // figure each has a line of its own and runs along it, and a solid turns. What they keep is where they are, and how near to us.
  const DRUM = [HASH + `
    in vec3 at; in vec4 misc; out vec3 next; uniform sampler2D bess, lines; uniform vec4 chord[4]; uniform float drawn, nest, firm, solid, time, grit, dt, shake, swell;
    float J(float n, float x) { float q = min(x / ${C.REACH}. * ${C.FINE - 1}., ${C.FINE - 2}.); int i = int(q), k = int(n); return mix(texelFetch(bess, ivec2(i, k), 0).r, texelFetch(bess, ivec2(i + 1, k), 0).r, fract(q)); }
    float f(vec2 p) { float r = length(p), a = atan(p.x, p.y), s = 0.; for (int i = 0; i < 4; i++) { vec4 m = chord[i]; s += m.z * J(m.x, m.y * swell * r) * cos(m.x * a + m.w); } return s; }
    mat2 turned(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
    vec3 figure() {
      float j = floor(misc.z * ${N}.); vec4 l = texelFetch(lines, ivec2(j, 1), 0); float x = mod(j - l.x + misc.x + time * .045 * l.y / l.z, l.y), i = floor(x);
      vec3 p = mix(texelFetch(lines, ivec2(l.x + i, 0), 0), texelFetch(lines, ivec2(l.x + mod(i + 1., l.y), 0), 0), x - i).xyz; if (solid < .5) return vec3(turned(time * .03) * p.xy, 0);
      p.xz = turned(time * .24) * p.xz; p.yz = turned(.5 + .3 * sin(time * .11)) * p.yz; return vec3(p.xy * 1.18 / (1.2 - .2 * p.z), p.z);
    }
    void main() {
      vec2 p = at.xy; float e = .003, v0 = f(p), v = v0 - (floor(misc.z * 7.) - 3.) * nest, a = h(vec2(misc.z * 917., grit)) * 6.2832, b = h(vec2(misc.w * 613., grit + 17.));
      vec2 g = vec2(f(p + vec2(e, 0)) - v0, f(p + vec2(0, e)) - v0) / e; float l = length(g) + .25; g /= l;
      p -= g * clamp(v / l, -.06, .06) * (1. - exp(-dt * 6. * firm)); p += vec2(-g.y, g.x) * dt * .05 * firm * (.5 + misc.z) + vec2(cos(a), sin(a)) * sqrt(dt) * b * ((.011 + .04 * min(abs(v), .3)) * sqrt(firm) + shake * .05);
      if (b > 1. - dt * .12 * firm * (1. - drawn)) p = vec2(cos(a), sin(a)) * sqrt(h(vec2(misc.w * 311., grit + 5.)));
      float r = length(p); if (r > 1.) p *= (1. - .04 * b) / r;
      vec3 to = figure(); float c = misc.w * 6.2832, pull = (1. - exp(-dt * (1.6 + 2.6 * misc.x) * firm)) * drawn; to.xy += vec2(cos(c), sin(c)) * (.011 * sqrt(fract(misc.w * 57.)) + shake * .03 * b);
      next = vec3(mix(at.xy, p, 1. - drawn) + (to.xy - at.xy) * pull, mix(at.z * (1. - .06 * (1. - drawn)), to.z, pull));
    }`, 'void main() {}', ['next']];

  window.LabyrinthSand = function (canvas) {
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false }); if (!gl) return null;
    function program(v, f, keep) {
      const p = gl.createProgram(), u = {};
      [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([type, text]) => { const s = gl.createShader(type); gl.shaderSource(s, HEAD + text); gl.compileShader(s); gl.attachShader(p, s); });
      if (keep) gl.transformFeedbackVaryings(p, keep, gl.SEPARATE_ATTRIBS);
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(p));
      for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
      return { p, u };
    }
    let floor, grain, drum; try { floor = program(...FLOOR); grain = program(...GRAIN); drum = program(...DRUM); } catch (e) { if (!gl.isContextLost()) console.warn('The sand could not be drawn.', e); return null; }
    const tex = { slopes: gl.createTexture(), facts: gl.createTexture(), rocks: gl.createTexture(), way: gl.createTexture(), bess: gl.createTexture(), lines: gl.createTexture() }, misc = gl.createBuffer(), rest = [gl.createBuffer(), gl.createBuffer()], looks = [gl.createVertexArray(), gl.createVertexArray()], moves = [gl.createVertexArray(), gl.createVertexArray()], quad = gl.createVertexArray(), hold = gl.createTransformFeedback();
    let count = 0, turn = 0, peak = 1, room = 1, drawn = null;
    function attribute(p, name, buffer, size) { const l = gl.getAttribLocation(p, name); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); }
    function picture(t, w, h, data, inside, format, type, filter) {
      gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, inside, w, h, 0, format, type, data);
      [[gl.TEXTURE_MIN_FILTER, filter || gl.NEAREST], [gl.TEXTURE_MAG_FILTER, filter || gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    }
    function use(unit, t, where) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(where, unit); }
    gl.bindVertexArray(quad); { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); attribute(floor.p, 'a', b, 2); } gl.bindVertexArray(null);
    picture(tex.bess, C.FINE, C.ORDERS, C.bessel(), gl.R32F, gl.RED, gl.FLOAT);

    function lay(g, sand) {
      const roll = C.dice(g.seed ^ 77), way = new Float32Array(N * 4);
      count = Math.min(120000, Math.round(canvas.clientWidth * g.base / g.W * 150)); turn = 0;
      ['slopes', 'facts', 'rocks'].forEach((k) => picture(tex[k], sand.w, sand.h, sand[k], gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, k === 'facts' ? gl.NEAREST : gl.LINEAR)); peak = sand.peak;
      for (let i = 0; i < N; i++) way.set(C.lane(g, i / (N - 1)), i * 4); room = g.R * 0.97 * Math.min(...g.rim);
      picture(tex.way, N, 1, way, gl.RGBA32F, gl.RGBA, gl.FLOAT);
      const own = new Float32Array(count * 4), at = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) { const a = roll() * 2 * Math.PI, r = Math.sqrt(roll()); own.set([roll(), (roll() + roll() - 1) * 0.42, roll(), roll()], i * 4); at[i * 3] = r * Math.cos(a); at[i * 3 + 1] = r * Math.sin(a); }
      gl.bindBuffer(gl.ARRAY_BUFFER, misc); gl.bufferData(gl.ARRAY_BUFFER, own, gl.STATIC_DRAW);
      rest.forEach((b) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, at, gl.DYNAMIC_COPY); });
      [[looks, grain], [moves, drum]].forEach(([set, by]) => set.forEach((v, i) => { gl.bindVertexArray(v); attribute(by.p, 'misc', misc, 4); attribute(by.p, 'at', rest[i], 3); }));
      gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
    }

    // now: { figure: what the middle holds, voice: whether it is someone's own, which turns as one and has bolder lines, firm: how strongly the sand is drawn to it, time, dt, shake, swell }
    function beat(now) {
      const u = drum.u, m = now.figure; if (!drawn || drawn.name !== m.figure) { drawn = Object.assign(C.figure(m.figure), { name: m.figure }); picture(tex.lines, N, 2, drawn.data, gl.RGBA32F, gl.RGBA, gl.FLOAT); }
      gl.useProgram(drum.p); use(0, tex.bess, u.bess); use(1, tex.lines, u.lines); gl.uniform4fv(u['chord[0]'], m.chord.map((v, i) => i % 4 === 3 ? v + m.chord[i - 3] * now.time * (i === 11 && !now.voice ? -0.035 : 0.035) : v)); gl.uniform1f(u.nest, now.voice ? 0.022 : 0.085); gl.uniform1f(u.drawn, m.drawn); gl.uniform1f(u.solid, drawn.solid ? 1 : 0);
      ['time', 'dt', 'firm', 'shake', 'swell'].forEach((k) => gl.uniform1f(u[k], now[k])); gl.uniform1f(u.grit, Math.random() * 100);
      gl.bindVertexArray(moves[turn]); gl.enable(gl.RASTERIZER_DISCARD); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, hold); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, rest[1 - turn]);
      gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, count); gl.endTransformFeedback();
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.disable(gl.RASTERIZER_DISCARD); gl.bindVertexArray(null); turn = 1 - turn;
    }

    // now: { night, moon, season, edges, lamp, time, light, rise, head, rake, floorRake, dim, hush, wave, gap, ring, form, back, leaving, drift, swell, grains }
    function draw(g, now) {
      const w = canvas.width, h = canvas.height, ink = now.night ? NIGHT : DAY, night = now.night ? 1 : 0; let u = floor.u;
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(floor.p); use(0, tex.slopes, u.slopes); use(1, tex.facts, u.facts); use(2, tex.rocks, u.rocks); gl.bindVertexArray(quad); gl.uniform1i(u.islands, g.groups.length); gl.uniform4fv(u['isle[0]'], g.groups.flatMap((e) => [e.x, e.y, e.r, 0])); gl.uniform3fv(u.green, MOSS[now.season]); gl.uniform4fv(u.ground, SAND[g.tint][night]); gl.uniform2f(u.along, Math.cos(g.runs), Math.sin(g.runs));
      Object.entries({ rake: now.floorRake, dim: now.dim, time: now.time, night, moon: now.moon, edges: now.edges, gap: now.gap, hush: now.hush, peak, rise: now.rise, snow: now.season === 'winter' ? 1 : 0 }).forEach(([k, v]) => gl.uniform1f(u[k], v));
      gl.uniform2fv(u.light, now.light); gl.uniform3fv(u.hi, ink.hi); gl.uniform3fv(u.lo, ink.lo); gl.uniform3fv(u.wall, ink.wall); gl.uniform4f(u.view, g.left, g.top, g.W, g.H); gl.uniform4fv(u.wave, now.wave); gl.uniform4fv(u.ring, now.ring); gl.uniform4fv(u.lamp, now.lamp);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (now.grains) {
        u = grain.u; gl.useProgram(grain.p); use(0, tex.way, u.way); gl.bindVertexArray(looks[turn]); gl.uniform3fv(u['pal[0]'], g.colors.flat().map((v) => v / 255)); gl.uniform4f(u.view, g.left, g.top, g.W, g.H); gl.uniform4fv(u.lamp, now.lamp);
        Object.entries({ head: now.head, span: g.L, drift: now.drift, form: now.form, back: now.back, leaving: now.leaving ? 1 : 0, rake: now.rake, time: now.time, size: Math.max(1.5, w * g.base / g.W * 0.00255), night, radius: room * (2 - now.swell) }).forEach(([k, v]) => gl.uniform1f(u[k], v));
        gl.drawArrays(gl.POINTS, 0, count);
      }
      gl.bindVertexArray(null);
    }
    return { lay, drum: beat, draw };
  };
})();
