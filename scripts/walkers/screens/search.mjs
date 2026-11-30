import { htmlText } from '../../sunpath/escape.mjs';
import { fail } from './params.mjs';
export const STRINGS = ['Recordings'];
export function render({ walk, screens }, params = []) {
  if (params.length !== 1) fail(walk, `search needs exactly one param, the query (got ${params.length ? '"' + params.join(' ') + '"' : 'none'})`);
  const [query] = params;
  const results = Object.hasOwn(screens.search || {}, query) ? screens.search[query] : null;
  if (!results) fail(walk, `screens.json has no search results for "${query}" (has: ${Object.keys(screens.search || {}).join(', ') || 'none'})`);
  const escaped = htmlText(query).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const before = /^\w/.test(escaped) ? '(?<!\\w)' : '';
  const after = /\w$/.test(escaped) ? '(?!\\w)' : '';
  const mark = (t) => htmlText(t).replace(new RegExp(`${before}(${escaped})${after}`, 'gi'), '<mark>$1</mark>');
  return `<div class="ph-navtitle">Recordings</div><div class="ph-search">${htmlText(query)}<span class="ph-caret"></span></div>`
    + results.map((r, i) => `<div class="ph-res" style="top:${156 + i * 86}px"><div class="ph-res-d"><span>${htmlText(r.date)} · ${htmlText(r.place)}</span><span>${htmlText(r.length)}</span></div><div class="ph-res-t">${mark(r.text)}</div></div>`).join('');
}
