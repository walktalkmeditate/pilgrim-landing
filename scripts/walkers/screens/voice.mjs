import { createRequire } from 'node:module';
import { htmlText } from '../../sunpath/escape.mjs';
import { rejectParams } from './params.mjs';
const Core = createRequire(import.meta.url)('../../../js/walkers-story-core.js');
export const STRINGS = ['Done', 'Voice Recordings', 'Transcribe', 'Generate AI Prompts', 'Reflect on your walk', 'available'];
export function render({ walk }, params = []) {
  rejectParams(walk, 'voice', params);
  const date = new Intl.DateTimeFormat(walk.locale, { dateStyle: 'long', timeZone: walk.place.timeZone }).format(new Date(walk.start));
  const rows = walk.recordings.map((r, i) => `<div class="ph-vr"><div class="ph-vr-top"><span class="ph-play">▶</span><span class="ph-wave"></span><span>${Core.fmtClock(r.seconds)}</span><span class="ph-tb" data-tb="${i}">Transcribe</span></div><div class="ph-tx" data-tx="${i}" hidden>${htmlText(r.text)}</div></div>`).join('');
  return `<div class="ph-hdr">${htmlText(date)}</div><div class="ph-done">Done</div><div class="ph-sum ph-sum--top">`
    + `<div class="ph-card"><div class="ph-vh">Voice Recordings<em>${walk.recordings.length}</em></div>${rows}</div>`
    + `<div class="ph-card ph-gen"><span class="ph-gen-q">❝</span><div><b>Generate AI Prompts</b><span data-live="transcriptions">Reflect on your walk</span></div><i>›</i></div></div>`;
}
