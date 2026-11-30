import { FEATURES } from './features.mjs';

const KEYS = ['slug','name','pronoun','chapter','sentence','seoTitle','description','firstLine','place','locale','start','light','mode',
  'intention','distance','ascent','steps','durations','weather','celestial','seek','honor','photos','narrativeArc',
  'recentWalks','threadsDossier','directives','route','recordings','meditations','waypoints',
  'whispers','cairn','mark','sounds','prompt','tomorrow','features','crossings','care'];
const ENERGIES = ['presence','lightness','wonder','gratitude','compassion','courage','stillness','play'];
const RHYTHMS = ['calm','equal','relaxing','box','coherent','deepCalm','none'];
const GUIDES = [null,'Breeze','Drift','Dusk','Ember','River','Sage','Stone'];
const STYLES = ['contemplative','reflective','creative','gratitude','philosophical','journaling'];
const LIGHTS = ['dawn','day','golden','dusk','night'];
const MODES = ['wander','honor','seek'];
const PRONOUNS = ['she','he','they'];
const LOCALES = ['en-US','en-GB'];
const CONDITIONS = ['clear','partlyCloudy','overcast','lightRain','heavyRain','thunderstorm','snow','fog','wind','haze'];
const MARKS = ['transformative','peaceful','extraordinary'];
const SOUND_KINDS = ['whisper','bell','soundscape'];
const CELESTIAL_KEYS = ['system','positions','planetaryHour','dominantElement','seasonalMarker'];
const THREADS_HEADER = '**Thought threads (on-device linguistic analysis):**';
const FEATURE_IDS = new Set(FEATURES.map((f) => f.id));
export const NUMBERS = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve',
  'thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isInt = (v) => Number.isInteger(v);
const isStr = (v) => typeof v === 'string' && v.trim() !== '';
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function haversineMeters(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371008.8 * Math.asin(Math.sqrt(h));
}

function validZone(timeZone) {
  try { new Intl.DateTimeFormat('en-US', { timeZone }); return true; } catch { return false; }
}

function wallClock(iso, timeZone) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;
}

function offsetAt(iso, timeZone) {
  const asUtc = Date.parse(wallClock(iso, timeZone) + 'Z');
  const minutes = Math.round((asUtc - Math.floor(new Date(iso).getTime() / 1000) * 1000) / 60000);
  if (minutes === 0) return 'Z';
  const abs = Math.abs(minutes);
  return `${minutes < 0 ? '-' : '+'}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
}

export function validateWalk(w) {
  const e = [];
  if (!isObj(w)) return ['?: walk must be an object'];
  const s = w.slug ? w.slug : '?';
  const err = (field, msg) => e.push(`${s}: ${field} ${msg}`);
  for (const k of Object.keys(w)) if (!KEYS.includes(k)) err('', `unknown key "${k}"`);
  for (const k of KEYS) if (!(k in w)) err(k, 'is missing');

  if (!(typeof w.slug === 'string' && /^[a-z]+$/.test(w.slug))) err('slug', 'must match /^[a-z]+$/');
  if (!(isInt(w.chapter) && w.chapter >= 1 && w.chapter <= 12)) err('chapter', 'must be an integer 1-12');
  if (!PRONOUNS.includes(w.pronoun)) err('pronoun', `must be one of ${PRONOUNS.join(' | ')}`);
  for (const k of ['name', 'sentence', 'seoTitle', 'description', 'firstLine']) {
    if (!isStr(w[k])) err(k, 'must be a non-empty string');
  }

  const startOk = typeof w.start === 'string'
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(w.start)
    && !Number.isNaN(new Date(w.start).getTime());
  if (!startOk) err('start', 'must be ISO 8601 with an offset');
  else if (isStr(w.place && w.place.timeZone) && validZone(w.place.timeZone)) {
    const authored = w.start.slice(0, 19);
    const actual = wallClock(w.start, w.place.timeZone);
    if (actual !== authored) {
      err('start', `says ${authored} but that instant is ${actual} in ${w.place.timeZone}; the offset there is ${offsetAt(w.start, w.place.timeZone)}`);
    }
  }

  const route = Array.isArray(w.route) ? w.route : [];
  if (!isObj(w.place)) err('place', 'must be an object');
  else {
    for (const k of ['name', 'landmark']) if (!isStr(w.place[k])) err(`place.${k}`, 'must be a non-empty string');
    if (!(isNum(w.place.lat) && Math.abs(w.place.lat) <= 90)) err('place.lat', 'must be a number -90..90');
    if (!(isNum(w.place.lon) && Math.abs(w.place.lon) <= 180)) err('place.lon', 'must be a number -180..180');
    if (!(isStr(w.place.timeZone) && validZone(w.place.timeZone))) err('place.timeZone', 'must be an IANA zone Intl.DateTimeFormat accepts');
    if ('endLandmark' in w.place && !isStr(w.place.endLandmark)) err('place.endLandmark', 'must be a non-empty string');
    const first = route[0], last = route[route.length - 1];
    if (first && last && isNum(first.lat) && isNum(first.lon) && isNum(last.lat) && isNum(last.lon)
      && haversineMeters(first, last) > 500 && !isStr(w.place.endLandmark)) {
      err('place.endLandmark', 'is required when the route ends more than 500 m from where it starts');
    }
  }

  if (!LOCALES.includes(w.locale)) err('locale', `must be one of ${LOCALES.join(' | ')}`);
  if (!LIGHTS.includes(w.light)) err('light', `must be one of ${LIGHTS.join(' | ')}`);
  if (!MODES.includes(w.mode)) err('mode', `must be one of ${MODES.join(' | ')}`);
  if (w.mode === 'seek' && !isStr(w.intention)) err('intention', 'is required when mode is seek');
  else if (w.intention !== null && w.intention !== undefined && typeof w.intention !== 'string') err('intention', 'must be a string or null');

  for (const k of ['distance', 'ascent', 'steps']) if (!(isNum(w[k]) && w[k] >= 0)) err(k, 'must be a number ≥ 0');

  let active = 0;
  if (!isObj(w.durations)) err('durations', 'must be an object');
  else {
    for (const k of ['walk', 'talk', 'meditate']) {
      if (!(isInt(w.durations[k]) && w.durations[k] >= 0)) err(`durations.${k}`, 'must be an integer ≥ 0 (seconds)');
      else active += w.durations[k];
    }
  }

  if (!isObj(w.weather)) err('weather', 'must be an object');
  else {
    if (!CONDITIONS.includes(w.weather.condition)) err('weather.condition', `must be one of ${CONDITIONS.join(' | ')}`);
    if (!isNum(w.weather.tempC)) err('weather.tempC', 'must be a number');
    if ('humidity' in w.weather && !(isNum(w.weather.humidity) && w.weather.humidity >= 0 && w.weather.humidity <= 1)) err('weather.humidity', 'must be a number 0..1');
    if ('windMps' in w.weather && !(isNum(w.weather.windMps) && w.weather.windMps >= 0)) err('weather.windMps', 'must be a number ≥ 0');
  }

  if (w.celestial !== null) {
    if (!isObj(w.celestial)) err('celestial', 'must be null or an object');
    else for (const k of CELESTIAL_KEYS) if (!(k in w.celestial)) err(`celestial.${k}`, 'is missing');
  }

  if (w.mode === 'seek' && !w.seek) err('seek', 'is required when mode is seek');
  if (w.seek !== null) {
    if (!isObj(w.seek) || !Array.isArray(w.seek.arrivals) || !w.seek.arrivals.every((a) => isNum(a) && a >= 0)) {
      err('seek.arrivals', 'must be an array of seconds from start');
    }
  }
  if (w.mode === 'honor' && !w.honor) err('honor', 'is required when mode is honor');
  if (w.honor !== null) {
    if (!isObj(w.honor)) err('honor', 'must be null or an object');
    else {
      // A shared walk has no route or stage (routeName null); a pilgrimage stage
      // has both; either may be untitled.
      for (const k of ['wayTitle', 'routeName', 'stageLabel']) {
        if (w.honor[k] !== null && typeof w.honor[k] !== 'string') err(`honor.${k}`, 'must be a string or null');
      }
      if (w.honor.stageLabel !== null && w.honor.routeName === null) err('honor.stageLabel', 'needs a routeName (stages belong to a pilgrimage route)');
      if (typeof w.honor.arrived !== 'boolean') err('honor.arrived', 'must be a boolean');
    }
  }

  if (!Array.isArray(w.photos)) err('photos', 'must be an array');
  else if (w.photos.length > 0) {
    if (!w.photos.every(isObj)) err('photos', 'entries must be objects');
    if (!isObj(w.narrativeArc)) err('narrativeArc', 'is required when photos are present');
  }
  if (w.narrativeArc !== null) {
    const a = w.narrativeArc;
    if (!isObj(a)) err('narrativeArc', 'must be null or an object (the shape prompt.mjs reads)');
    else {
      if (!isStr(a.attentionArc)) err('narrativeArc.attentionArc', 'must be a string');
      if (!isStr(a.solitude)) err('narrativeArc.solitude', 'must be a string');
      if (!Array.isArray(a.recurringTheme)) err('narrativeArc.recurringTheme', 'must be an array');
      if (!Array.isArray(a.dominantColors)) err('narrativeArc.dominantColors', 'must be an array');
    }
  }

  if (!Array.isArray(w.recentWalks)) err('recentWalks', 'must be an array');
  else {
    if (w.recentWalks.length > 3) err('recentWalks', 'must have at most 3 entries');
    w.recentWalks.forEach((r, i) => {
      for (const k of ['date', 'weatherCondition', 'preview']) if (!isStr(r && r[k])) err(`recentWalks[${i}].${k}`, 'must be a non-empty string');
    });
  }

  if (w.threadsDossier !== null && !(typeof w.threadsDossier === 'string' && w.threadsDossier.startsWith(THREADS_HEADER))) {
    err('threadsDossier', `must be null or a string beginning ${THREADS_HEADER}`);
  }
  if (w.directives !== null) {
    if (!Array.isArray(w.directives) || !w.directives.every(isStr)) err('directives', 'must be null or an array of strings');
    else if (w.directives.length > 4) err('directives', 'must have at most 4 items');
  }

  route.forEach((p, i) => {
    if (!(isObj(p) && isNum(p.lat) && p.lat >= -90 && p.lat <= 90)) err(`route[${i}].lat`, 'must be a number -90..90');
    if (!(isObj(p) && isNum(p.lon) && p.lon >= -180 && p.lon <= 180)) err(`route[${i}].lon`, 'must be a number -180..180');
    if (!(isObj(p) && isNum(p.alt))) err(`route[${i}].alt`, 'must be a number');
  });
  if (!Array.isArray(w.route) || w.route.length < 8) err('route', 'must have at least 8 points');

  const beforeEnd = (field, at) => {
    if (!(isNum(at) && at >= 0 && at < active)) err(field, `must be ≥ 0 and < the active duration (${active} s)`);
  };

  if (!Array.isArray(w.recordings)) err('recordings', 'must be an array');
  else w.recordings.forEach((r, i) => {
    beforeEnd(`recordings[${i}].at`, r && r.at);
    if (!(r && isNum(r.seconds) && r.seconds > 0)) err(`recordings[${i}].seconds`, 'must be > 0');
    if (!isStr(r && r.text)) err(`recordings[${i}].text`, 'must be a non-empty string');
  });

  if (!Array.isArray(w.meditations)) err('meditations', 'must be an array');
  else w.meditations.forEach((m, i) => {
    beforeEnd(`meditations[${i}].at`, m && m.at);
    if (!(m && isNum(m.seconds) && m.seconds > 0)) err(`meditations[${i}].seconds`, 'must be > 0');
    if (!(m && RHYTHMS.includes(m.rhythm))) err(`meditations[${i}].rhythm`, `must be one of ${RHYTHMS.join(' | ')}`);
    if (!(m && GUIDES.includes(m.guide))) err(`meditations[${i}].guide`, `must be null or one of ${GUIDES.filter(Boolean).join(' | ')}`);
  });

  if (!Array.isArray(w.waypoints)) err('waypoints', 'must be an array');
  else w.waypoints.forEach((p, i) => {
    beforeEnd(`waypoints[${i}].at`, p && p.at);
    if (!isStr(p && p.label)) err(`waypoints[${i}].label`, 'must be a non-empty string');
  });

  if (!Array.isArray(w.whispers)) err('whispers', 'must be an array');
  else {
    if (w.whispers.length > 7) err('whispers', 'must have at most 7 entries per walk');
    w.whispers.forEach((p, i) => {
      beforeEnd(`whispers[${i}].at`, p && p.at);
      if (p && isNum(p.at) && p.at < 420) err(`whispers[${i}].at`, 'must be ≥ 420 s (whispers unlock at 7 min)');
      if (!(p && ['placed', 'heard'].includes(p.action))) err(`whispers[${i}].action`, 'must be placed | heard');
      if (!(p && ENERGIES.includes(p.energy))) err(`whispers[${i}].energy`, `must be one of ${ENERGIES.join(' | ')}`);
      else if (!(typeof p.clipId === 'string' && p.clipId.startsWith(p.energy + '-'))) err(`whispers[${i}].clipId`, `must start with "${p.energy}-"`);
      if (p && p.action === 'placed' && ![1, 7, 30].includes(p.lifetimeDays)) err(`whispers[${i}].lifetimeDays`, 'is required when placed, and must be 1 | 7 | 30');
      else if (p && 'lifetimeDays' in p && ![1, 7, 30].includes(p.lifetimeDays)) err(`whispers[${i}].lifetimeDays`, 'must be 1 | 7 | 30');
    });
  }

  if (w.cairn !== null) {
    if (!isObj(w.cairn)) err('cairn', 'must be null or an object');
    else {
      beforeEnd('cairn.at', w.cairn.at);
      if (isNum(w.cairn.at) && w.cairn.at < 720) err('cairn.at', 'must be ≥ 720 s (stones unlock at 12 min)');
      if (!['started', 'added'].includes(w.cairn.action)) err('cairn.action', 'must be started | added');
    }
  }

  if (w.mark !== null && !MARKS.includes(w.mark)) err('mark', `must be null or one of ${MARKS.join(' | ')}`);

  if (!Array.isArray(w.sounds)) err('sounds', 'must be an array');
  else w.sounds.forEach((d, i) => {
    if (!(d && SOUND_KINDS.includes(d.kind))) err(`sounds[${i}].kind`, `must be one of ${SOUND_KINDS.join(' | ')}`);
    if (!isStr(d && d.id)) err(`sounds[${i}].id`, 'must be a manifest id');
    if (!isStr(d && d.label)) err(`sounds[${i}].label`, 'must be a non-empty string');
  });

  if (!isObj(w.prompt)) err('prompt', 'must be an object');
  else if ('custom' in w.prompt) {
    const c = w.prompt.custom;
    if (!(isObj(c) && isStr(c.title) && c.title.length <= 40)) err('prompt.custom.title', 'must be a string of at most 40 characters');
    if (!(isObj(c) && isStr(c.instruction) && c.instruction.length <= 500)) err('prompt.custom.instruction', 'must be a string of at most 500 characters');
  } else if (!STYLES.includes(w.prompt.style)) err('prompt.style', `must be one of ${STYLES.join(' | ')} or a custom object`);

  if (!Array.isArray(w.tomorrow) || !w.tomorrow.every(isStr)) err('tomorrow', 'must be an array of strings');

  if (!Array.isArray(w.features)) err('features', 'must be an array');
  else for (const id of w.features) if (!FEATURE_IDS.has(id)) err('features', `has unknown id "${id}"`);

  if (!Array.isArray(w.crossings)) err('crossings', 'must be an array');
  else w.crossings.forEach((c, i) => {
    if (!(c && typeof c.with === 'string' && /^[a-z]+$/.test(c.with))) err(`crossings[${i}].with`, 'must be a walker slug');
    if (!(c && ['whisper', 'cairn'].includes(c.kind))) err(`crossings[${i}].kind`, 'must be whisper | cairn');
    if (!isStr(c && c.note)) err(`crossings[${i}].note`, 'must be a non-empty string');
  });

  if (w.care !== null) {
    if (!isObj(w.care)) err('care', 'must be null or an object');
    else {
      if (!isStr(w.care.line)) err('care.line', 'must be a non-empty string');
      const r = w.care.resource;
      for (const k of ['name', 'url', 'text']) if (!isStr(r && r[k])) err(`care.resource.${k}`, 'must be a non-empty string');
    }
  }

  return e;
}

function parts(iso, timeZone, opts) {
  return Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, ...opts }).formatToParts(new Date(iso))
    .map((p) => [p.type, p.value]));
}
export function localTime(iso, tz) { const p = parts(iso, tz, { hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }); return `${Number(p.hour)}:${p.minute}`; }
export function localDate(iso, tz) { const p = parts(iso, tz, { year: 'numeric', month: '2-digit', day: '2-digit' }); return `${p.year}-${p.month}-${p.day}`; }
export function localClock(iso, tz) { const p = parts(iso, tz, { hour: 'numeric', minute: '2-digit', hour12: true }); return `${p.hour}:${p.minute}${p.dayPeriod.toLowerCase()}`; }
export function walkMinutesSpelled(words) {
  const m = Math.max(1, Math.round(words / 200));
  return `A ${m <= 20 ? NUMBERS[m] : m}-minute walk`;
}
