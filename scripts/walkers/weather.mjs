import { createHash } from 'node:crypto';
import { lunarPhase } from './prompt.mjs';

const LAYER_FOR = {
  fog: 'fog',
  snow: 'snow',
  overcast: 'overcast',
  lightRain: 'overcast',
  heavyRain: 'overcast',
  thunderstorm: 'overcast',
  haze: 'overcast',
  partlyCloudy: 'clouds'
};

export function weatherLayers(walk) {
  const condition = walk.weather ? walk.weather.condition : 'clear';
  const layers = [];
  if (LAYER_FOR[condition]) layers.push(LAYER_FOR[condition]);
  else if (condition === 'clear' && walk.light === 'night') layers.push('stars');
  if (walk.light === 'golden') layers.push('golden');
  return layers;
}

function seeded(slug) {
  let a = createHash('sha256').update('stars:' + slug).digest().readUInt32LE(0);
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function starShadows(slug) {
  const rand = seeded(slug);
  const stars = [];
  for (let i = 0; i < 36; i++) {
    const x = Math.round(rand() * 98 + 1), y = Math.round(rand() * 78 + 2);
    stars.push(`${x}vw ${y}vh${rand() < 0.2 ? ' 0 1px' : ''}`);
  }
  return stars.join(',');
}

// The terminator is the half-ellipse js/moon.js draws on its canvas, written as an SVG path.
function moonSvg(start) {
  const phase = lunarPhase(new Date(start)).fraction;
  const r = 10;
  const reach = +(r * Math.cos(2 * Math.PI * phase) * 4 / 3).toFixed(2);
  const lit = phase < 0.5
    ? `M0 -${r}A${r} ${r} 0 0 1 0 ${r}C${reach} ${r} ${reach} -${r} 0 -${r}Z`
    : `M0 ${r}A${r} ${r} 0 0 1 0 -${r}C${-reach} -${r} ${-reach} ${r} 0 ${r}Z`;
  return `<svg class="s-moon" viewBox="-11 -11 22 22"><circle r="${r}"/><path d="${lit}"/></svg>`;
}

const MARKUP = {
  fog: () => '<div class="s-fog s-fog--fog"><i></i><i></i><i></i></div>',
  snow: () => '<div class="s-wx s-wx--snow"><i></i><i></i></div>',
  overcast: () => '<div class="s-wx s-wx--overcast"></div>',
  clouds: () => '<div class="s-wx s-wx--clouds"><i></i><i></i><i></i></div>',
  stars: (walk) => `<div class="s-wx s-wx--stars"><i style="box-shadow:${starShadows(walk.slug)}"></i></div>${moonSvg(walk.start)}`,
  golden: () => '<div class="s-wx s-wx--golden"></div>'
};

export function weatherMarkup(walk) {
  return weatherLayers(walk).map((name) => MARKUP[name](walk)).join('');
}
