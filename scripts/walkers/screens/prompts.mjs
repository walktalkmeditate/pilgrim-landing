import { STYLE_META } from '../prompt.mjs';
import { htmlText } from '../../sunpath/escape.mjs';
const ORDER = ['contemplative', 'reflective', 'creative', 'gratitude', 'philosophical', 'journaling'];
const MAX_CUSTOM = 3;
export const STRINGS = ['AI Prompts', 'Done', 'Contemplative', 'Reflective', 'Creative', 'Gratitude', 'Philosophical', 'Journaling',
  'Sit with what emerged from movement', 'Identify patterns and emotional undercurrents', 'Transform thoughts into poetry or metaphor',
  'Find thanksgiving in observations', 'Explore deeper meaning and wisdom', 'Structure raw thoughts into a journal entry', 'Create Your Own', ' of ', 'custom styles'];

function parseParams(walk, params) {
  let styles = 0;
  let seen = false;
  for (const p of params) {
    const [key, ...value] = p.split(':');
    const v = value.join(':');
    if (key !== 'styles') throw new Error(`${walk.slug}: unknown prompts variant "${params.join(' ')}" (param "${p}")`);
    if (seen) throw new Error(`${walk.slug}: prompts param "${p}" is not valid (given twice)`);
    if (!/^\d$/.test(v) || Number(v) > MAX_CUSTOM) throw new Error(`${walk.slug}: prompts param "${p}" must be a whole number from 0 to ${MAX_CUSTOM} (custom styles already saved)`);
    styles = Number(v);
    seen = true;
  }
  return styles;
}

export function render({ walk }, params = []) {
  const styles = parseParams(walk, params);
  const chosen = walk.prompt.custom ? null : walk.prompt.style;
  const rows = ORDER.map((k) => `<div class="ph-pr${k === chosen ? ' is-sel' : ''}"><span class="ph-ico"></span><div><b>${htmlText(STYLE_META[k].title)}</b><span>${htmlText(STYLE_META[k].description)}</span></div><i>›</i></div>`).join('');
  return `<div class="ph-hdr">AI Prompts</div><div class="ph-done">Done</div><div class="ph-pl">${rows}`
    + `<div class="ph-pr ph-pr--own"><span class="ph-ico">⊕</span><div><b>Create Your Own</b><span>${styles} of ${MAX_CUSTOM} custom styles</span></div></div></div>`;
}
