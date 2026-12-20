import {
  clock, compareTurnings, direction, directionsFor, planEvening, stageName, viewingWindow
} from './sunpath-horizon-model.mjs';
import { drawSky, skyCard } from './sunpath-horizon-scene.mjs';

let instance;
const MINUTE = 60000;

function stylesheet() {
  return new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/css/sunpath-horizon.css';
    link.onload = resolve;
    link.onerror = () => {
      link.remove();
      reject(new Error('The horizon styles could not be loaded.'));
    };
    document.head.append(link);
  });
}

export function openHorizon(options, request) {
  instance ||= stylesheet().then(() => mount(options)).catch(error => {
    instance = null;
    throw error;
  });
  return instance.then(panel => panel.open(request));
}

function mount({ target, math, sky, locate, centre, turning, turnings }) {
  target.innerHTML = `
    <section class="sunpath-horizon" aria-labelledby="sunpath-horizon-title">
      <header class="sunpath-horizon-head">
        <h2 id="sunpath-horizon-title" tabindex="-1">Sky from here</h2>
        <div class="sunpath-horizon-picker">
          <label>Place <select data-place><option value="">Choose a city</option></select></label>
          <button data-locate type="button">Use my location</button>
          <label data-mode-label hidden>Evening <select data-mode>
            <option value="tonight">Tonight</option><option value="turning">Turning day</option>
          </select></label>
        </div>
        <p class="sunpath-horizon-status" data-status role="status"></p>
      </header>
      <div data-content hidden>
        <div class="sunpath-horizon-scene">
          <div class="sunpath-horizon-scene-head">
            <span data-date></span><span data-clock></span>
          </div>
          <canvas data-sky role="img" aria-label="Local horizon, looking out from the chosen place"></canvas>
          <div class="sunpath-horizon-scrub">
            <div class="sunpath-horizon-timeline">
              <button type="button" data-play>Play dusk</button>
              <input type="range" min="0" step="1" aria-label="Time from evening to morning" data-scrub>
            </div>
            <div class="sunpath-horizon-jumps">
              <button type="button" data-dusk>Sunset</button>
              <button type="button" data-window>Viewing window</button>
              <button type="button" data-dawn>Morning</button>
            </div>
          </div>
        </div>
        <p class="sunpath-horizon-note"><span data-sunset></span> <span data-arc>Gold marks the viewing window.</span></p>
        <div class="sunpath-horizon-visit">
          <div>
            <h3 data-star></h3>
            <p data-cue></p>
            <p class="sunpath-horizon-note" data-moon></p>
          </div>
          <div class="sunpath-horizon-save">
            <a data-save hidden download="pilgrim-sky-card.png">Save sky card</a>
            <button data-share type="button" hidden>Share card</button>
          </div>
        </div>
        <div class="sunpath-horizon-year">
          <h3 data-year-title></h3>
          <table>
            <thead><tr><th scope="col">Turning</th><th scope="col">Sunrise</th><th scope="col">Daylight</th></tr></thead>
            <tbody data-year></tbody>
          </table>
        </div>
      </div>
    </section>`;
  const pick = key => target.querySelector('[data-' + key + ']');
  const select = pick('place');
  const mode = pick('mode');
  const canvas = pick('sky');
  const range = pick('scrub');
  const play = pick('play');
  const locateButton = pick('locate');
  const status = pick('status');
  const save = pick('save');
  const share = pick('share');
  const title = target.querySelector('h2');
  const places = new Map();
  let selection;
  let plan;
  let catalog;
  let frame;
  let animation;
  let cardUrl;
  let locationToken = 0;
  let renderToken = 0;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  play.hidden = motion.matches;

  pick('mode-label').hidden = !turning;
  fetch('/assets/sunpath/cities.json').then(response => {
    if (!response.ok) throw new Error('City list unavailable');
    return response.json();
  }).then(cities => {
    cities.sort((a, b) => a.name.localeCompare(b.name)).forEach(city => {
      places.set(city.id, city);
      select.add(new Option(city.name, city.id));
    });
  }).catch(() => {
    status.textContent = 'The city list is unavailable. You can still use your location or a globe pin.';
  });

  function open(request = {}) {
    if (request.place) {
      mode.value = request.turning && turning ? 'turning' : 'tonight';
      choose(request.place);
    }
    if (request.locate) {
      mode.value = 'tonight';
      requestLocation();
    }
    title.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: motion.matches ? 'instant' : 'smooth', block: 'start' });
  }

  function choose(place) {
    ++locationToken;
    locateButton.disabled = false;
    if (place && !places.has(place.id)) {
      select.add(new Option(place.name, place.id), 1);
    }
    if (place) places.set(place.id, place);
    select.value = place ? place.id : '';
    selection = place;
    if (place) centre(place);
    render();
  }

  select.addEventListener('change', () => {
    if (selection && select.value === selection.id) return;
    choose(places.get(select.value));
  });
  mode.addEventListener('change', () => {
    ++locationToken;
    locateButton.disabled = false;
    render();
  });
  locateButton.addEventListener('click', requestLocation);

  function requestLocation() {
    const request = ++locationToken;
    locateButton.disabled = true;
    status.textContent = 'Finding your location…';
    Promise.resolve().then(locate).then(place => {
      if (request === locationToken) choose({ ...place, id: 'here', name: 'Your location' });
    }).catch(() => {
      if (request !== locationToken) return;
      locateButton.disabled = false;
      status.textContent = 'Couldn’t read your location. Choose a city to explore its sky.';
    });
  }

  function clearCard() {
    save.hidden = true;
    share.hidden = true;
    share.onclick = null;
    if (cardUrl) URL.revokeObjectURL(cardUrl);
    cardUrl = null;
    save.removeAttribute('href');
  }

  async function render() {
    const request = ++renderToken;
    pause();
    clearCard();
    plan = null;
    pick('content').hidden = true;
    if (!selection) {
      status.textContent = '';
      return;
    }
    status.textContent = 'Finding the evening sky…';
    try {
      catalog = await sky.loadCatalog();
      if (request !== renderToken) return;
      const now = new Date();
      const result = planEvening(catalog, selection, now, mode.value === 'turning' ? turning : null, math, sky);
      populate(result, turning?.getUTCFullYear() ?? new Date(result.day).getUTCFullYear());
      status.textContent = '';
      prepareCard(result);
    } catch {
      if (request === renderToken) status.textContent = 'The horizon couldn’t load. Try choosing the place again.';
    }
  }

  function dateLabel(result, date) {
    return new Intl.DateTimeFormat(undefined, {
      timeZone: result.timeZone, weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
    }).format(date);
  }

  function populate(result, year) {
    plan = result;
    pick('content').hidden = false;
    const evening = new Date(result.sunset || result.from);
    pick('date').textContent = dateLabel(result, evening);
    const span = Math.floor((result.to - result.from) / MINUTE);
    range.max = Math.max(1, span);
    jump(+evening);
    pick('dusk').disabled = !result.sunset;
    play.disabled = !result.sunset;
    pick('window').disabled = !result.sighting.name;
    pick('arc').hidden = !result.sighting.name;
    pick('sunset').textContent = result.sunset ?
      'Sunset ' + clock(result.sunset, result.timeZone, result.place.timeZone ? { timeZoneName: 'short' } : {}) +
      ' in the ' + direction(result.facing) + '.' :
      (result.daylight === 0 ? 'The Sun stays below the horizon.' : '');
    pick('star').textContent = result.sighting.name ? 'Find ' + result.sighting.name : 'Your evening sky';
    pick('cue').textContent = visitText(result);
    pick('moon').textContent = result.moon && result.moon.altitude >= 5 && result.moonLit >= .30 ?
      'Near the suggested time, the Moon is ' + Math.round(result.moonLit * 100) + '% lit and ' +
        Math.round(result.moon.altitude) + '° up in the ' + direction(result.moon.azimuth) + '.' : '';
    renderYear(result.place, year);
  }

  function visitText(result) {
    if (!result.sighting.name) {
      if (result.daylight === 24) return 'The Sun stays above the horizon through this evening.';
      if (result.sighting.tooBright) return 'The sky stays too bright for this star guide on this evening.';
      return 'No star in the guide stays high enough in the dark part of this evening.';
    }
    return viewingWindow(result) + (result.place.timeZone ? '' : ' (device time)') + ' · ' +
      directionsFor(result.sighting, result.trail) + '.';
  }

  function updateClock() {
    if (!plan) return;
    const instant = new Date(plan.from + range.valueAsNumber * MINUTE);
    const scene = drawSky(canvas, plan, +instant, catalog, math, sky);
    if (!scene) return;
    const time = clock(instant, plan.timeZone, {
      ...(plan.place.timeZone ? { timeZoneName: 'short' } : {}), weekday: 'short'
    });
    const stage = stageName(scene.sun.altitude);
    const detail = time + (plan.place.timeZone ? '' : ' device time') + ' · ' + stage;
    pick('clock').textContent = detail;
    range.setAttribute('aria-valuetext', detail);
    canvas.setAttribute('aria-label', stage + ' horizon facing ' + direction(plan.facing) +
      (scene.selected && scene.selected.altitude > 0 && scene.sun.altitude <= -6 ?
        '. ' + plan.sighting.name + ' is ' + Math.round(scene.selected.altitude) +
        '° above the horizon in the ' + direction(scene.selected.azimuth) : ''));
  }

  function scheduleDraw() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(updateClock);
  }

  function jump(instant) {
    if (!plan) return;
    range.value = Math.round((instant - plan.from) / MINUTE);
    scheduleDraw();
  }

  function pause() {
    cancelAnimationFrame(animation);
    animation = null;
    play.textContent = 'Play dusk';
  }

  play.addEventListener('click', () => {
    if (animation) {
      pause();
      return;
    }
    const start = +plan.sunset;
    const end = Math.min(plan.to, Math.max(start + 90 * MINUTE, +(plan.sighting.date || start)), start + 180 * MINUTE);
    const began = performance.now();
    play.textContent = 'Pause dusk';
    function animate(now) {
      const progress = Math.max(0, Math.min(1, (now - began) / 10000));
      jump(start + progress * (end - start));
      if (progress < 1) animation = requestAnimationFrame(animate);
      else pause();
    }
    animation = requestAnimationFrame(animate);
  });

  motion.addEventListener('change', () => {
    play.hidden = motion.matches;
    if (motion.matches) pause();
  });
  range.addEventListener('input', () => { pause(); scheduleDraw(); });
  pick('dusk').addEventListener('click', () => { pause(); jump(+plan.sunset); });
  pick('window').addEventListener('click', () => { pause(); jump(+plan.sighting.date); });
  pick('dawn').addEventListener('click', () => { pause(); jump(plan.to); });
  if (window.ResizeObserver) new ResizeObserver(scheduleDraw).observe(canvas);
  else window.addEventListener('resize', scheduleDraw);

  function renderYear(place, year) {
    pick('year-title').textContent = 'The four turnings in ' + year;
    const table = pick('year');
    table.replaceChildren();
    compareTurnings(place, turnings.getTurningsForYear(year), math, sky).forEach(row => {
      const tr = table.insertRow();
      const heading = document.createElement('th');
      heading.scope = 'row';
      heading.textContent = row.title;
      tr.append(heading);
      const azimuth = tr.insertCell();
      azimuth.textContent = row.bearing == null ? (row.daylight === 24 ? 'Sun stays up' : 'No sunrise') :
        direction(row.bearing) + ' · ' + Math.round(row.bearing) % 360 + '°';
      const daylight = tr.insertCell();
      const minutes = Math.round(row.daylight * 60);
      daylight.textContent = Math.floor(minutes / 60) + 'h ' + String(minutes % 60).padStart(2, '0') + 'm';
      const meter = document.createElement('span');
      meter.className = 'sunpath-daylight-meter';
      meter.style.setProperty('--daylight-length', row.daylight / 24 * 100 + '%');
      meter.setAttribute('aria-hidden', 'true');
      daylight.append(meter);
    });
  }

  async function prepareCard(result) {
    const date = result.sighting.start || result.sunset || new Date(result.from);
    const text = {
      date: dateLabel(result, date),
      title: pick('star').textContent,
      details: visitText(result)
    };
    try {
      const blob = await skyCard(result, text, catalog, math, sky);
      if (plan !== result) return;
      cardUrl = URL.createObjectURL(blob);
      save.href = cardUrl;
      save.hidden = false;
      const file = new File([blob], 'pilgrim-sky-card.png', { type: 'image/png' });
      const payload = { files: [file] };
      if (navigator.canShare?.(payload)) {
        share.hidden = false;
        share.onclick = () => navigator.share(payload).catch(error => {
          if (error.name !== 'AbortError') status.textContent = 'Sharing didn’t open. You can save the card instead.';
        });
      }
    } catch {
      if (plan === result && !cardUrl) status.textContent = 'Couldn’t prepare the sky card for this evening.';
    }
  }

  return { open };
}
