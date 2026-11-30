import * as start from './start.mjs';
import * as search from './search.mjs';
import * as intent from './intent.mjs';
import * as active from './active.mjs';
import * as summary from './summary.mjs';
import * as voice from './voice.mjs';
import * as prompts from './prompts.mjs';
import * as detail from './detail.mjs';
import * as options from './options.mjs';
import * as meditate from './meditate.mjs';
import * as honor from './honor.mjs';
import * as seek from './seek.mjs';
import * as keepsake from './keepsake.mjs';
import * as share from './share.mjs';
import * as custom from './custom.mjs';
import * as settings from './settings.mjs';
export const SCREENS = { start, search, intent, active, summary, voice, prompts, detail, options, meditate, honor, seek, keepsake, share, custom, settings };

export const STRINGS = ['You walked, spoke your mind, and found stillness.', 'A moment of stillness, right where you are.',
  'A journey inward,', 'along the way.', 'You walked and gave voice to your thoughts.', 'A long road, well traveled.',
  'Every step, a small arrival.', 'A quiet walk, a gentle return.'];

export function journeyQuote(walk) {
  const { talk, meditate } = walk.durations;
  const km = walk.distance / 1000;
  if (talk > 0 && meditate > 0) return 'You walked, spoke your mind, and found stillness.';
  if (meditate > 0) {
    if (km < 0.1) return 'A moment of stillness, right where you are.';
    const d = walk.locale === 'en-US' ? (walk.distance / 1609.344).toFixed(2) + ' mi' : km.toFixed(2) + ' km';
    return `A journey inward, ${d} along the way.`;
  }
  if (talk > 0) return 'You walked and gave voice to your thoughts.';
  if (km > 5) return 'A long road, well traveled.';
  if (km > 1) return 'Every step, a small arrival.';
  return 'A quiet walk, a gentle return.';
}

function renderOne(s, ctx) {
  const slug = ctx.walk.slug;
  try {
    return SCREENS[s.id].render(ctx, s.params);
  } catch (e) {
    const message = e instanceof TypeError ? `${e.message} (a screen read data this walk does not have)` : e.message;
    throw new Error(`${slug} · screen="${[s.id, ...s.params].join(' ')}": ${message.startsWith(slug + ': ') ? message.slice(slug.length + 2) : message}`);
  }
}

export function renderScreens(cards, ctx) {
  const seen = new Map();
  for (const c of cards) if (c.screen && c.screen.id !== 'none' && !seen.has(c.screen.key)) seen.set(c.screen.key, c.screen);
  return [...seen.values()].map((s) => `<div class="ph-sc" data-screen="${s.key}">${renderOne(s, ctx)}</div>`).join('');
}
