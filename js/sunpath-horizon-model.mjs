const HOUR = 3600000;
const DAY = 24 * HOUR;
const MINUTE = 60000;
const compass = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];

export function direction(azimuth) {
  return compass[Math.round(azimuth / 45) % 8];
}

export function localDay(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone, year: 'numeric', month: 'numeric', day: 'numeric'
  }).formatToParts(date);
  const fields = Object.fromEntries(parts.map(({ type, value }) => [type, Number(value)]));
  return Date.UTC(fields.year, fields.month - 1, fields.day);
}

function solarNoon(date, lon, math) {
  return +date + (12 - lon / 15 - math.equationOfTime(date) / 60) * HOUR;
}

function solarDateAt(day, lon, timeZone, math) {
  // The rise/set helpers work from solar dates. Match the solar noon to
  // the requested civil date, including places on the other side of the date line.
  const dates = [day, day - DAY, day + DAY].map(value => new Date(value));
  return dates.find(date => localDay(new Date(solarNoon(date, lon, math)), timeZone) === day) || dates[0];
}

function evening(day, place, timeZone, math) {
  const { lat, lon } = place;
  const solarDate = solarDateAt(day, lon, timeZone, math);
  const noon = solarNoon(solarDate, lon, math);
  const tomorrow = new Date(+solarDate + DAY);
  const sunset = math.sunsetUTC(lat, lon, solarDate);
  const dusk = sunset || math.civilDuskUTC(lat, lon, solarDate);
  const sunrise = math.sunriseUTC(lat, lon, tomorrow);
  return {
    day,
    sunset,
    daylight: math.daylightHours(lat, solarDate),
    from: Math.floor((dusk ? +dusk - 30 * MINUTE : noon + 6 * HOUR) / MINUTE) * MINUTE,
    to: Math.floor((sunrise ? +sunrise : solarNoon(tomorrow, lon, math) - 6 * HOUR) / MINUTE) * MINUTE
  };
}

export function planEvening(catalog, place, now, turning, math, sky) {
  const timeZone = place.timeZone || new Intl.DateTimeFormat().resolvedOptions().timeZone;
  const day = localDay(turning || now, timeZone);
  let period = evening(day, place, timeZone, math);
  const { lat, lon } = place;
  function find(range, start) {
    return sky.findSighting(catalog, new Date(start), lat, lon, math.subsolarPoint, range.to);
  }
  let sighting;
  if (!turning) {
    const prev = evening(day - DAY, place, timeZone, math);
    if (+now >= prev.from && +now < prev.to) {
      const remaining = find(prev, +now);
      if (remaining.name) {
        period = prev;
        sighting = remaining;
      }
    }
  }
  sighting ||= find(period, Math.max(period.from, turning ? period.from : +now));
  const at = date => sky.solarHorizontal(date, lat, lon, math.subsolarPoint);
  const facing = period.sunset ? at(period.sunset).azimuth : sighting.azimuth ?? 270;
  const selected = catalog.stars[catalog.sightings[sighting.name]];
  const trail = [];
  if (selected) {
    const times = new Set([+sighting.start, +sighting.end]);
    for (let t = period.from; t <= period.to; t += 10 * MINUTE) times.add(t);
    for (const t of [...times].sort((a, b) => a - b)) {
      trail.push({ ...sky.horizontal(selected, new Date(t), lat, lon), t });
    }
  }
  const moon = sighting.name ? math.moonAltAzAt(sighting.date, lat, lon) : null;
  const moonLit = sighting.name ? illumination(math.moonPhaseAtUTC(sighting.date)) : 0;
  return { ...period, place, timeZone, sighting, facing, selected, trail, moon, moonLit };
}

export function illumination(phase) {
  return (1 - Math.cos(phase * 2 * Math.PI)) / 2;
}

export function skyAt(plan, time, catalog, math, sky) {
  const date = new Date(time);
  const { lat, lon } = plan.place;
  const sun = sky.solarHorizontal(date, lat, lon, math.subsolarPoint);
  const moon = math.moonAltAzAt(date, lat, lon);
  const stars = sun.altitude < -3 ? catalog.stars.map(star => ({
    ...sky.horizontal(star, date, lat, lon), magnitude: star[2] / 100, tint: star[3]
  })) : [];
  const selected = plan.selected && sky.horizontal(plan.selected, date, lat, lon);
  return { sun, moon, moonLit: illumination(math.moonPhaseAtUTC(date)), stars, selected };
}

export function stageName(altitude) {
  if (altitude >= -.833) return 'Daylight';
  if (altitude >= -6) return 'Civil twilight';
  if (altitude >= -12) return 'Nautical twilight';
  if (altitude >= -18) return 'Astronomical twilight';
  return 'Night';
}

export function clock(date, timeZone, options = {}) {
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric', minute: '2-digit', timeZone, ...options
  }).format(date);
}

export function viewingWindow({ sighting, timeZone, place }) {
  if (!sighting.name) return '';
  const { start, end } = sighting;
  const placeTime = place.timeZone ? { timeZoneName: 'short' } : {};
  const endText = clock(end, timeZone, placeTime);
  if (+end === +start) return 'Around ' + endText;
  const overnight = localDay(start, timeZone) !== localDay(end, timeZone);
  const zone = new Intl.DateTimeFormat(undefined, { timeZone, timeZoneName: 'short' });
  const zoneAt = date => zone.formatToParts(date).find(part => part.type === 'timeZoneName')?.value;
  const sameZone = !place.timeZone || zoneAt(start) === zoneAt(end);
  return clock(start, timeZone, {
    ...(sameZone ? {} : placeTime), ...(overnight ? { weekday: 'short' } : {})
  }) + ' – ' + clock(end, timeZone, { ...placeTime, ...(overnight ? { weekday: 'short' } : {}) });
}

export function directionsFor(sighting, trail) {
  const window = trail.filter(point => point.t >= +sighting.start && point.t <= +sighting.end);
  const altitudes = window.map(point => point.altitude);
  const low = Math.round(Math.min(...altitudes) / 5) * 5;
  const high = Math.round(Math.max(...altitudes) / 5) * 5;
  if (low >= 85) return 'Look almost straight up';
  const first = direction(window[0].azimuth);
  const last = direction(window.at(-1).azimuth);
  const facing = first === last ? first : first + ' to ' + last;
  return 'Look ' + facing + ', about ' + (low === high ? low : low + '–' + high) + '° above the horizon';
}

export function compareTurnings(place, dates, math, sky) {
  const titles = ['March equinox', 'June solstice', 'September equinox', 'December solstice'];
  const { lat, lon } = place;
  return Object.values(dates).map((date, i) => {
    const day = solarDateAt(localDay(date, place.timeZone), lon, place.timeZone, math);
    const daylight = math.daylightHours(lat, day);
    const sunrise = math.sunriseUTC(lat, lon, day);
    const bearing = sunrise && sky.solarHorizontal(sunrise, lat, lon, math.subsolarPoint).azimuth;
    return { title: titles[i], daylight, bearing };
  });
}
