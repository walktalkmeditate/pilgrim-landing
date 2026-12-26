/* Within: the brush. One lap of the road is kept as a picture of numbers, and every lap
 * that shows is that one lap moved by the graphics card. window.WithinBrush(canvas, clear)
 * gives { road(r), wash(tone), draw(scene) }, or null without WebGL 2. With clear, the
 * paper is not drawn, and what lies behind the canvas shows through. window.WithinHands
 * draws the walkers over it.
 */
(function () {
  'use strict';
  const WIDE = 2048;
  // Along the road, and inside each stop: from a lap near enough to touch to one that is almost gone.
  const NEAR = [[2000, 64], [760, 26], [280, 9], [100, 0]], BARE = [4000, 1000, 260, 70];

  const VERTEX = `#version 300 es
    precision highp float; precision highp int; precision highp sampler2D;
    layout(location=0) in vec4 lap; layout(location=1) in vec2 more;
    uniform sampler2D points; uniform int first; uniform bool falling, bead;
    uniform vec2 res, mid, hub, from, away; uniform float big, shrink, turn, unit, width, now, fade, whole, plain, ring, edge;
    uniform vec3 ink[12], wet, paper, seal;
    out vec2 q; out float len, thick, strength; out vec3 col;
    const vec2 CORNER[6] = vec2[6](vec2(0,-1), vec2(1,-1), vec2(0,1), vec2(0,1), vec2(1,-1), vec2(1,1));
    vec4 point(int i){ return texelFetch(points, ivec2(i % ${WIDE}, i / ${WIDE}), 0); }
    vec2 mul(vec2 a, vec2 b){ return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
    vec2 polar(float r, float a){ return r * vec2(cos(a), sin(a)); }
    // The same steps as place() in within-core.js. scale is how large the paper is there, 1 under the walkers.
    vec2 place(vec4 p, out float age, out float scale){
      // In the fall and in snow a copy stands where it is told: in a mirror if its size is below 0, and only as far along as more.y.
      if (falling) { float left = more.y - p.z; age = more.y > 2. ? fract(now - p.z) : left < 0. ? -1. : left * 3.; scale = abs(lap.z) / whole; return lap.xy + mul(lap.z < 0. ? vec2(p.x, -p.y) : p.xy, polar(abs(lap.z), lap.w)); }
      float s = step(.5, fract(p.w)), f = (fract(p.w) - .5 * s) / .49;
      age = -(lap.x + mix(p.z, f, plain)); // where only the road is drawn, no one stops on it
      vec2 at = mix(p.xy - from, polar(.8, edge + more.y * f * 6.2831853), ring * (1. - exp(-.9 * max(age, 0.))));
      vec2 z = mul(hub + mul(at, polar(big, lap.y)), polar(exp(-shrink * age), turn * age));
      vec2 d = vec2(1, 0) + mul(away, z), h = vec2(1, 0) + mul(away, hub);
      scale = exp(-shrink * age) * length(h) / max(dot(d, d), 1e-4);
      return vec2(z.x * d.x + z.y * d.y, z.y * d.x - z.x * d.y) / max(dot(d, d), 1e-6) * unit;
    }
    void main(){
      int seg = gl_VertexID / 6, step_ = bead ? seg * 2 : seg; vec2 corner = CORNER[gl_VertexID % 6];
      vec4 a = point(first + step_), b = point(first + step_ + 1);
      float ageA, ageB, sA, sB; vec2 A = place(a, ageA, sA), B = place(b, ageB, sB);
      float age = ageB, scale = clamp(sB, 0., 1.5), small = step(.5, fract(a.w));
      float heavy = more.x; bool ahead = heavy < 0.; // the road still to walk, in pencil
      // A hand is never even: the line swells and thins as it goes.
      float hand = .78 + .3 * sin(a.z * 61.) * sin(a.z * 23. + 1.) + .14 * sin(a.z * 171.);
      float w = width * mix(hand, hand * .72, small) * pow(scale, .5) * (ahead ? .62 : 1.);
      if (bead) w = width * 2.3 * pow(scale, .72);
      thick = max(w, 1.1) * .5; strength = min(1., w / 1.1) * mix(1., .88 * (1. - plain), small) * abs(heavy) * fade;
      vec2 d = B - A; len = length(d); vec2 t = len > 1e-4 ? d / len : vec2(1, 0), n = vec2(-t.y, t.x);
      float pad = thick + 1.; q = vec2(mix(-pad, len + pad, corner.x), corner.y * pad);
      col = bead ? seal : mix(ink[int(a.w)], wet, exp(-age * (falling ? 15. : 24.)) * .75);
      if (ahead) col = mix(paper, ink[int(a.w)], .42);
      bool gone = strength < .004 || ahead != (age < 0.);
      gl_Position = gone ? vec4(2, 2, 2, 1) : vec4((A + t * q.x + n * q.y + mid) / res * 2., 0, 1);
    }`;
  const FRAGMENT = `#version 300 es
    precision highp float; in vec2 q; in float len, thick, strength; in vec3 col; uniform vec3 paper; out vec4 o;
    void main(){ float d = length(vec2(q.x - clamp(q.x, 0., len), q.y)), a = clamp(thick + .5 - d, 0., 1.) * strength; if (a <= 0.) discard; o = vec4(mix(paper, col, a), 1); }`;

  const FLAT = `#version 300 es
    void main(){ gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0, 1); }`;
  // By night the ink gives off a little light. By day it seeps a little into the paper.
  const DRY = `#version 300 es
    precision highp float; uniform sampler2D ink; uniform vec2 res; uniform vec3 paper; uniform bool night, clear; uniform float larger; out vec4 o;
    vec3 soft(vec2 uv, float l){ vec2 s = exp2(l) / res; vec3 c = textureLod(ink, uv, l).rgb * 2.; for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996, r = .55 * sqrt(float(i) + 1.); c += textureLod(ink, uv + vec2(cos(a), sin(a)) * r * s, l).rgb; } return c / 14.; }
    void main(){
      vec2 uv = gl_FragCoord.xy / res; vec3 c = texture(ink, uv).rgb, near = soft(uv, 2.6 + larger), wide = soft(uv, 4.6 + larger);
      if (night) c += max(near - paper, 0.) * .16 + max(wide - paper, 0.) * .34 * vec3(1., .93, .82);
      else c *= mix(vec3(1), clamp(near / paper, 0., 1.), .3) * mix(vec3(1), clamp(wide / paper, 0., 1.), .75);
      if (clear) { float a = night ? max(c.r, max(c.g, c.b)) : 1. - min(c.r, min(c.g, c.b)); o = night ? vec4(c, a) : vec4(c - (1. - a), a); return; }
      float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
      o = vec4(c + (grain - .5) * .014, 1);
    }`;

  window.WithinBrush = function (canvas, clear) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: !!clear });
    if (!gl) return null;
    function program(vs, fs) {
      const p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) {
        const o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
        gl.attachShader(p, o);
      });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); }
      return { p: p, u: u };
    }
    const line = program(VERTEX, FRAGMENT), dry = program(FLAT, DRY);
    const laps = gl.createVertexArray(), none = gl.createVertexArray(), buffer = gl.createBuffer();
    gl.bindVertexArray(laps); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    [[0, 4, 0], [1, 2, 16]].forEach(function (a) { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 24, a[2]); gl.vertexAttribDivisor(a[0], 1); });
    const points = gl.createTexture(), sheet = gl.createTexture(), frame = gl.createFramebuffer();
    let shelf = [], tone = null, w = 0, h = 0;

    function road(r) {
      const C = window.WithinCore, all = [], many = r.many.length; let size = 0;
      // The more walks, the less of each can be told apart, and the less of each is kept.
      const ease = matchMedia('(pointer: coarse)').matches ? 0.6 : 1, crowd = many > 1 ? 0.45 * Math.min(1, Math.sqrt(40 / many)) : 1;
      const put = function (list, step) { const e = { first: size / 4, segments: step ? list.length / 8 : list.length / 4 - 1 }; all.push(list); size += list.length; return e; };
      shelf = r.many.map(function (w) {
        const few = Math.max(1, Math.min(6, Math.round(88 / w.stops.length))) * crowd;
        return {
          near: NEAR.map(function (d) { return put(C.lap(w, Math.round(d[0] * ease * crowd * (w.loop ? 1 : 1.5)), Math.round(d[1] * ease * few))); }),
          bare: BARE.map(function (n) { return put(C.bare(w, Math.round(n * crowd))); }),
          beads: put(C.beads(w, false), 2), still: put(C.beads(w, true), 2),
        };
      });
      const rows = Math.ceil(size / 4 / WIDE), data = new Float32Array(WIDE * rows * 4); let at = 0;
      all.forEach(function (list) { data.set(list, at); at += list.length; });
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, points);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, WIDE, rows, 0, gl.RGBA, gl.FLOAT, data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    }
    function paperSize() {
      if (w === canvas.width && h === canvas.height) return;
      w = canvas.width; h = canvas.height;
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sheet);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); });
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sheet, 0);
    }
    function stroke(part, list, bead) {
      if (!list.length || !part.segments) return;
      gl.uniform1i(line.u.first, part.first); gl.uniform1i(line.u.bead, bead ? 1 : 0);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STREAM_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, part.segments * 6, list.length / 6);
    }

    // scene: { layers, width, larger }: larger is how many times the sheet has been doubled, so the glow is doubled with it. Each layer as WithinCore.laps() gives it. In the fall there is no P, but whole: how large the whole road is.
    function draw(scene) {
      paperSize();
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, w, h);
      gl.clearColor(tone.paper[0], tone.paper[1], tone.paper[2], 1); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendEquation(tone.night ? gl.MAX : gl.MIN); gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(line.p); gl.bindVertexArray(laps); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      const u = line.u; gl.uniform1i(u.points, 0); gl.uniform2f(u.res, w, h); gl.uniform1f(u.width, scene.width);
      gl.uniform3fv(u.ink, tone.ink); gl.uniform3fv(u.wet, tone.wet); gl.uniform3fv(u.paper, tone.paper); gl.uniform3fv(u.seal, tone.seal);
      scene.layers.forEach(function (L) {
        gl.uniform1i(u.falling, L.falling ? 1 : 0); gl.uniform1f(u.plain, 0); gl.uniform1f(u.fade, L.fade); gl.uniform1f(u.now, L.now); gl.uniform2f(u.mid, L.mid[0], L.mid[1]);
        gl.uniform1f(u.unit, L.unit); gl.uniform1f(u.whole, L.whole || 1);
        if (L.P) {
          const P = L.P, H = P.hub[0] * P.hub[0] + P.hub[1] * P.hub[1] || 1;
          gl.uniform2f(u.hub, P.hub[0], P.hub[1]); gl.uniform2f(u.from, P.from[0], P.from[1]); gl.uniform2f(u.away, P.bend * P.hub[0] / H, -P.bend * P.hub[1] / H);
          ['big', 'shrink', 'turn', 'plain', 'ring', 'edge'].forEach(function (k) { gl.uniform1f(u[k], P[k]); });
        }
        L.laps.forEach(function (list, i) { stroke(shelf[i >> 2][L.falling ? 'bare' : 'near'][i & 3], list, false); });
        L.beads.forEach(function (list, i) { stroke(shelf[i][L.falling ? 'still' : 'beads'], list, true); });
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sheet); gl.generateMipmap(gl.TEXTURE_2D);
      gl.useProgram(dry.p); gl.bindVertexArray(none); gl.uniform1i(dry.u.ink, 1); gl.uniform2f(dry.u.res, w, h); gl.uniform3fv(dry.u.paper, tone.paper); gl.uniform1i(dry.u.night, tone.night ? 1 : 0); gl.uniform1i(dry.u.clear, clear ? 1 : 0); gl.uniform1f(dry.u.larger, scene.larger || 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return { gl: gl, road: road, draw: draw, wash: function (t) { tone = t; } };
  };

  // The walkers: a line from the first step to where they stand, one out to each of them, and two feet at the end of it.
  window.WithinHands = function (pen, L, r, t, d, tone) {
    const C = window.WithinCore, P = L.P, w = pen.canvas.width, h = pen.canvas.height, to = function (z) { return [w / 2 + L.mid[0] + z[0] * L.unit, h / 2 - L.mid[1] - z[1] * L.unit]; };
    const dot = function (x, y, s) { pen.beginPath(); pen.arc(x, y, s * d, 0, 7); pen.fill(); }, o = to([0, 0]), hub = to(C.bend(P, P.hub));
    pen.lineWidth = 0.9 * d; pen.strokeStyle = 'rgba(' + tone.line + ',' + 0.36 * L.fade + ')'; pen.fillStyle = 'rgba(' + tone.line + ',' + L.fade + ')';
    pen.beginPath(); pen.moveTo(o[0], o[1]); pen.lineTo(hub[0], hub[1]); pen.stroke(); dot(hub[0], hub[1], 2);
    for (let k = 0; k < 4; k++) {
      const n = Math.floor(t + k / 4), j = 4 * n - k, walk = (L.walkOf || r.walkOf)(j), q = C.stand(P, walk, t + k / 4 - n), tip = to(C.place(P, q.p, 0, j, q.f, walk.round)), arm = to(C.place(P, q.arm, 0, j, q.f, walk.round)), g = (t + k / 4) * Math.PI * 560;
      pen.beginPath(); pen.moveTo(hub[0], hub[1]); pen.lineTo(arm[0], arm[1]); pen.lineTo(tip[0], tip[1]); pen.stroke();
      dot(tip[0] + Math.cos(g) * 3 * d, tip[1] + Math.sin(g) * 2.4 * d, 1.8); dot(tip[0] - Math.cos(g) * 3 * d, tip[1] - Math.sin(g) * 2.4 * d, 1.8);
    }
    pen.fillStyle = 'rgba(' + tone.seal.map(function (v) { return Math.round(v * 255); }) + ',' + L.fade + ')'; dot(o[0], o[1], 2.6);
  };
})();
