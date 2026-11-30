import { htmlText } from '../../sunpath/escape.mjs';
import { rejectParams } from './params.mjs';
export const STRINGS = ['Solvitur ambulando —', 'it is solved by walking', 'Wander', 'Honor', 'Seek',
  'walk · talk · meditate', 'walk in their steps', 'follow the unknown', 'Path', 'Journal', 'Settings'];
const MODES = [['wander', 'Wander', 'walk · talk · meditate'], ['honor', 'Honor', 'walk in their steps'], ['seek', 'Seek', 'follow the unknown']];
const ICON = {
  Path: '<svg viewBox="0 0 16 16"><circle cx="9" cy="2.5" r="1.7"/><path d="M8 5l-3 3 1 1 2-2v3l-2 4h1.6l1.6-3.4L11 14h1.6l-2-4.5V6.5l1.6 1.5 1-1z"/></svg>',
  Journal: '<svg viewBox="0 0 16 16"><path d="M2 3c2-1 4-1 6 1v10c-2-2-4-2-6-1zM14 3c-2-1-4-1-6 1v10c2-2 4-2 6-1z"/></svg>',
  Settings: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="2.4"/><path d="M8 1v2.2M8 12.8V15M1 8h2.2M12.8 8H15M3 3l1.6 1.6M11.4 11.4L13 13M3 13l1.6-1.6M11.4 4.6L13 3" stroke="currentColor" stroke-width="1.6"/></svg>'
};
export const tabBar = (active) => `<div class="ph-tabbar">${['Path', 'Journal', 'Settings'].map((t) => `<span${t === active ? ' class="is-on"' : ''}>${ICON[t]}${t}</span>`).join('')}</div>`;
export function home() {
  return '<div class="ph-logo">p</div><div class="ph-quote">Solvitur ambulando —<br>it is solved by walking</div><div class="ph-moon"></div>';
}
export function render({ walk }, params = []) {
  rejectParams(walk, 'start', params);
  const mode = MODES.find((m) => m[0] === walk.mode) || MODES[0];
  const tabs = MODES.map(([key, label]) => `<span${key === mode[0] ? ' class="is-on"' : ''}>${label.toUpperCase()}</span>`).join('');
  return home() + `<div class="ph-tabs">${tabs}</div><div class="ph-modesub">${htmlText(mode[2])}</div>`
    + `<div class="ph-go">${mode[1]}</div>${tabBar('Path')}`;
}
