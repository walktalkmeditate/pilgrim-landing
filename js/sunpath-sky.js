/* Sun Path's celestial backdrop and local naked-eye star guide. */
(function (root) {
  'use strict';

  var DEG = Math.PI / 180;
  var HOUR = 3600000;
  var J2000 = Date.UTC(2000, 0, 1, 12);
  var STEP = 10 * 60000;
  var catalog;

  function loadCatalog() {
    if (!catalog) {
      catalog = fetch('/assets/sunpath/bright-stars.json').then(function (response) {
        if (!response.ok) throw new Error('Bright star catalogue unavailable');
        return response.json();
      }).catch(function (error) {
        catalog = null;
        throw error;
      });
    }
    return catalog;
  }

  // A fixed azimuthal equidistant projection of J2000 star positions.
  // Right ascension increases to the left when looking up at the sky.
  function project(star) {
    var lon = (156 - star[0] / 100) * DEG;
    var lat = star[1] / 100 * DEG;
    var angle = Math.acos(Math.cos(lat) * Math.cos(lon));
    var scale = angle ? angle / (2.97 * Math.sin(angle)) : 1 / 2.97;
    return [scale * Math.cos(lat) * Math.sin(lon), -scale * Math.sin(lat)];
  }

  function setupChart(canvas, toggle) {
    if (!canvas || !toggle) return;
    var context = canvas.getContext('2d');
    if (!context) return;
    loadCatalog().then(function (data) {
      var chart = data.stars.map(project);
      var showPatterns = false;
      var tints = ['191, 212, 255', '233, 229, 249', '255, 207, 156'];

      function draw() {
        var width = canvas.clientWidth;
        var height = canvas.clientHeight;
        if (!width || !height) return;
        var dpr = Math.min(root.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        context.scale(dpr, dpr);
        var points = chart.map(function (point) {
          return [width / 2 + point[0] * height, height / 2 + point[1] * height];
        });

        if (showPatterns) {
          context.lineWidth = 1;
          context.strokeStyle = 'rgba(189, 204, 242, .65)';
          context.fillStyle = '#ede8ff';
          context.font = 'italic 13px Georgia, serif';
          context.textBaseline = 'middle';
          context.textAlign = 'center';
          Object.keys(data.patterns).forEach(function (name) {
            var paths = data.patterns[name];
            paths.forEach(function (path) {
              context.beginPath();
              path.forEach(function (index, i) {
                var p = points[index];
                if (i === 0) context.moveTo(p[0], p[1]);
                else context.lineTo(p[0], p[1]);
              });
              context.stroke();
            });
            var nodes = Array.from(new Set(paths.flat())).map(function (index) {
              return points[index];
            });
            var labelWidth = context.measureText(name).width;
            var left = Math.min.apply(null, nodes.map(function (p) { return p[0]; }));
            var right = Math.max.apply(null, nodes.map(function (p) { return p[0]; }));
            var high = Math.min.apply(null, nodes.map(function (p) { return p[1]; }));
            var low = Math.max.apply(null, nodes.map(function (p) { return p[1]; }));
            var x = (left + right) / 2;
            var y = low + 13;
            if (low < height * .35) x -= labelWidth * .42;
            if (high > height * .65) {
              x = right + 8 + labelWidth / 2;
              y = (high + low) / 2;
            }
            x = Math.max(labelWidth / 2 + 12, Math.min(width - labelWidth / 2 - 12, x));
            context.fillText(name, x, y);
          });
        }

        data.stars.forEach(function (star, i) {
          var p = points[i];
          if (p[0] < 0 || p[0] > width || p[1] < 0 || p[1] > height) return;
          var magnitude = star[2] / 100;
          var radius = Math.max(.46, Math.min(1.95, 1.58 - magnitude * .25));
          var opacity = Math.min(.96, .98 - magnitude * .13);
          context.fillStyle = 'rgba(' + tints[star[3] + 1] + ', ' + opacity + ')';
          context.beginPath();
          context.arc(p[0], p[1], radius, 0, Math.PI * 2);
          context.fill();
        });
      }

      var chartLabel = canvas.getAttribute('aria-label');
      toggle.hidden = false;
      toggle.addEventListener('click', function () {
        showPatterns = !showPatterns;
        toggle.setAttribute('aria-pressed', String(showPatterns));
        canvas.setAttribute('aria-label', showPatterns ?
          chartLabel + '. ' + Object.keys(data.patterns).join(', ') + '.' : chartLabel);
        draw();
      });
      if (root.ResizeObserver) new root.ResizeObserver(draw).observe(canvas);
      else root.addEventListener('resize', draw);
      draw();
    }).catch(function (error) { console.warn('Sun Path star chart unavailable', error); });
  }

  function wrap(degrees) {
    return ((degrees % 360) + 360) % 360;
  }

  // USNO mean sidereal time and local horizon coordinates. The catalogue's
  // J2000 positions are sufficient for the guide's approximate directions.
  function horizontal(star, date, lat, lon) {
    var days = (date.getTime() - J2000) / (24 * HOUR);
    var sidereal = 15 * (18.697375 + 24.065709824279 * days);
    return horizon(wrap(sidereal + lon - star[0] / 100), star[1] / 100, lat);
  }

  function horizon(hourAngle, declination, latitude) {
    var angle = hourAngle * DEG;
    var dec = declination * DEG;
    var lat = latitude * DEG;
    var sinAlt = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(angle);
    var east = -Math.cos(dec) * Math.sin(angle);
    var north = Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * Math.cos(dec) * Math.cos(angle);
    return {
      altitude: Math.asin(Math.max(-1, Math.min(1, sinAlt))) / DEG,
      azimuth: wrap(Math.atan2(east, north) / DEG)
    };
  }

  function solarHorizontal(date, lat, lon, subsolarPoint) {
    var sun = subsolarPoint(date);
    return horizon(lon - sun.lon, sun.lat, lat);
  }

  function findSighting(data, now, lat, lon, subsolarPoint, until) {
    var nowMs = now.getTime();
    var solarAngle = wrap(lon - subsolarPoint(now).lon);
    // Check the rest of the current night first if it is before local noon.
    // If nothing is available, look through the coming evening to its dawn.
    var noon = nowMs + (360 - solarAngle) / 15 * HOUR;
    var start = Math.ceil(nowMs / STEP) * STEP;
    var best = null;
    var bounds;
    var darkest = 90;
    var names = Object.keys(data.sightings);

    function scan(from, to) {
      bounds = [from, to];
      for (var ms = from; ms < to; ms += STEP) {
        var date = new Date(ms);
        var sunAltitude = solarHorizontal(date, lat, lon, subsolarPoint).altitude;
        darkest = Math.min(darkest, sunAltitude);
        if (sunAltitude > -12) continue;
        names.forEach(function (name) {
          var star = data.stars[data.sightings[name]];
          var position = horizontal(star, date, lat, lon);
          if (position.altitude < 20) return;
          // Favour a bright, high star early in the usable part of the night.
          var score = position.altitude * .36 - star[2] * .04 - (ms - from) / HOUR * 7;
          if (!best || score > best.score) {
            best = { name: name, date: date, altitude: position.altitude, azimuth: position.azimuth, score: score };
          }
        });
      }
    }

    scan(start, until == null ? noon : +until);
    if (!best && until == null && solarAngle > 180) {
      scan(Math.max(start, Math.ceil(noon / STEP) * STEP), noon + 24 * HOUR);
    }
    if (!best) return { tooBright: darkest > -12 };

    var selected = data.stars[data.sightings[best.name]];
    var first = +best.date;
    var last = first;
    function viewable(ms) {
      var date = new Date(ms);
      return solarHorizontal(date, lat, lon, subsolarPoint).altitude <= -12 &&
        horizontal(selected, date, lat, lon).altitude >= 20;
    }
    while (first - STEP >= Math.max(bounds[0], +best.date - 2 * STEP) && viewable(first - STEP)) first -= STEP;
    while (last + STEP < bounds[1] && last + STEP - first <= 9 * STEP && viewable(last + STEP)) last += STEP;
    best.start = new Date(first);
    best.end = new Date(last);
    return best;
  }

  var api = { loadCatalog: loadCatalog, setupChart: setupChart, findSighting: findSighting,
    horizontal: horizontal, solarHorizontal: solarHorizontal };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SunPathSky = api;
})(typeof window !== 'undefined' ? window : globalThis);
