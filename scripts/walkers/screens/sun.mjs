const rad = (d) => d * Math.PI / 180;
const deg = (r) => r * 180 / Math.PI;
const norm = (d) => ((d % 360) + 360) % 360;
const centuries = (ms) => (ms / 86400000 + 2440587.5 - 2451545.0) / 36525.0;

// Ported from CelestialCalculator.swift (Meeus), the app's own sun.
export function solarLongitude(ms) {
  const T = centuries(ms);
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = rad(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
  const C = (1.914602 - 0.004817 * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  return norm(L0 + C);
}

export function solarElevation(lat, lon, ms) {
  const jd = ms / 86400000 + 2440587.5;
  const T = centuries(ms);
  const lambda = rad(solarLongitude(ms));
  const epsilon = rad(23.439291 - 0.0130042 * T);
  const declination = Math.asin(Math.sin(epsilon) * Math.sin(lambda));
  const rightAscension = Math.atan2(Math.cos(epsilon) * Math.sin(lambda), Math.cos(lambda));
  const gmst = (280.46061837 + 360.98564736629 * (jd - 2451545.0)) % 360;
  const hourAngle = rad(gmst + lon) - rightAscension;
  const phi = rad(lat);
  const sinElevation = Math.sin(phi) * Math.sin(declination) + Math.cos(phi) * Math.cos(declination) * Math.cos(hourAngle);
  return deg(Math.asin(Math.min(Math.max(sinElevation, -1), 1)));
}

// SeekSkyLight.daypart
export function daypart(elevation) {
  if (elevation < -4) return 'night';
  if (elevation < 8) return 'golden';
  return 'midday';
}

// CelestialCalculator.seasonalMarker(sunLongitude:), the cross-quarter days only.
export function isSamhain(ms) {
  return Math.abs(solarLongitude(ms) - 225) < 1.5;
}
