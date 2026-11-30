const RHYTHMS = [['Calm', '5 / 7', 'Long exhale for gentle relaxation'], ['Equal', '4 / 4', 'Balanced and simple'],
  ['Relaxing', '4-7-8', 'Deep relaxation with held breath'], ['Box', '4-4-4-4', 'Four equal phases for focus'],
  ['Coherent', '5 / 5', 'Heart rate variability training'], ['Deep calm', '3 / 6', 'Short inhale, slow release'],
  ['None', '—', 'Still focus point, open meditation']];
const GUIDES = [['Off', 'Meditate in silence'], ['Breeze', 'A gentle questioner who walks beside you.']];

export const STRINGS = ['Done', '♪ Silence', 'Meditation Options', 'VOICE GUIDE', 'BREATH RHYTHM', 'Off', 'Meditate in silence',
  'Breeze', 'A gentle questioner who walks beside you.', ...RHYTHMS.flatMap(([name, label, description]) => [name, label, description])];

const slugOf = (name) => name.toLowerCase().replace(/ /g, '-');

function pick(walk, params, kind, list) {
  const found = params.filter((p) => p.startsWith(`${kind}:`));
  if (found.length > 1) throw new Error(`${walk.slug}: meditate has more than one ${kind}`);
  if (found.length === 0) return 0;
  const value = found[0].slice(kind.length + 1);
  const index = list.findIndex(([name]) => slugOf(name) === value);
  if (index < 0) throw new Error(`${walk.slug}: unknown meditate ${kind} variant "${found[0]}"`);
  return index;
}

function breathing(showCount) {
  return '<div class="ph-m"><div class="ph-orb"><i></i></div>'
    + (showCount ? '<div class="ph-mcount">0</div>' : '')
    + '<div class="ph-mtime">0:00</div><div class="ph-msound">♪ Silence</div>'
    + '<div class="ph-mdone">Done</div></div>';
}

const check = '<svg class="ph-tick" viewBox="0 0 12 12"><path d="M2 6.5l3 3 5-7"/></svg>';
const mrow = (selected, title, subtitle, label = '') => `<div class="ph-mrow${selected ? ' is-sel' : ''}"><div><b>${title}${label ? `<em>${label}</em>` : ''}</b>`
  + `<span>${subtitle}</span></div>${selected ? check : ''}</div>`;

function optionsSheet(rhythm, guide) {
  const guides = GUIDES.map(([name, tagline], i) => mrow(i === guide, name, tagline)).join('');
  const rhythms = RHYTHMS.map(([name, label, description], i) => mrow(i === rhythm, name, description, label)).join('');
  return '<div class="ph-osheet ph-osheet--large"><div class="ph-grab"></div><div class="ph-sheet-t">Meditation Options</div>'
    + `<div class="ph-ocap">VOICE GUIDE</div>${guides}<div class="ph-mdiv"></div><div class="ph-ocap">BREATH RHYTHM</div>${rhythms}</div>`;
}

export function render({ walk }, params = []) {
  const isOptions = params[0] === 'options';
  const choices = isOptions ? params.slice(1) : params;
  const strays = choices.filter((p) => !p.startsWith('rhythm:') && !p.startsWith('voice:'));
  if (strays.length || (!isOptions && choices.length)) {
    throw new Error(`${walk.slug}: unknown meditate variant "${params.join(' ')}"${isOptions ? '' : ' (rhythm: and voice: need options first)'}`);
  }
  if (!isOptions) return breathing(true);
  const rhythm = pick(walk, choices, 'rhythm', RHYTHMS);
  const guide = pick(walk, choices, 'voice', GUIDES);
  const behind = `<div class="ph-dimmed">${breathing(RHYTHMS[rhythm][0] !== 'None')}</div><div class="ph-dim"></div>`;
  return behind + optionsSheet(rhythm, guide);
}
