import { htmlText } from '../../sunpath/escape.mjs';
export const STRINGS = ['every step is enough', 'Distance', 'Steps', 'Ascent', 'Walk', 'Talk', 'Meditate', 'Record', 'Stop', 'End'];
export function render({ walk, imperial }) {
  const zero = imperial ? ['0.00 mi', '0 ft'] : ['0.00 km', '0 m'];
  return `<svg class="ph-mini" data-live="mini" viewBox="-170 -170 340 340" preserveAspectRatio="xMidYMid slice"><rect x="-50000" y="-50000" width="100000" height="100000" class="ph-mini-bg"/><use href="#s-base"/><use href="#s-walked"/><circle data-live="mini-puck" r="7" class="ph-mini-puck"/></svg>`
    + `<div class="ph-mbtn ph-mbtn--l">···</div><div class="ph-mbtn ph-mbtn--r">✕</div>`
    + `<div class="ph-walk"><div class="ph-grab"></div><div class="ph-timer" data-live="timer">0:00</div>`
    + `<div class="ph-under">${htmlText(walk.intention || 'every step is enough')}</div>`
    + `<div class="ph-row"><div><b data-live="distance">${zero[0]}</b><span>Distance</span></div><div><b data-live="steps">0</b><span>Steps</span></div><div><b data-live="ascent">${zero[1]}</b><span>Ascent</span></div></div>`
    + `<div class="ph-row ph-row--t"><div class="ph-walkcol is-act"><i>🚶</i><b data-live="walk-time">0:00</b><span>Walk</span></div><div class="ph-talkcol"><i>𝄃𝄃</i><b data-live="talk-time">0:00</b><span>Talk</span></div><div><i>◌</i><b>0:00</b><span>Meditate</span></div></div>`
    + `<div class="ph-btns"><div class="ph-ab ph-med"><svg viewBox="0 0 20 20"><path d="M10 3a5 5 0 0 0-5 5c0 2 1 3 2 4v4h6v-2h2v-3l1.5-.5L15 8a5 5 0 0 0-5-5z"/></svg>Meditate</div>`
    + `<div class="ph-ab ph-rec"><svg viewBox="0 0 20 20"><rect x="7.5" y="2.5" width="5" height="9" rx="2.5"/><path d="M4.5 9a5.5 5.5 0 0 0 11 0M10 14.5V17"/></svg><span data-live="rec-label">Record</span></div>`
    + `<div class="ph-ab ph-end"><svg viewBox="0 0 20 20"><rect x="5" y="5" width="10" height="10" rx="1.5"/></svg>End</div></div></div>`;
}
