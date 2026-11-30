import { htmlAttr, htmlText } from '../sunpath/escape.mjs';

const ALLOWED = new Set(['portrait', 'moment', 'note', 'cross', 'sound', 'p', 'em', 'q']);
const SECTIONS = new Set(['portrait', 'moment']);
const MARGINS = new Set(['note', 'cross', 'sound']);
const TAG_ATTRS = {
  moment: ['at'], note: ['path', 'android', 'screen'], cross: ['to'], sound: ['id', 'kind'],
  portrait: [], p: [], em: [], q: [],
};
const AT = /^(Before|Home|\d{1,2}:\d{2}(:\d{2})?)$/;
const SLUG = /^[a-z0-9-]+$/;
const CDN = 'https://cdn.pilgrimapp.org/audio';
const SOUND_URL = {
  whisper: (id) => `${CDN}/whisper/whisper-${id}.aac`,
  bell: (id) => `${CDN}/bell/${id}.aac`,
  soundscape: (id) => `${CDN}/soundscape/${id}.aac`,
};

const lineAt = (src, index) => src.slice(0, index).split('\n').length;
const near = (src, index) => JSON.stringify(src.slice(index, index + 40));

const ATTR = /\s*(\w+)="([^"]*)"/y;
const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"' };
const decodeAttr = (value) => value.replace(/&(?:amp|lt|gt|quot);/g, (e) => ENTITIES[e]);

function parseAttrs(raw) {
  const attrs = {};
  let pos = 0;
  ATTR.lastIndex = 0;
  for (let m; (m = ATTR.exec(raw)); pos = ATTR.lastIndex) attrs[m[1]] = decodeAttr(m[2]);
  const rest = raw.slice(pos).trim();
  return { attrs, rest };
}

export function renderChapterBody(sourceHtml, walk) {
  const src = String(sourceHtml);
  const fail = (msg, index) => { throw new Error(`${msg} (line ${lineAt(src, index)})`); };
  const need = (attrs, name, tag, index) => {
    if (!attrs[name]) fail(`<${tag}> needs ${name}=""`, index);
    return attrs[name];
  };

  const root = { tag: null, html: '' };
  const stack = [root];
  const notes = [];
  const crosses = [];
  const sounds = [];
  const sections = [];
  let words = 0;

  const top = () => stack[stack.length - 1];
  const inMargin = () => stack.some((f) => MARGINS.has(f.tag));
  const addText = (text, index) => {
    if (!text) return;
    const stray = text.search(/<\/?[a-zA-Z]/);
    if (stray !== -1) fail(`unparseable tag near: ${near(src, index + stray)}`, index + stray);
    const frame = top();
    if (frame === root) {
      if (text.trim()) fail(`text outside a <portrait> or <moment> near: ${near(src, index)}`, index);
      return;
    }
    if (SECTIONS.has(frame.tag) && text.trim()) fail(`text must sit inside a <p> near: ${near(src, index)}`, index);
    frame.html += text;
    if (!inMargin() && !SECTIONS.has(frame.tag)) words += (text.match(/\S+/g) || []).length;
  };

  const open = (tag, attrs, index) => {
    const parent = top().tag;
    if (SECTIONS.has(tag) && parent !== null) fail(`<${tag}> must be at the top level`, index);
    if (MARGINS.has(tag) && !SECTIONS.has(parent)) fail(`<${tag}> must sit directly inside a <portrait> or <moment>`, index);
    if ((tag === 'p') && !SECTIONS.has(parent)) fail('<p> must sit directly inside a <portrait> or <moment>', index);
    if ((tag === 'em' || tag === 'q') && parent === null) fail(`<${tag}> must sit inside a paragraph`, index);
    if (tag === 'moment' && !AT.test(attrs.at || '')) fail(`bad clock at="${attrs.at ?? ''}" (use Before, Home, M:SS or H:MM:SS)`, index);
    if (tag === 'cross' && !SLUG.test(attrs.to || '')) fail(`<cross> needs a to="slug" (got to="${attrs.to ?? ''}")`, index);
    if (tag === 'sound') {
      if (!SOUND_URL[attrs.kind]) fail(`unknown sound kind="${attrs.kind ?? ''}" (whisper, bell or soundscape)`, index);
      if (!/^[\w-]+$/.test(attrs.id || '')) fail(`<sound> needs an id (got id="${attrs.id ?? ''}")`, index);
    }
    if (tag === 'note') need(attrs, 'path', 'note', index);
    stack.push({ tag, attrs, html: '', index, blocks: SECTIONS.has(tag) ? [] : undefined });
  };

  const close = (tag, index) => {
    const frame = top();
    if (frame.tag !== tag) fail(`</${tag}> closes ${frame.tag ? `<${frame.tag}>` : 'nothing'}`, index);
    stack.pop();
    const { attrs, html } = frame;
    const parent = top();
    let out;
    if (tag === 'portrait') out = `<section class="w-portrait">${html}</section>`;
    else if (tag === 'moment') out = `<section class="w-moment"><h2 class="w-clock">${htmlText(attrs.at)}</h2>${html}</section>`;
    else if (tag === 'note') {
      const android = attrs.android || '';
      notes.push({ path: attrs.path, android });
      out = `<aside class="w-note" aria-label="In the app"><p class="w-note-path">${htmlText(attrs.path)}</p><p>${html}</p>`
        + (android ? `<p class="w-note-android">On Android: ${htmlText(android)}</p>` : '')
        + '</aside>';
    } else if (tag === 'cross') {
      crosses.push(attrs.to);
      out = `<aside class="w-note w-note--cross"><p><a href="/walkers/${htmlAttr(attrs.to)}">${html}</a></p></aside>`;
    } else if (tag === 'sound') {
      sounds.push({ kind: attrs.kind, id: attrs.id });
      out = `<button type="button" class="w-sound" data-src="${htmlAttr(SOUND_URL[attrs.kind](attrs.id))}" data-walker="${htmlAttr(walk.slug)}" hidden>${html}</button>`;
    } else out = `<${tag}>${html}</${tag}>`;
    if (SECTIONS.has(parent.tag) && (tag === 'p' || MARGINS.has(tag))) {
      parent.blocks.push({
        kind: tag,
        html: out,
        words: tag === 'p' ? (html.replace(/<[^>]+>/g, ' ').match(/\S+/g) || []).length : 0,
        screen: tag === 'note' ? (attrs.screen || null) : null
      });
    }
    if (SECTIONS.has(tag)) sections.push({ kind: tag, at: tag === 'moment' ? attrs.at : null, blocks: frame.blocks });
    parent.html += out;
  };

  const tagRe = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;
  let last = 0;
  for (const m of src.matchAll(tagRe)) {
    addText(src.slice(last, m.index), last);
    last = m.index + m[0].length;
    const [, closing, rawName, rawAttrs] = m;
    const name = rawName.toLowerCase();
    if (!ALLOWED.has(name)) fail(`unknown tag <${rawName}> near: ${near(src, m.index)}`, m.index);
    if (closing) close(name, m.index);
    else {
      const { attrs, rest } = parseAttrs(rawAttrs);
      for (const a of Object.keys(attrs)) {
        if (!TAG_ATTRS[name].includes(a)) fail(`<${name}> has unknown attribute ${a}="" (allowed: ${TAG_ATTRS[name].join(', ') || 'none'})`, m.index);
      }
      if (rest) fail(`<${name}> has attributes that are not name="value": ${JSON.stringify(rest.slice(0, 40))}`, m.index);
      open(name, attrs, m.index);
    }
  }
  addText(src.slice(last), last);

  if (stack.length > 1) {
    const frame = top();
    fail(`unclosed <${frame.tag}>`, frame.index);
  }
  return { html: root.html, words, notes, crosses, sounds, sections };
}
