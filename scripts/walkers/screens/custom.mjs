import { htmlText } from '../../sunpath/escape.mjs';

export const STRINGS = ['New Prompt Style', 'Edit Prompt Style', 'Cancel', 'Save', 'Title', 'e.g., Letter to Future Self', 'Icon', 'Instruction',
  'Tell the AI what to do with your walking thoughts...', ' of '];

const MAX_STYLES = 3;
const DEFAULT_ICON = 'pencil.line';

const ICONS = {
  'pencil.line': '<path d="M12.5 3.5l4 4-8 8-4.5.5.5-4.5zM3 17.5h14"/>',
  'text.quote': '<path d="M3 5h14M3 9h14M3 13h8M14 13c0 2-1 3-2.5 3.5"/>',
  'envelope.fill': '<path d="M2.5 5h15v10h-15zM2.5 5l7.5 5.5L17.5 5"/>',
  'lightbulb.fill': '<path d="M7 14c0-1-2-2-2-5a5 5 0 0 1 10 0c0 3-2 4-2 5zM8 17h4"/>',
  'flame.fill': '<path d="M10 2c.6 3 4.5 4.8 4.5 9a4.5 4.5 0 0 1-9 0c0-1.5.8-2.5 1.5-3.4.3 1.2.7 1.7 1.2 1.9C8 7 8.8 4.5 10 2z"/>',
  'leaf.fill': '<path d="M4 16C4 8 9 4 16 4c0 7-4 12-12 12zM4 16l7-7"/>',
  wind: '<path d="M3 8h9a2.5 2.5 0 1 0-2.5-2.5M3 12h12a2.5 2.5 0 1 1-2.5 2.5M3 10h5"/>',
  'drop.fill': '<path d="M10 2.5c3 4 5 6.5 5 9a5 5 0 0 1-10 0c0-2.5 2-5 5-9z"/>',
  'sun.max.fill': '<circle cx="10" cy="10" r="3.5"/><path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4"/>',
  'moon.fill': '<path d="M15.5 12.5A6.5 6.5 0 0 1 7.5 4.5a6.5 6.5 0 1 0 8 8z"/>',
  'star.fill': '<path d="M10 2.5l2.3 4.8 5.2.7-3.8 3.7.9 5.2L10 14.4l-4.6 2.5.9-5.2L2.5 8l5.2-.7z"/>',
  sparkles: '<path d="M10 3l1.6 5.4L17 10l-5.4 1.6L10 17l-1.6-5.4L3 10l5.4-1.6z"/>',
  'figure.walk': '<circle cx="11" cy="3.5" r="1.5"/><path d="M10 7l-2.5 4 3 2.5L9 18M10 7l3 3 2.5.5M7.5 11L5 12"/>',
  'mountain.2.fill': '<path d="M1.5 16l5.5-9.5L10.5 12 13 8l5.5 8z"/>',
  'water.waves': '<path d="M2 7c2-2 3-2 5 0s3 2 5 0 3-2 5 0M2 11c2-2 3-2 5 0s3 2 5 0 3-2 5 0M2 15c2-2 3-2 5 0s3 2 5 0 3-2 5 0"/>',
  'bird.fill': '<path d="M3 13c3 0 5-2 6-5 1.5-3 5-3.5 7-1.5l1.5 1-2 .8c0 5-4 8.2-9 8.2zM13 8.5v.01"/>',
  'hands.clap.fill': '<path d="M6 10.5l3.5-4 4 2.5-2 5.5-4 2zM4 9l2-2M14.5 4l1.2-1.5M16 6.5l2-.5"/>',
  'brain.head.profile': '<path d="M5 16V13a5.5 5.5 0 1 1 9.8-3.4L16.5 12H15v3h-3v1zM9 8.5c1-1 2.5-.5 2.5 1"/>',
  'book.fill': '<path d="M3 4.5C5.5 3.5 8 3.8 10 5.5c2-1.7 4.5-2 7-1v11c-2.5-1-5-.7-7 1-2-1.7-4.5-2-7-1zM10 5.5V16.5"/>',
  'music.note': '<path d="M7.5 15V4.5l8-1.5v10.5M7.5 15a2 2 0 1 1-2-2 2 2 0 0 1 2 2zM15.5 13.5a2 2 0 1 1-2-2 2 2 0 0 1 2 2z"/>'
};

const fail = (walk, message) => { throw new Error(`${walk.slug}: ${message}`); };

function parseParams(walk, params) {
  const [first, ...rest] = params;
  const filled = first === 'filled';
  const keyed = filled ? rest : params;
  const opts = { filled, styles: filled ? 1 : 0 };
  const lowest = filled ? 1 : 0;
  const highest = filled ? MAX_STYLES : MAX_STYLES - 1;
  let seen = false;
  for (const p of keyed) {
    const [key, ...value] = p.split(':');
    const v = value.join(':');
    if (key !== 'styles') fail(walk, `unknown custom variant "${params.join(' ')}" (param "${p}")`);
    if (seen) fail(walk, `custom param "${p}" is not valid (given twice)`);
    if (!/^\d$/.test(v) || Number(v) < lowest || Number(v) > highest) fail(walk, `custom param "${p}" must be a whole number from ${lowest} to ${highest} (styles already saved${filled ? ', this one included' : ''})`);
    opts.styles = Number(v);
    seen = true;
  }
  return opts;
}

function savedStyle(walk, screens) {
  const style = screens?.custom;
  if (!style) fail(walk, 'custom filled needs a "custom" entry in screens.json: {"custom": {"title": "…", "instruction": "…"}}');
  for (const key of ['title', 'instruction']) if (typeof style[key] !== 'string' || !style[key].trim()) fail(walk, `custom filled needs a non-empty "${key}" in screens.json "custom"`);
  if (style.icon !== undefined && !(style.icon in ICONS)) fail(walk, `custom filled icon "${style.icon}" is not one of the app's icons`);
  return { title: style.title.trim(), instruction: style.instruction.trim(), icon: style.icon || DEFAULT_ICON };
}

const iconGrid = (selected) => Object.entries(ICONS).map(([name, paths]) => `<div class="ph-ibtn${name === selected ? ' is-sel' : ''}"><svg viewBox="0 0 20 20">${paths}</svg></div>`).join('');

export function render({ walk, screens }, params = []) {
  const opts = parseParams(walk, params);
  const style = opts.filled ? savedStyle(walk, screens) : { title: '', instruction: '', icon: DEFAULT_ICON };
  const count = opts.styles + (opts.filled ? 0 : 1);
  const title = style.title ? `<span>${htmlText(style.title)}</span>` : '<span class="ph-ph">e.g., Letter to Future Self</span>';
  const instruction = style.instruction ? `<span>${htmlText(style.instruction)}</span>` : '<span class="ph-ph">Tell the AI what to do with your walking thoughts...</span>';
  return `<div class="ph-hdr">${opts.filled ? 'Edit' : 'New'} Prompt Style</div><div class="ph-cancel">Cancel</div><div class="ph-save${opts.filled ? '' : ' is-off'}">Save</div>`
    + '<div class="ph-sum ph-sum--top"><div class="ph-sv">'
    + `<div class="ph-ch">Title</div><div class="ph-field">${title}</div>`
    + `<div class="ph-ch">Icon</div><div class="ph-igrid">${iconGrid(style.icon)}</div>`
    + `<div class="ph-ch">Instruction</div><div class="ph-field ph-field--tall">${instruction}</div>`
    + `<div class="ph-notecount">${count} of ${MAX_STYLES}</div></div></div>`;
}
