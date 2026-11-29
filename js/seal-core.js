/* The goshuin seal — pure core, DOM-free.
 * js/seal.js draws the homepage's seal through it; scripts/walkers/build.mjs
 * draws each walker's seal through it at build time. One function, so a
 * walker's seal is the seal its walk would press.
 */
(function (root) {
  'use strict';

  function hashInput(walk) {
    var parts = walk.route.map(function (p) { return p.lat.toFixed(5) + ',' + p.lon.toFixed(5); });
    parts.push(String(walk.distance), String(walk.activeDuration), String(walk.meditateDuration),
               String(walk.talkDuration), walk.startDate);
    return parts.join('|');
  }

  function hexToBytes(hex) {
    var bytes = new Uint8Array(hex.length / 2);
    for (var i = 0; i < hex.length; i += 2) bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
    return bytes;
  }

  function moonMark(mx, my, mr, phase, sealColor, shadow, shadowClass) {
    var path;
    if (phase < 0.5) {
      var s1 = 1 - phase * 4;
      path = 'M ' + mx + ',' + (my - mr) + ' A ' + mr + ',' + mr + ' 0 0,1 ' + mx + ',' + (my + mr) +
             ' C ' + (mx + mr * s1) + ',' + (my + mr * 0.55) + ' ' + (mx + mr * s1) + ',' + (my - mr * 0.55) + ' ' + mx + ',' + (my - mr) + ' Z';
    } else {
      var s2 = (phase - 0.5) * 4 - 1;
      path = 'M ' + mx + ',' + (my + mr) + ' A ' + mr + ',' + mr + ' 0 0,1 ' + mx + ',' + (my - mr) +
             ' C ' + (mx - mr * s2) + ',' + (my - mr * 0.55) + ' ' + (mx - mr * s2) + ',' + (my + mr * 0.55) + ' ' + mx + ',' + (my + mr) + ' Z';
    }
    return '<circle cx="' + mx + '" cy="' + my + '" r="' + mr + '" fill="' + sealColor + '" opacity="0.55"/>' +
           '<path ' + (shadowClass ? 'class="' + shadowClass + '" ' : '') + 'd="' + path + '" fill="' + shadow + '" opacity="0.95"/>';
  }

  function svg(walk, hashHex, opts) {
    opts = opts || {};
    var idp = opts.idPrefix || 'seal';
    var size = opts.size || 240;
    var top = opts.top || 'PILGRIM \u00B7 SPRING 2026';
    var bottom = opts.bottom || 'MORNING WALK';
    var bytes = hexToBytes(hashHex);

        var cx = size / 2;
    var cy = size / 2;
    var outerR = size * 0.44;
    var rotation = (bytes[0] / 255) * 360;

    var coolColors = ['#7A8B6F', '#95A895', '#8BA09A', '#B8AFA2'];
    var sealColor = coolColors[bytes[30] % coolColors.length];

    var elements = [];

    var ringCount = 3 + (bytes[1] % 3);
    for (var i = 0; i < ringCount; i++) {
      var radOff = (bytes[2 + (i%6)] / 255) * 0.08;
      var r = outerR - i * (size * (0.04 + radOff * 0.02));
      if (r < size * 0.15) break;
      var db = bytes[6 + (i%6)];
      var dl = 2 + (db % 8), gl = 1 + ((db >> 4) % 6);
      var da = i === 0 ? '' : 'stroke-dasharray="'+dl+' '+gl+'"';
      var sw = i === 0 ? 1.5 : 0.8 + (bytes[i]%3)*0.3;
      var op = 0.7 - i * 0.06;
      elements.push('<circle class="seal-el seal-ring" data-seal-tip="Distance walked \u2014 '+ringCount+' rings from '+(walk.distance/1000).toFixed(1)+' km" cx="'+cx+'" cy="'+cy+'" r="'+r.toFixed(1)+'" fill="none" stroke="'+sealColor+'" stroke-width="'+sw.toFixed(1)+'" opacity="'+op.toFixed(2)+'" '+da+'/>');
    }

    var lineCount = 4 + (bytes[8] % 5);
    for (var i = 0; i < lineCount; i++) {
      var angle = ((bytes[8+(i%8)]/255)*360 + i*(360/lineCount)) % 360;
      var rad = angle * Math.PI / 180;
      var inner = 0.25 + (bytes[16+(i%4)]/255)*0.15;
      var outer = 0.85 + (bytes[20+(i%4)]/255)*0.15;
      var x1 = cx + Math.cos(rad)*outerR*inner;
      var y1 = cy + Math.sin(rad)*outerR*inner;
      var x2 = cx + Math.cos(rad)*outerR*outer;
      var y2 = cy + Math.sin(rad)*outerR*outer;
      var sw = 0.5 + (bytes[i]%3)*0.3;
      var op = 0.3 + (bytes[i+12]/255)*0.3;
      elements.push('<line class="seal-el seal-line" data-seal-tip="Meditation \u2014 '+lineCount+' lines from '+(walk.meditateDuration/60)+' min of stillness" x1="'+x1.toFixed(1)+'" y1="'+y1.toFixed(1)+'" x2="'+x2.toFixed(1)+'" y2="'+y2.toFixed(1)+'" stroke="'+sealColor+'" stroke-width="'+sw.toFixed(1)+'" opacity="'+op.toFixed(2)+'" stroke-linecap="round"/>');
    }

    var dotCount = 3 + (bytes[28] % 5);
    for (var i = 0; i < dotCount; i++) {
      var angle = (bytes[28+(i%4)]/255)*360 + i*47;
      var rad = angle * Math.PI / 180;
      var dist = outerR * (0.3 + (bytes[29+(i%3)]/255)*0.5);
      var x = cx + Math.cos(rad)*dist;
      var y = cy + Math.sin(rad)*dist;
      var dr = 1 + (bytes[i]%2);
      elements.push('<circle class="seal-el seal-dot" data-seal-tip="Waypoints \u2014 '+dotCount+' moments marked along the route" cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+dr+'" fill="'+sealColor+'" opacity="0.35"/>');
    }

    var alts = walk.route.map(function(p){return p.alt;});
    var minA = Math.min.apply(null, alts), maxA = Math.max.apply(null, alts);
    var altRange = Math.max(maxA - minA, 1);
    var maxOff = size * 0.03;
    var elevPts = [];
    var step = (2*Math.PI) / walk.route.length;
    for (var i = 0; i < walk.route.length; i++) {
      var norm = (alts[i]-minA)/altRange;
      var er = outerR*0.75 + (norm-0.5)*maxOff*2;
      var ea = step*i - Math.PI/2;
      elevPts.push((cx+Math.cos(ea)*er).toFixed(1)+','+(cy+Math.sin(ea)*er).toFixed(1));
    }
    elements.push('<polygon points="'+elevPts.join(' ')+'" fill="none" stroke="'+sealColor+'" stroke-width="0.8" opacity="0.5"/>');

    var arcR = outerR - size*0.08;
    var topArc = 'M '+(cx-arcR)+','+cy+' A '+arcR+','+arcR+' 0 0,1 '+(cx+arcR)+','+cy;
    var bottomArc = 'M '+(cx+arcR)+','+(cy+size*0.06)+' A '+arcR+','+arcR+' 0 0,1 '+(cx-arcR)+','+(cy+size*0.06);

    var distKm = (walk.distance/1000).toFixed(1);


    var svg = '<svg class="seal-svg" width="'+size+'" height="'+size+'" viewBox="0 0 '+size+' '+size+'" style="max-width:100%">';
    svg += '<defs><filter id="'+idp+'-rough"><feTurbulence type="turbulence" baseFrequency="0.04" numOctaves="3" seed="'+bytes[31]+'"/>';
    svg += '<feDisplacementMap in="SourceGraphic" scale="1.5"/></filter></defs>';
    svg += '<g transform="rotate('+rotation.toFixed(1)+' '+cx+' '+cy+')" filter="url(#'+idp+'-rough)">';
    svg += elements.join('\n');
    svg += '</g>';
    svg += '<g transform="rotate('+rotation.toFixed(1)+' '+cx+' '+cy+')">';
    svg += '<path id="'+idp+'-top" d="'+topArc+'" fill="none"/>';
    svg += '<text font-family="Lato, sans-serif" font-size="'+size*0.048+'" fill="'+sealColor+'" letter-spacing="3" opacity="0.7">';
    svg += '<textPath href="#'+idp+'-top" startOffset="50%" text-anchor="middle" style="text-transform:uppercase">'+top+'</textPath></text>';
    svg += '<path id="'+idp+'-bottom" d="'+bottomArc+'" fill="none"/>';
    svg += '<text font-family="Lato, sans-serif" font-size="'+size*0.048+'" fill="'+sealColor+'" letter-spacing="3" opacity="0.7">';
    svg += '<textPath href="#'+idp+'-bottom" startOffset="50%" text-anchor="middle" style="text-transform:uppercase">'+bottom+'</textPath></text>';
    svg += '</g>';
    svg += (opts.moon ? moonMark(cx, cy, size*0.045, opts.moon.phase, sealColor, opts.moon.shadow, opts.moon.shadowClass) : '');
    svg += '<text x="'+cx+'" y="'+(cy-size*0.02)+'" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="'+size*0.17+'" font-weight="300" fill="'+sealColor+'" opacity="0.7">'+distKm+'</text>';
    svg += '<text x="'+cx+'" y="'+(cy+size*0.1)+'" text-anchor="middle" font-family="Lato, sans-serif" font-size="'+size*0.05+'" fill="#B8AFA2" letter-spacing="2">KM</text>';
    svg += '</svg>';
    return svg;
  }

  var SEASONS = ['WINTER', 'WINTER', 'SPRING', 'SPRING', 'SPRING', 'SUMMER', 'SUMMER', 'SUMMER', 'AUTUMN', 'AUTUMN', 'AUTUMN', 'WINTER'];
  function labels(startDateIso, timeZone) {
    var parts = new Intl.DateTimeFormat('en-US', { timeZone: timeZone, year: 'numeric', month: 'numeric', hour: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date(startDateIso));
    var get = function (t) { return Number(parts.find(function (p) { return p.type === t; }).value); };
    var month = get('month'), year = get('year'), hour = get('hour');
    var tod = hour >= 5 && hour <= 11 ? 'MORNING' : hour >= 12 && hour <= 16 ? 'AFTERNOON' : hour >= 17 && hour <= 20 ? 'EVENING' : 'NIGHT';
    return { top: 'PILGRIM · ' + SEASONS[month - 1] + ' ' + year, bottom: tod + ' WALK' };
  }

  var api = { hashInput: hashInput, svg: svg, labels: labels };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SealCore = api;
})(this);
