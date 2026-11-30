import { STYLE_META } from '../prompt.mjs';
import { htmlText } from '../../sunpath/escape.mjs';
const ORDER = ['contemplative', 'reflective', 'creative', 'gratitude', 'philosophical', 'journaling'];
const MAX_CUSTOM = 3;
export const STRINGS = ['AI Prompts', 'Done', 'Contemplative', 'Reflective', 'Creative', 'Gratitude', 'Philosophical', 'Journaling',
  'Sit with what emerged from movement', 'Identify patterns and emotional undercurrents', 'Transform thoughts into poetry or metaphor',
  'Find thanksgiving in observations', 'Explore deeper meaning and wisdom', 'Structure raw thoughts into a journal entry', 'Create Your Own', 'custom styles'];
export function render({ walk }) {
  const chosen = walk.prompt.custom ? null : walk.prompt.style;
  const rows = ORDER.map((k) => `<div class="ph-pr${k === chosen ? ' is-sel' : ''}"><span class="ph-ico"></span><div><b>${htmlText(STYLE_META[k].title)}</b><span>${htmlText(STYLE_META[k].description)}</span></div><i>›</i></div>`).join('');
  return `<div class="ph-hdr">AI Prompts</div><div class="ph-done">Done</div><div class="ph-pl">${rows}`
    + `<div class="ph-pr ph-pr--own${walk.prompt.custom ? ' is-sel' : ''}"><span class="ph-ico">⊕</span><div><b>Create Your Own</b><span>0 of ${MAX_CUSTOM} custom styles</span></div></div></div>`;
}
