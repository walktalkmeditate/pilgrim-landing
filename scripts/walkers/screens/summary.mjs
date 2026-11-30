import { htmlText } from '../../sunpath/escape.mjs';
import { WEATHER_LABELS as WEATHER } from '../prompt.mjs';
import { createRequire } from 'node:module';
const Core = createRequire(import.meta.url)('../../../js/walkers-story-core.js');
import { parseVariant, renderVariant, reliquary, elevationBlock, VARIANT_STRINGS } from './summary-sections.mjs';
export const STRINGS = ['Done', 'Distance', 'Steps', 'Elevation', ...VARIANT_STRINGS];
const LEAF = '<svg viewBox="0 0 14 14"><path d="M3 11c0-5 3-8 8-8 0 5-3 8-8 8zM3 11l5-5"/></svg>';
export function render(ctx, params = []) {
  if (!params.length) return renderBase(ctx);
  const variant = parseVariant(ctx.walk, params);
  if (variant.name === 'honor') variant.opts = { ...(ctx.screens?.honor || {}), ...variant.opts };
  return variant.name === 'reliquary' ? renderBase(ctx, reliquary(ctx.walk)) : renderVariant(ctx, variant);
}
function renderBase(ctx, afterMap = '') {
  const { walk, imperial, journeyQuote } = ctx;
  const date = new Intl.DateTimeFormat(walk.locale, { dateStyle: 'long', timeZone: walk.place.timeZone }).format(new Date(walk.start));
  const total = walk.durations.walk + walk.durations.talk + walk.durations.meditate;
  const wx = walk.weather ? `<div class="ph-wx">${htmlText(WEATHER[walk.weather.condition] || '')}, ${imperial ? Math.round(walk.weather.tempC * 9 / 5 + 32) + '°F' : Math.round(walk.weather.tempC) + '°C'}</div>` : '';
  return `<div class="ph-hdr">${htmlText(date)}</div><div class="ph-done">Done</div><div class="ph-sum">`
    + `<svg class="ph-vignette" data-live="vignette" viewBox="0 0 10 10"><rect x="-50000" y="-50000" width="100000" height="100000" class="ph-mini-bg"/><use href="#s-base"/><use href="#s-walked"/></svg>`
    + afterMap
    + (walk.intention ? `<div class="ph-card ph-intent">${LEAF}${htmlText(walk.intention)}</div>` : '')
    + elevationBlock(walk, imperial)
    + `<div class="ph-quote2">${htmlText(journeyQuote)}</div><div class="ph-big">${Core.fmtClock(total)}</div>`
    + `<div class="ph-stats3"><div><b>${Core.fmtDistance(walk.distance, imperial)}</b><span>Distance</span></div><div><b>${walk.steps}</b><span>Steps</span></div><div><b>${Core.fmtElevation(walk.ascent, imperial)}</b><span>Elevation</span></div></div>${wx}</div>`;
}
