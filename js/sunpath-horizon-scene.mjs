import { skyAt } from './sunpath-horizon-model.mjs';

function clamp(value) {
  return Math.max(0, Math.min(1, value));
}

const cardinals = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

export function paintHorizon(ctx, width, height, plan, scene) {
  const ground = height * .82;
  const top = 16;
  const sunAngle = scene.sun.altitude;
  const daylight = clamp((sunAngle + 19) / 21);
  const warmth = clamp(1 - Math.abs(sunAngle + 1) / 16);
  const delta = azimuth => ((azimuth - plan.facing + 540) % 360) - 180;
  const point = ({ azimuth, altitude }) => [
    width * (.5 + delta(azimuth) / 360), ground - altitude / 90 * (ground - top)
  ];

  ctx.clearRect(0, 0, width, height);
  const base = ctx.createLinearGradient(0, 0, 0, ground);
  base.addColorStop(0, 'rgb(' + [19 + 29 * daylight, 24 + 55 * daylight, 48 + 73 * daylight].map(Math.round).join(',') + ')');
  base.addColorStop(1, 'rgb(' + [24 + 42 * daylight, 31 + 36 * daylight, 53 + 47 * daylight].map(Math.round).join(',') + ')');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, ground);

  const [sunX, sunY] = point(scene.sun);
  const glow = ctx.createRadialGradient(sunX, ground, 0, sunX, ground, width * .48);
  glow.addColorStop(0, 'rgba(244, 152, 104, ' + .89 * warmth + ')');
  glow.addColorStop(.44, 'rgba(197, 104, 119, ' + .51 * warmth + ')');
  glow.addColorStop(1, 'rgba(197, 104, 119, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, ground);

  ctx.strokeStyle = 'rgba(221, 213, 242, .16)';
  ctx.setLineDash([2, 5]);
  [30, 60].forEach(altitude => {
    const y = point({ azimuth: plan.facing, altitude })[1];
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  scene.stars.forEach(star => {
    if (star.altitude <= 0) return;
    const [x, y] = point(star);
    const reveal = clamp((-sunAngle - 4 - (star.magnitude + 1) * 1.9) / 6);
    if (!reveal) return;
    const tint = star.tint > 0 ? '255, 210, 160' : star.tint < 0 ? '185, 209, 255' : '232, 227, 248';
    dot(ctx, x, y, Math.max(.53, 1.75 - star.magnitude * .26),
      'rgba(' + tint + ', ' + reveal * (.9 - Math.max(0, star.magnitude) * .1) + ')');
  });

  const { start, end } = plan.sighting;
  if (start && sunAngle <= -6) {
    ctx.lineWidth = 1.5;
    for (let i = 1; i < plan.trail.length; i++) {
      const prev = plan.trail[i - 1];
      const next = plan.trail[i];
      if (prev.altitude < 0 || next.altitude < 0) continue;
      const [x1, y1] = point(prev);
      const [x2, y2] = point(next);
      if (Math.abs(x2 - x1) > width / 2) continue;
      ctx.strokeStyle = prev.t >= +start && next.t <= +end ? '#e5ae70' : 'rgba(216, 213, 244, .42)';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }

  ctx.fillStyle = '#151820';
  ctx.fillRect(0, ground, width, height - ground);
  ctx.strokeStyle = 'rgba(246, 219, 186, .68)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, ground);
  ctx.lineTo(width, ground);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#e7dfec';
  for (let i = 0; i < 8; i += width < 440 ? 2 : 1) {
    const [x] = point({ azimuth: i * 45, altitude: 0 });
    if (x > 12 && x < width - 12) ctx.fillText(cardinals[i], x, (ground + height) / 2);
  }

  if (sunAngle >= -.833) dot(ctx, sunX, Math.min(ground, sunY), 5, '#ffe1ad');
  if (scene.moon.altitude > 0 && scene.moonLit > .04) {
    const [x, y] = point(scene.moon);
    dot(ctx, x, y, 3.8, 'rgba(226, 230, 251, ' + (.35 + .56 * scene.moonLit) + ')');
    if (scene.moon.altitude >= 5 && scene.moonLit >= .30) {
      ctx.font = 'italic 13px Georgia, serif';
      ctx.fillStyle = '#ece9fb';
      ctx.textAlign = x > width / 2 ? 'right' : 'left';
      ctx.fillText('Moon', x + (x > width / 2 ? -9 : 9), y + 9);
    }
  }
  if (start && scene.selected && scene.selected.altitude >= 0 && sunAngle <= -6) {
    const [x, y] = point(scene.selected);
    dot(ctx, x, y, 6, 'rgba(255, 198, 130, .26)');
    dot(ctx, x, y, 3, '#ffe5bb');
    ctx.font = 'italic 14px Georgia, serif';
    ctx.fillStyle = '#fff0d5';
    ctx.textAlign = x > width / 2 ? 'right' : 'left';
    ctx.fillText(plan.sighting.name, x + (x > width / 2 ? -11 : 11), y);
  }
}

function dot(ctx, x, y, radius, color) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

export function drawSky(canvas, plan, time, catalog, math, sky) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const ctx = canvas.getContext('2d');
  if (!width || !height || !ctx) return null;
  const density = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(width * density);
  const h = Math.round(height * density);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  ctx.setTransform(density, 0, 0, density, 0, 0);
  const scene = skyAt(plan, time, catalog, math, sky);
  paintHorizon(ctx, width, height, plan, scene);
  return scene;
}

function wrapLines(ctx, value, width) {
  const lines = [];
  let line = '';
  for (const word of value.split(/\s+/)) {
    const next = line ? line + ' ' + word : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export function skyCard(plan, text, catalog, math, sky) {
  const canvas = document.createElement('canvas');
  const width = 840;
  const height = 890;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f5f0e8';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#c5ae93';
  ctx.strokeRect(27, 27, width - 54, height - 54);
  ctx.fillStyle = '#72573e';
  ctx.font = 'italic 27px Georgia, serif';
  ctx.fillText('Pilgrim · Sun Path', 61, 88);
  ctx.fillStyle = '#2c241e';
  ctx.font = '44px Georgia, serif';
  const placeLines = wrapLines(ctx, plan.place.name, width - 122);
  placeLines.forEach((line, i) => ctx.fillText(line, 61, 144 + 50 * i));
  const offset = 50 * (placeLines.length - 1);
  ctx.font = '25px Georgia, serif';
  ctx.fillText(text.date, 61, 197 + offset);

  const instant = plan.sighting.date || plan.sunset || new Date(plan.from);
  ctx.save();
  ctx.translate(61, 226 + offset);
  const scene = skyAt(plan, +instant, catalog, math, sky);
  paintHorizon(ctx, width - 122, 286, plan, scene);
  ctx.restore();

  ctx.fillStyle = '#2c241e';
  ctx.font = '36px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(text.title, 61, 577 + offset);
  ctx.font = '26px Georgia, serif';
  const lines = wrapLines(ctx, text.details, width - 122);
  lines.forEach((line, i) => ctx.fillText(line, 61, 627 + offset + 38 * i));
  ctx.fillStyle = '#72573e';
  ctx.font = '22px Georgia, serif';
  ctx.fillText('pilgrimapp.org/sunpath', 61, 827);
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (blob) resolve(blob);
    else reject(new Error('The sky card could not be drawn.'));
  }, 'image/png'));
}
