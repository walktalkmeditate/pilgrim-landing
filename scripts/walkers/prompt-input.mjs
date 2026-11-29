const EARTH_RADIUS_M = 6371008.8;

function haversine(a, b) {
  const rad = (d) => d * Math.PI / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

export function promptInputFromWalk(walk, pronoun = walk.pronoun) {
  const startMs = new Date(walk.start).getTime();
  const at = (seconds) => new Date(startMs + seconds * 1000).toISOString();
  const route = walk.route;
  const active = walk.durations.walk + walk.durations.talk + walk.durations.meditate;
  const lastIndex = route.length - 1;
  const pointAt = (seconds) => route[Math.min(lastIndex, Math.max(0, Math.round(seconds / active * lastIndex)))];
  const coordinate = (p) => ({ lat: p.lat, lon: p.lon });

  const secondsPerLeg = active / lastIndex;
  const routeSpeeds = route.slice(1).map((p, i) => haversine(route[i], p) / secondsPerLeg);
  const descentM = route.slice(1).reduce((sum, p, i) => sum + Math.max(0, route[i].alt - p.alt), 0);
  const endsElsewhere = haversine(route[0], route[lastIndex]) > 500;

  const { condition, tempC, humidity, windMps } = walk.weather || {};
  const weather = walk.weather
    ? { condition, temperatureC: tempC, humidity, windSpeedMps: windMps }
    : undefined;

  return {
    locale: walk.locale,
    timeZone: walk.place.timeZone,
    pronoun,
    startDate: walk.start,
    durationSec: active,
    distanceM: walk.distance,
    weather,
    celestial: walk.celestial,
    mode: walk.mode,
    seekStory: walk.seek ? { arrivalTimes: walk.seek.arrivals.map(at) } : undefined,
    honorStory: walk.honor || undefined,
    intention: walk.intention,
    placeNames: { start: walk.place.landmark, end: endsElsewhere ? walk.place.endLandmark : undefined },
    routeSpeeds,
    pauses: [],
    ascentM: walk.ascent,
    descentM,
    waypoints: walk.waypoints.map((w) => ({ label: w.label, timestamp: at(w.at), ...coordinate(pointAt(w.at)) })),
    photos: walk.photos,
    narrativeArc: walk.narrativeArc,
    recordings: walk.recordings.map((r) => ({
      text: r.text,
      timestamp: at(r.at),
      startCoordinate: coordinate(pointAt(r.at)),
      endCoordinate: coordinate(pointAt(r.at + r.seconds)),
      wordsPerMinute: (r.text.match(/\S+/g) || []).length / (r.seconds / 60)
    })),
    meditations: walk.meditations.map((m) => ({ startDate: at(m.at), endDate: at(m.at + m.seconds), durationSec: m.seconds })),
    recentWalks: walk.recentWalks.map((r) => ({
      date: r.date, placeName: null, weatherCondition: r.weatherCondition, transcriptionPreview: r.preview, celestialSummary: null
    })),
    threadsDossier: walk.threadsDossier,
    directives: walk.directives,
    detectedLanguageName: walk.recordings.length ? 'English' : null
  };
}
