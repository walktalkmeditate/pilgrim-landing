const RHYTHMS = [['Calm', '5 / 7', 'Long exhale for gentle relaxation'], ['Equal', '4 / 4', 'Balanced and simple'],
  ['Relaxing', '4-7-8', 'Deep relaxation with held breath'], ['Box', '4-4-4-4', 'Four equal phases for focus'],
  ['Coherent', '5 / 5', 'Heart rate variability training'], ['Deep calm', '3 / 6', 'Short inhale, slow release'],
  ['None', '—', 'Still focus point, open meditation']];
const OFF = ['Off', 'Meditate in silence'];
const BREEZE = ['Breeze', 'A gentle questioner who walks beside you'];
const NOT_DOWNLOADED = ['Drift', 'Dusk', 'Ember', 'River', 'Sage', 'Stone'];
const GUIDES = [OFF, BREEZE, ...NOT_DOWNLOADED.map((name) => [name, null])];

export const STRINGS = ['Done', '♪ Silence', 'Meditation Options', 'VOICE GUIDE', 'BREATH RHYTHM', 'Off', 'Meditate in silence',
  'Not downloaded', BREEZE[0], BREEZE[1], ...NOT_DOWNLOADED, ...RHYTHMS.flatMap(([name, label, description]) => [name, label, description])];

const slugOf = (name) => name.toLowerCase().replace(/ /g, '-');

function pick(walk, params, kind, list) {
  const found = params.filter((p) => p.startsWith(`${kind}:`));
  if (found.length > 1) throw new Error(`${walk.slug}: meditate has more than one ${kind}`);
  if (found.length === 0) return 0;
  const value = found[0].slice(kind.length + 1);
  const index = list.findIndex(([name]) => slugOf(name) === value);
  if (index < 0) throw new Error(`${walk.slug}: unknown meditate ${kind} variant "${found[0]}" (allowed: ${list.map(([name]) => slugOf(name)).join(', ')})`);
  return index;
}

function breathing(showCount) {
  return '<div class="ph-m"><div class="ph-orb"><i></i><u class="ph-mmore"><svg viewBox="0 0 16 4"><circle cx="2" cy="2" r="1.4"/><circle cx="8" cy="2" r="1.4"/><circle cx="14" cy="2" r="1.4"/></svg></u></div>'
    + (showCount ? '<div class="ph-mcount">0</div>' : '')
    + '<div class="ph-mtime">0:00</div><div class="ph-msound">♪ Silence</div>'
    + '<div class="ph-mdone">Done</div></div>';
}

const check = '<svg class="ph-tick" viewBox="0 0 12 12"><path d="M2 6.5l3 3 5-7"/></svg>';
const download = '<svg class="ph-tick ph-tick--dl" viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.6"/><path d="M6 3.6v3.8M4.2 5.8L6 7.6l1.8-1.8"/></svg>';
const mrow = (selected, title, subtitle, label = '') => {
  const missing = subtitle === null;
  return `<div class="ph-mrow${selected ? ' is-sel' : ''}${missing ? ' is-off' : ''}"><div><b>${title}${label ? `<em>${label}</em>` : ''}</b>`
    + `<span>${missing ? 'Not downloaded' : subtitle}</span></div>${selected ? check : missing ? download : ''}</div>`;
};

function optionsSheet(rhythm, guide, scrolled) {
  const guides = GUIDES.map(([name, tagline], i) => mrow(i === guide, name, tagline)).join('');
  const rhythms = RHYTHMS.map(([name, label, description], i) => mrow(i === rhythm, name, description, label)).join('');
  return '<div class="ph-osheet ph-osheet--large"><div class="ph-grab"></div><div class="ph-sheet-t">Meditation Options</div>'
    + `<div class="ph-mlist"><div class="ph-mscroll${scrolled ? ' is-scrolled' : ''}"><div class="ph-ocap">VOICE GUIDE</div>${guides}<div class="ph-mdiv"></div>`
    + `<div class="ph-ocap">BREATH RHYTHM</div>${rhythms}</div></div></div>`;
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
  if (GUIDES[guide][1] === null) throw new Error(`${walk.slug}: meditate voice "${GUIDES[guide][0]}" is not downloaded, so it cannot be selected`);
  const behind = `<div class="ph-dimmed">${breathing(RHYTHMS[rhythm][0] !== 'None')}</div><div class="ph-dim"></div>`;
  // The sheet shows the section the note names: the first of rhythm:/voice: decides,
  // so "rhythm:box voice:breeze" scrolls to BREATH RHYTHM and "voice:off rhythm:box" stays on VOICE GUIDE.
  return behind + optionsSheet(rhythm, guide, !!choices[0] && choices[0].startsWith('rhythm:'));
}
