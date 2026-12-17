import { htmlText } from '../../sunpath/escape.mjs';
import { rejectParams } from './params.mjs';
export const STRINGS = ['Done', 'Copy', 'Copied!', 'Share', 'Paste in your favorite AI', 'ChatGPT', 'Claude'];
export function render({ walk, prompt }, params = []) {
  rejectParams(walk, 'detail', params);
  return `<div class="ph-done">Done</div><div class="ph-pd"><pre class="ph-prompt">${htmlText(prompt)}</pre></div>`
    + `<div class="ph-pact"><div class="ph-two"><span class="ph-btn-p" data-live="copy-label">Copy</span><span class="ph-btn-q">Share</span></div>`
    + `<div class="ph-paste">Paste in your favorite AI</div><div class="ph-pills"><span>ChatGPT <i class="ph-ext" aria-hidden="true">↑</i></span><span class="is-hl">Claude <i class="ph-ext" aria-hidden="true">↑</i></span></div></div>`;
}
