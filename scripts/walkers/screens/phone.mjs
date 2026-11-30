const SIGNAL = '<svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor"><rect x="0" y="7" width="3" height="4" rx="1"/><rect x="4.5" y="5" width="3" height="6" rx="1"/><rect x="9" y="2.5" width="3" height="8.5" rx="1"/><rect x="13.5" y="0" width="3" height="11" rx="1"/></svg>';
export function phoneFrame(inner, { clock }) {
  return `<div class="s-phone" aria-hidden="true"><div class="ph-scr"><div class="ph-island"></div>`
    + `<div class="ph-sb"><span data-live="clock">${clock}</span><span class="ph-sb-ic">${SIGNAL}<span class="ph-bat"></span></span></div>`
    + inner + `<div class="ph-homebar"></div></div></div><!-- /s-phone -->`;
}
