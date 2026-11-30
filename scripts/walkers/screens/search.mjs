import { htmlText } from '../../sunpath/escape.mjs';
export const STRINGS = ['Recordings'];
export function render({ screens }, [query]) {
  const results = ((screens.search || {})[query]);
  if (!results) throw new Error(`screens.json has no search results for "${query}"`);
  const escaped = htmlText(query).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const before = /^\w/.test(escaped) ? '(?<!\\w)' : '';
  const after = /\w$/.test(escaped) ? '(?!\\w)' : '';
  const mark = (t) => htmlText(t).replace(new RegExp(`${before}(${escaped})${after}`, 'gi'), '<mark>$1</mark>');
  return `<div class="ph-navtitle">Recordings</div><div class="ph-search">${htmlText(query)}<span class="ph-caret"></span></div>`
    + results.map((r, i) => `<div class="ph-res" style="top:${156 + i * 86}px"><div class="ph-res-d"><span>${htmlText(r.date)} · ${htmlText(r.place)}</span><span>${htmlText(r.length)}</span></div><div class="ph-res-t">${mark(r.text)}</div></div>`).join('');
}
