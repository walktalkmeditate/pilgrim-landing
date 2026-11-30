import { WAYPOINT_MAX } from './options.mjs';
import { ICONS } from './custom.mjs';
import { TOGGLE_DEFAULTS, SOUND_DEFAULTS, SOUND_TABLES, APPEARANCE_MODES } from './settings.mjs';
import { RHYTHM_SLUGS } from './rhythms.mjs';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isText = (v) => typeof v === 'string' && v.trim() !== '';

function object(slug, path, value, allowed) {
  if (!isObject(value)) throw new Error(`${slug}: screens.json ${path} must be an object`);
  const unknown = Object.keys(value).filter((k) => !allowed.includes(k));
  if (unknown.length) throw new Error(`${slug}: screens.json ${path ? path + '.' : ''}${unknown[0]} is not a key (allowed: ${allowed.join(', ') || 'none'})`);
}

const SEARCH_RESULT = ['date', 'place', 'length', 'text'];

function validateSearch(slug, search) {
  if (!isObject(search)) throw new Error(`${slug}: screens.json search must be an object of query: [results]`);
  for (const [query, results] of Object.entries(search)) {
    if (!Array.isArray(results)) throw new Error(`${slug}: screens.json search.${query} must be an array of {${SEARCH_RESULT.join(', ')}}`);
    results.forEach((result, i) => {
      object(slug, `search.${query}[${i}]`, result, SEARCH_RESULT);
      for (const key of SEARCH_RESULT) if (!isText(result[key])) throw new Error(`${slug}: screens.json search.${query}[${i}].${key} must be a non-empty string`);
    });
  }
}

function validateOptions(slug, options) {
  object(slug, 'options', options, ['stones', 'waypoint']);
  if ('stones' in options && !(Number.isInteger(options.stones) && options.stones > 0)) {
    throw new Error(`${slug}: screens.json options.stones must be a positive whole number (got ${JSON.stringify(options.stones)})`);
  }
  if ('waypoint' in options && !(isText(options.waypoint) && options.waypoint.length <= WAYPOINT_MAX)) {
    throw new Error(`${slug}: screens.json options.waypoint must be a chip name or a note of ${WAYPOINT_MAX} characters or fewer (got ${JSON.stringify(options.waypoint)})`);
  }
}

function validateCustom(slug, custom) {
  object(slug, 'custom', custom, ['title', 'instruction', 'icon']);
  for (const key of ['title', 'instruction']) if (!isText(custom[key])) throw new Error(`${slug}: screens.json custom.${key} must be a non-empty string`);
  if ('icon' in custom && !(typeof custom.icon === 'string' && Object.hasOwn(ICONS, custom.icon))) {
    throw new Error(`${slug}: screens.json custom.icon "${custom.icon}" is not one of the app's icons (allowed: ${Object.keys(ICONS).join(', ')})`);
  }
}

function validateSettings(slug, settings) {
  object(slug, 'settings', settings, [...Object.keys(TOGGLE_DEFAULTS), ...Object.keys(SOUND_DEFAULTS), 'recordings', 'recordingsMB', 'appearance', 'breathRhythm']);
  if ('breathRhythm' in settings && !RHYTHM_SLUGS.includes(settings.breathRhythm)) throw new Error(`${slug}: screens.json settings.breathRhythm "${settings.breathRhythm}" is not a rhythm (allowed: ${RHYTHM_SLUGS.join(', ')})`);
  if ('appearance' in settings && !APPEARANCE_MODES.includes(settings.appearance)) throw new Error(`${slug}: screens.json settings.appearance "${settings.appearance}" is not a mode (allowed: ${APPEARANCE_MODES.join(', ')})`);
  for (const [key, value] of Object.entries(settings)) {
    const path = `settings.${key}`;
    if (key in TOGGLE_DEFAULTS && typeof value !== 'boolean') throw new Error(`${slug}: screens.json ${path} must be true or false`);
    if (key in SOUND_DEFAULTS && !(typeof value === 'string' && Object.hasOwn(SOUND_TABLES[key][1], value))) {
      throw new Error(`${slug}: screens.json ${path} "${value}" is not a ${SOUND_TABLES[key][0]} (allowed: ${Object.keys(SOUND_TABLES[key][1]).join(', ')})`);
    }
    if (key === 'recordings' && !(Number.isInteger(value) && value >= 0)) throw new Error(`${slug}: screens.json ${path} must be a whole number, 0 or more`);
    if (key === 'recordingsMB' && !(typeof value === 'number' && Number.isFinite(value) && value > 0)) throw new Error(`${slug}: screens.json ${path} must be a positive number`);
  }
}

function validateHonor(slug, honor) {
  object(slug, 'honor', honor, ['after', 'replies', 'voices', 'prose']);
  if ('after' in honor && !isText(honor.prose)) throw new Error(`${slug}: screens.json honor.prose must quote the chapter line that gives honor.after`);
  if ('after' in honor && !Number.isInteger(honor.after)) throw new Error(`${slug}: screens.json honor.after must be a whole number of minutes, negative when they arrived first (got ${JSON.stringify(honor.after)})`);
  for (const key of ['replies', 'voices']) {
    if (key in honor && !(Number.isInteger(honor[key]) && honor[key] > 0)) throw new Error(`${slug}: screens.json honor.${key} must be a positive whole number (got ${JSON.stringify(honor[key])})`);
  }
}

function validateHome(slug, home) {
  object(slug, 'home', home, ['clock', 'prose']);
  if (!(typeof home.clock === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(home.clock))) throw new Error(`${slug}: screens.json home.clock must be a 24-hour HH:MM time (got ${JSON.stringify(home.clock)})`);
  if (!isText(home.prose)) throw new Error(`${slug}: screens.json home.prose must quote the Home prose that gives the time`);
}

const CHECKS = { home: validateHome, honor: validateHonor, search: validateSearch, options: validateOptions, custom: validateCustom, settings: validateSettings };

export function validateScreens(slug, screens) {
  object(slug, '', screens ?? {}, Object.keys(CHECKS));
  for (const [id, value] of Object.entries(screens ?? {})) CHECKS[id](slug, value);
}
