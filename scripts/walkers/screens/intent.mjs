import { htmlAttr } from '../../sunpath/escape.mjs';
import { home } from './start.mjs';
import { rejectParams } from './params.mjs';
export const STRINGS = ['Set Your Intention', 'Voice', 'Cancel', 'Set'];
export function render({ walk }, params = []) {
  rejectParams(walk, 'intent', params);
  if (!walk.intention) throw new Error(`${walk.slug}: the intent screen needs walk.intention`);
  return `<div class="ph-dimmed">${home()}</div><div class="ph-dim"></div>`
    + `<div class="ph-sheet"><div class="ph-grab"></div><div class="ph-sheet-t">Set Your Intention</div>`
    + `<div class="ph-field" data-intent="${htmlAttr(walk.intention)}"><span data-live="intent-text"></span><span class="ph-caret"></span></div>`
    + `<div class="ph-field-m"><span>Voice</span><span data-live="intent-count">0/140</span></div>`
    + `<div class="ph-sheet-b"><span class="ph-btn-q">Cancel</span><span class="ph-btn-p">Set</span></div></div>`;
}
