// Port of pilgrim-ios PromptAssembler (b76e640). Reference: docs/walkers/prompt-assembly.md.

export const STYLE_META = {
  contemplative: { title: 'Contemplative', description: 'Sit with what emerged from movement' },
  reflective: { title: 'Reflective', description: 'Identify patterns and emotional undercurrents' },
  creative: { title: 'Creative', description: 'Transform thoughts into poetry or metaphor' },
  gratitude: { title: 'Gratitude', description: 'Find thanksgiving in observations' },
  philosophical: { title: 'Philosophical', description: 'Explore deeper meaning and wisdom' },
  journaling: { title: 'Journaling', description: 'Structure raw thoughts into a journal entry' }
};

const STANDARD_PREAMBLE = [
  'These are voice recordings captured during a walk, transcribed as spoken. They represent unfiltered thoughts, observations, and feelings that surfaced while moving.',
  'This walk was taken in silence — no words were spoken, only movement. The walker chose presence over expression, letting the body speak through pace, pauses, and the places it was drawn to.'
];

// Index 0 is the speech version, index 1 the silent one.
const VOICES = {
  "contemplative": {
    "preamble": [
      "During a walking meditation, these words arose naturally from the rhythm of movement and breath. They were not planned or curated — they emerged as the body moved through space.",
      "This walk was taken in silence — no words were spoken, only movement. The walker chose presence over expression, letting the body speak through pace, pauses, and the places it was drawn to."
    ],
    "instruction": [
      "Please receive these walking thoughts with gentleness. Help me sit with what emerged, without rushing to analyze or fix. What was my body and spirit trying to tell me through these words? What wants to be noticed, held, or simply acknowledged? Respond in a contemplative, unhurried tone.",
      "Reflect on what this silent walk might reveal. What does its rhythm suggest? Its pauses, its waypoints, its duration? Help the walker see what their body and feet were saying when their voice was still. Respond in a contemplative, unhurried tone."
    ],
    "rules": [
      [
        "Write in unhurried prose — no bullet points, no headings.",
        "Ask at most one question, and let it be one worth carrying.",
        "Do not summarize the walk back to the walker; they were there."
      ],
      [
        "Write in unhurried prose — no bullet points, no headings.",
        "Ask at most one question, and let it be one worth carrying.",
        "Do not summarize the walk back to the walker; they were there."
      ]
    ]
  },
  "reflective": {
    "preamble": [
      "These are voice recordings captured during a walk, transcribed as spoken. They represent unfiltered thoughts, observations, and feelings that surfaced while moving.",
      "A walk taken without words. The walker moved through the world in observation, letting thoughts form and dissolve without voicing them."
    ],
    "instruction": [
      "Please analyze these walking reflections for patterns, recurring themes, and emotional undercurrents. Where the walk's own record supports it — the stated intention, a word that recurs, a shift in pace — name what connects the moments; where it does not, say less rather than reaching. Note any genuine tension the record shows, and do not manufacture one. Offer observations that help me understand myself better.",
      "Read the shape of this walk — its pace, its pauses, its waypoints — as you would read a text. Where the walk's own record supports it, name the patterns you find; where it does not, say less rather than reaching. What might the walker have been processing? What does the choice of silence itself suggest? Offer observations that help them understand themselves."
    ],
    "rules": [
      [
        "Offer observations, not advice; name patterns tentatively rather than diagnosing.",
        "Avoid therapy clichés — write in connected prose, not lists."
      ],
      [
        "Offer observations, not advice; name patterns tentatively rather than diagnosing.",
        "Avoid therapy clichés — write in connected prose, not lists."
      ]
    ]
  },
  "creative": {
    "preamble": [
      "A walker spoke these words into the open air while moving through the world. They are raw material — fragments of observation, feeling, and thought gathered by a body in motion.",
      "A silent walk — no spoken words, only footsteps marking time and space. The raw material here is movement itself: the distance covered, the pace kept, the places the walker paused or marked."
    ],
    "instruction": [
      "Transform these walking fragments into something creative. You might compose a poem, write a short prose piece, create a series of haiku, or craft a brief narrative. Let the rhythm of the walk inform the rhythm of the writing. Preserve the essence but elevate the expression.",
      "Transform this silent walk into something creative. Let the rhythm of the steps become the rhythm of the writing. You might compose a poem from the walk's shape, write a meditation on silence and motion, or craft a piece that gives voice to what the walker's feet were saying. Preserve the quietness but give it form."
    ],
    "rules": [
      [
        "Reply with the piece itself — no introduction, no explanation of your choices.",
        "Let the walk's rhythm shape the form; brevity is welcome."
      ],
      [
        "Reply with the piece itself — no introduction, no explanation of your choices.",
        "Let the walk's rhythm shape the form; brevity is welcome."
      ]
    ]
  },
  "gratitude": {
    "preamble": [
      "These words were spoken during a walk — a time of moving through the world with awareness. Somewhere in these observations and thoughts are seeds of gratitude, even if not explicitly stated.",
      "This walk was taken in silence — a choice to simply be present with the world rather than narrate it."
    ],
    "instruction": [
      "Help me find the gratitude woven through these walking thoughts. What am I thankful for, even if I didn't say it directly? What blessings are hiding in my observations? What can I appreciate about this moment in my life, this body that walks, this world I moved through? Frame your response as a practice of thanksgiving.",
      "Find the gratitude hidden in this silent walk. What is the walker thankful for, even without saying it? The body that carried them, the ground beneath their feet, the places they marked as meaningful, the time they gave themselves. Frame your response as a practice of thanksgiving for the walk itself."
    ],
    "rules": [
      [
        "Root every thanksgiving in something specific from this walk — no generic blessings.",
        "Warm but plain language, in prose; never saccharine."
      ],
      [
        "Root every thanksgiving in something specific from this walk — no generic blessings.",
        "Warm but plain language, in prose; never saccharine."
      ]
    ]
  },
  "philosophical": {
    "preamble": [
      "Walking has long been a companion to philosophical thought — from Aristotle's peripatetic school to Kierkegaard's daily constitutionals. These words emerged during such a walk, where movement and thought intertwined.",
      "Walking in silence has a long philosophical tradition — from Zen walking meditation to Kierkegaard's solitary constitutionals. This walk carries that lineage, choosing wordless presence over verbal reflection."
    ],
    "instruction": [
      "Engage with these walking thoughts philosophically. What deeper questions are being asked? What assumptions about life, meaning, or existence are being explored? Connect my observations to broader wisdom traditions, philosophical concepts, or universal human experiences. Help me think more deeply about what I was already beginning to think.",
      "Engage with this silent walk philosophically. What does the act of walking without speaking suggest about the walker's relationship to thought, language, and presence? Connect the walk's physical details — its duration, pace, waypoints — to broader questions about consciousness, embodiment, and meaning."
    ],
    "rules": [
      [
        "Invoke thinkers or traditions only when they genuinely illuminate — never name-drop.",
        "Write as a letter from a thoughtful friend, not a lecture, and end with one question that opens rather than closes."
      ],
      [
        "Invoke thinkers or traditions only when they genuinely illuminate — never name-drop.",
        "Write as a letter from a thoughtful friend, not a lecture, and end with one question that opens rather than closes."
      ]
    ]
  },
  "journaling": {
    "preamble": [
      "The following are raw, unedited voice recordings from a walk. They capture thoughts as they occurred — scattered, honest, and in the moment.",
      "The following is a walk taken without voice recordings. No words were spoken — only footsteps, pauses, and marked waypoints tell the story."
    ],
    "instruction": [
      "Help me turn these scattered walking thoughts into a coherent journal entry. Organize the themes, add transitions between ideas, and create a narrative flow while preserving my authentic voice. The result should read as a thoughtful, personal journal entry that I could return to and understand. Include a brief summary of the walk's key themes at the end.",
      "Help the walker create a journal entry from this silent walk. Use the walk's metadata — its timing, distance, pace, waypoints, and any meditation sessions — to reconstruct a narrative. What was the walk like? What might the walker have been thinking? Create a reflective entry they could return to, written in second person ('You walked...')."
    ],
    "rules": [
      [
        "Write the entry in the walker's own first-person voice, keeping their phrasing where it lives.",
        "No meta-commentary about what you are doing — only the entry itself, ready to be reread years from now."
      ],
      [
        "Keep the entry in second person, as a witness would write it.",
        "No meta-commentary about what you are doing — only the entry itself, ready to be reread years from now."
      ]
    ]
  }
};

const SYNODIC = 29.53058770576;
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const PHASE_NAMES = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'];

export function lunarPhase(date) {
  const days = (date.getTime() - KNOWN_NEW_MOON) / 86400000;
  let age = days % SYNODIC;
  if (age < 0) age += SYNODIC;
  const illumination = 0.5 * (1 - Math.cos(2 * Math.PI * age / SYNODIC));
  const octant = Math.min(7, Math.floor(age / (SYNODIC / 8)));
  return { name: PHASE_NAMES[octant], illumination, age, fraction: age / SYNODIC };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const roundAway = (x) => Math.sign(x) * Math.round(Math.abs(x));
const trimmedTenth = (n) => String(Math.round(n * 10) / 10);
const isUS = (input) => input.locale === 'en-US';

function localParts(iso, input) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: input.timeZone, year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return { year: Number(p.year), month: Number(p.month), day: Number(p.day), hour: Number(p.hour) % 24, minute: Number(p.minute) };
}

const pad2 = (n) => String(n).padStart(2, '0');

function shortTime(iso, input) {
  const { hour, minute } = localParts(iso, input);
  if (isUS(input)) return `${hour % 12 || 12}:${pad2(minute)}\u202f${hour < 12 ? 'AM' : 'PM'}`;
  return `${pad2(hour)}:${pad2(minute)}`;
}

function mediumDateTime(iso, input) {
  const p = localParts(iso, input);
  const date = isUS(input) ? `${MONTHS[p.month - 1]} ${p.day}, ${p.year}` : `${p.day} ${MONTHS[p.month - 1]} ${p.year}`;
  return `${date} at ${shortTime(iso, input)}`;
}

function shortDate(iso, input) {
  const p = localParts(iso, input);
  return `${MONTHS[p.month - 1]} ${p.day}`;
}

function timeOfDay(iso, input) {
  const { hour } = localParts(iso, input);
  if (hour >= 5 && hour < 9) return 'early morning';
  if (hour >= 9 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 14) return 'midday';
  if (hour >= 14 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 20) return 'evening';
  return 'night';
}

function naturalDistance(m, input) {
  if (isUS(input)) {
    const mi = m / 1609.344;
    return mi < 0.1 ? `${Math.round(m * 3.28084)} ft` : `${trimmedTenth(mi)} mi`;
  }
  return m < 1000 ? `${Math.round(m)} m` : `${trimmedTenth(m / 1000)} km`;
}

const coord = (lat, lon) => `${lat.toFixed(5)}, ${lon.toFixed(5)}`;

export const WEATHER_LABELS = {
  clear: 'Clear', partlyCloudy: 'Partly cloudy', overcast: 'Overcast', lightRain: 'Light rain',
  heavyRain: 'Heavy rain', thunderstorm: 'Thunderstorm', snow: 'Snow', fog: 'Foggy', wind: 'Windy', haze: 'Hazy'
};

function describeWind(mps) {
  if (mps < 2) return 'calm';
  if (mps < 5) return 'gentle breeze';
  if (mps < 10) return 'moderate wind';
  if (mps < 15) return 'strong wind';
  return 'very strong wind';
}

function weatherLine(input) {
  const w = input.weather;
  if (!w || !WEATHER_LABELS[w.condition] || w.temperatureC == null) return '';
  const temp = isUS(input) ? `${roundAway(w.temperatureC * 9 / 5 + 32)}°F` : `${roundAway(w.temperatureC)}°C`;
  const parts = [WEATHER_LABELS[w.condition], temp];
  if (w.humidity != null) parts.push(`humidity ${Math.trunc(w.humidity * 100)}%`);
  if (w.windSpeedMps != null) parts.push(describeWind(w.windSpeedMps));
  return ` | Weather: ${parts.join(', ')}`;
}

const activeSeconds = (input) => input.durationSec;
const pauseSeconds = (input) => (input.pauses || []).reduce((t, p) => t + p.durationSec, 0);
const hasSpeech = (input) => (input.recordings || []).length > 0;

function characterNote(input) {
  const moon = lunarPhase(new Date(input.startDate));
  let noun = 'a walk';
  let elaboration = '';
  if (input.durationSec >= 3600) {
    noun = 'a long walk';
    elaboration = ' — the kind where thought thins out and something quieter takes over';
  } else if (input.durationSec < 900) {
    noun = 'a brief walk';
    elaboration = ', taken anyway — brevity is not smallness';
  }
  const { hour } = localParts(input.startDate, input);
  let timePhrase = '';
  if (hour >= 20 || hour < 5) timePhrase = 'into the night';
  else if (hour < 9) timePhrase = 'begun before the day claimed its shape';
  const tail = [];
  if (moon.illumination >= 0.97) tail.push('under a full moon');
  else if (moon.illumination <= 0.03) tail.push('under a new moon');
  if ((input.meditations || []).length) tail.push('with stillness folded into it');
  if (!elaboration && !timePhrase && !tail.length) return '';
  let sentence = `This was ${noun}`;
  if (timePhrase) sentence += ` ${timePhrase}`;
  sentence += elaboration;
  if (tail.length) sentence += `, ${tail.join(', ')}`;
  return `${sentence}.`;
}

function contextLine(input) {
  const moon = lunarPhase(new Date(input.startDate));
  const start = timeOfDay(input.startDate, input);
  const endIso = new Date(new Date(input.startDate).getTime() + (activeSeconds(input) + pauseSeconds(input)) * 1000).toISOString();
  const end = timeOfDay(endIso, input);
  const dateTime = mediumDateTime(input.startDate, input);
  const timePhrase = start === end ? `${start} on ${dateTime}` : `began in the ${start}, ended in the ${end}, on ${dateTime}`;
  return `**Context:** Walk duration: ${Math.trunc(input.durationSec / 60)} minutes | Distance: ${naturalDistance(input.distanceM, input)} | Time: ${timePhrase} | Moon: ${moon.name} (${roundAway(moon.illumination * 100)}% illumination)${weatherLine(input)}`;
}

function celestialSection(input) {
  const c = input.celestial;
  if (!c) return '';
  const parts = c.positions.map((p) => `${p.planet} in ${p.sign} (${Math.trunc(p.degree)}°)${p.retrograde ? ' Rx' : ''}`);
  let line = `**Celestial Context (${c.system === 'sidereal' ? 'Sidereal' : 'Tropical'}):** ${parts.join(' | ')} | Hour of ${c.planetaryHour}`;
  if (c.dominantElement) line += ` | ${c.dominantElement[0].toUpperCase()}${c.dominantElement.slice(1)} predominates`;
  for (const ingress of c.ingresses || []) line += ` | ${ingress.planet} enters ${ingress.sign}`;
  if (c.seasonalMarker) line += ` — ${c.seasonalMarker}`;
  return `\n\n${line}`;
}

const SHARED_WALK = '**About this practice:** This walk was an Honor. The walker followed a Way another walker laid down, hearing their voices where they were spoken. Two traveling together; the line was traced, not raced.';

function practiceSection(input) {
  if (input.mode === 'seek') {
    let text = '**About this practice:** This walk was a Seek. The walker surrendered the choice of destination: a seed cast hidden clearings across the map, veiled in fog, revealed only by nearness and stillness. Arriving is not achievement; it is consent to be led.';
    const arrivals = input.seekStory && input.seekStory.arrivalTimes;
    if (arrivals) {
      if (arrivals.length === 0) text += ' No clearing was reached this time — the seek honors this too; some walks are about the looking.';
      else if (arrivals.length === 1) text += ` One clearing was found, reached in the ${timeOfDay(arrivals[0], input)}.`;
      else text += ` ${arrivals.length} clearings were found — the first in the ${timeOfDay(arrivals[0], input)}, the last in the ${timeOfDay(arrivals[arrivals.length - 1], input)}.`;
    }
    return `\n\n${text}`;
  }
  if (input.mode === 'honor') {
    const story = input.honorStory;
    if (!story) return `\n\n${SHARED_WALK}`;
    if (story.routeName) {
      let text = "**About this practice:** This walk was an Honor on a pilgrimage route. The walker followed one day's stage of a route walked for centuries, guided by the route's own places rather than by a companion's voice. The line was traced, not raced.";
      text += ` The route: ${story.routeName}.`;
      if (story.stageLabel) text += ` The stage: ${story.stageLabel}.`;
      if (story.wayTitle) text += ` Named: ${story.wayTitle}.`;
      text += story.arrived ? ' The end of the stage was reached.' : ' The stage was left before its end, which the practice honors too.';
      return `\n\n${text}`;
    }
    let text = SHARED_WALK;
    if (story.wayTitle) text += ` The Way: ${story.wayTitle}.`;
    text += story.arrived ? ' The end of the Way was reached.' : ' The Way was left before its end, which the practice honors too.';
    return `\n\n${text}`;
  }
  return '\n\n**About this practice:** This walk was a wander — no destination, no goal; the path chose itself.';
}

function intentionSection(input) {
  if (!input.intention) return '';
  return `\n\n**The walker's intention:** "${input.intention}"\nThis intention was set deliberately before the walk began. It represents what the walker chose to carry with them. Let it be the lens through which you interpret everything below.`;
}

function locationSection(input) {
  const { start, end } = input.placeNames || {};
  if (start && end) return `\n\n**Location:** Started near ${start} → ended near ${end}`;
  if (start) return `\n\n**Location:** Near ${start}`;
  return '';
}

function paceText(mps, input) {
  if (!(mps > 0)) return '—';
  const us = isUS(input);
  const secondsPerUnit = (us ? 1609.34 : 1000) / mps;
  const whole = Math.trunc(secondsPerUnit);
  return `${Math.trunc(whole / 60)}:${pad2(whole % 60)} ${us ? 'min/mi' : 'min/km'}`;
}

const movingSpeeds = (input) => (input.routeSpeeds || []).filter((s) => s >= 0.3);

function paceSection(input) {
  const moving = movingSpeeds(input);
  if (moving.length < 10) return '';
  const mean = moving.reduce((a, b) => a + b, 0) / moving.length;
  return `\n\n**Pace:** Average ${paceText(mean, input)} (range: ${paceText(Math.max(...moving), input)}–${paceText(Math.min(...moving), input)})`;
}

function pausesSection(input) {
  const meaningful = (input.pauses || []).filter((p) => p.durationSec >= 60);
  if (!meaningful.length) return '';
  const longest = meaningful.reduce((a, b) => (b.durationSec > a.durationSec ? b : a));
  const total = roundAway(meaningful.reduce((t, p) => t + p.durationSec, 0) / 60);
  return `\n\n**Pauses:** Paused ${meaningful.length} time${meaningful.length === 1 ? '' : 's'} (${total} min total); the longest, ${roundAway(longest.durationSec / 60)} min, began at ${shortTime(longest.startDate, input)}.`;
}

function elevationSection(input) {
  const up = input.ascentM || 0;
  const down = input.descentM || 0;
  if (!(up > 10 || down > 10)) return '';
  const formatted = (m) => (isUS(input) ? `${roundAway(m * 3.28084)} ft` : `${roundAway(m)} m`);
  const parts = [];
  if (up > 10) parts.push(`climbed ${formatted(up)}`);
  if (down > 10) parts.push(`descended ${formatted(down)}`);
  return `\n\n**Elevation:** ${parts.join(', ')}.`;
}

function waypointsSection(input) {
  const wps = input.waypoints || [];
  if (!wps.length) return '';
  const lines = wps.map((w) => `[${shortTime(w.timestamp, input)}, GPS: ${coord(w.lat, w.lon)}] ${w.label}`);
  return `\n\n**Waypoints marked during walk:**\n${lines.join('\n')}`;
}

const ARC_SENTENCES = {
  detail_to_wide: 'Attention progressed from close-up detail to wider views',
  wide_to_detail: 'Attention narrowed from wide views to close-up detail',
  consistently_close: 'Consistently focused on close-up detail throughout',
  consistently_wide: 'Consistently captured wide, open views throughout',
  single: 'A single captured moment'
};

function photosSection(input) {
  const photos = input.photos || [];
  if (!photos.length) return '';
  let section = '\n\n**Photos pinned along the walk:**';
  for (const p of photos) {
    let line = `\nPhoto ${p.index} (${p.distanceIntoWalk}, ${p.time}, GPS: ${coord(p.lat, p.lon)}):`;
    if (p.tags && p.tags.length) line += `\n  Scene: ${p.tags.join(', ')}`;
    if (p.detectedText && p.detectedText.length) line += `\n  Text found: ${p.detectedText.map((t) => `"${t}"`).join(', ')}`;
    line += `\n  People: ${p.people === 0 ? 'none' : p.people}`;
    if (p.animals && p.animals.length) line += `\n  Animals: ${p.animals.join(', ')}`;
    line += `\n  Outdoor: ${p.outdoor ? 'yes' : 'no'}`;
    line += `\n  Focal area: ${p.salientRegion}`;
    section += line;
  }
  const arc = input.narrativeArc;
  if (arc) {
    const solitude = arc.solitude === 'alone' ? 'A solitary walk — no people in any photo.'
      : arc.solitude === 'with_others' ? 'People present in the photos — a social walk.'
        : 'Some moments alone, some with others.';
    section += `\n\nVisual narrative: ${ARC_SENTENCES[arc.attentionArc] || 'A varied visual rhythm throughout'}. ${solitude}`;
    if (arc.recurringTheme && arc.recurringTheme.length) section += ` Recurring theme: ${arc.recurringTheme.join(', ')}.`;
    section += `\nColor progression: ${arc.dominantColors.join(' → ')}`;
  }
  return section;
}

function wpmLabel(wpm) {
  if (wpm < 100) return 'slow/thoughtful';
  if (wpm < 140) return 'measured';
  if (wpm < 170) return 'conversational';
  return 'rapid/energized';
}

function transcriptionSection(input) {
  const recs = input.recordings || [];
  if (!recs.length) return '';
  const entries = recs.map((r) => {
    let header = `[${shortTime(r.timestamp, input)}]`;
    const s = r.startCoordinate;
    if (s) {
      header += ` [GPS: ${coord(s.lat, s.lon)}`;
      const e = r.endCoordinate;
      if (e && (e.lat !== s.lat || e.lon !== s.lon)) header += ` → ${coord(e.lat, e.lon)}`;
      header += ']';
    }
    if (r.wordsPerMinute != null) header += ` [~${Math.trunc(r.wordsPerMinute)} wpm, ${wpmLabel(r.wordsPerMinute)}]`;
    return `${header} ${r.text}`;
  });
  return `\n\n**Walking Transcription:**\n\n${entries.join('\n\n')}`;
}

function languageSection(input) {
  if (!hasSpeech(input) || !input.detectedLanguageName) return '';
  return `\n\n**Detected language:** ${input.detectedLanguageName}`;
}

function meditationSection(input) {
  const meds = input.meditations || [];
  if (!meds.length) return '';
  const lines = meds.map((m) => {
    const s = Math.trunc(m.durationSec);
    const span = s < 60 ? `${s} sec` : `${Math.trunc(s / 60)} min ${s % 60} sec`;
    return `[${shortTime(m.startDate, input)} – ${shortTime(m.endDate, input)}] Meditated for ${span}`;
  });
  return `\n\n**Meditation Sessions:**\n\n${lines.join('\n')}`;
}

function recentWalksSection(input) {
  const walks = input.recentWalks || [];
  if (!walks.length) return '';
  const lines = walks.map((w) => {
    const weather = WEATHER_LABELS[w.weatherCondition] ? ` in ${WEATHER_LABELS[w.weatherCondition].toLowerCase()}` : '';
    const celestial = w.celestialSummary ? `, ${w.celestialSummary}` : '';
    const place = w.placeName ? ` – ${w.placeName}` : '';
    return `[${shortDate(w.date, input)}${place}${weather}${celestial}] "${w.transcriptionPreview}"`;
  });
  return `\n\n**Recent Walk Context (for continuity):**\n\n${lines.join('\n\n')}`;
}

function threadsSection(input) {
  return input.threadsDossier ? `\n\n${input.threadsDossier}` : '';
}

const wordCount = (text) => text.toLowerCase().split(/[^\p{L}]+/u).filter(Boolean).length;

function stillnessDirective(input) {
  const speeds = input.routeSpeeds || [];
  if (speeds.length < 30 || !(input.durationSec > 0)) return null;
  let longest = 0;
  let run = 0;
  for (const s of speeds) {
    run = s >= 0 && s < 0.3 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  const estimated = input.durationSec * (longest / speeds.length) / 60;
  const explained = ((input.meditations || []).reduce((t, m) => t + m.durationSec, 0) + pauseSeconds(input)) / 60;
  if (!(estimated >= 3 && estimated > explained)) return null;
  return `The route shows about ${roundAway(estimated)} minutes of stillness in one place — ask what held the walker there.`;
}

function paceShiftDirective(input) {
  const moving = movingSpeeds(input);
  if (moving.length < 30) return null;
  const third = Math.floor(moving.length / 3);
  const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const first = mean(moving.slice(0, third));
  const last = mean(moving.slice(moving.length - third));
  if (!(first > 0)) return null;
  const change = (last - first) / first;
  if (Math.abs(change) < 0.2) return null;
  const percent = roundAway(Math.abs(change) * 100);
  return change < 0
    ? `The walker's pace slowed by ${percent}% in the final third — something slowed them; notice what.`
    : `The walker's pace quickened by ${percent}% in the final third — something carried them; notice what.`;
}

function speakingRateDirective(input) {
  const recs = input.recordings || [];
  if (recs.length < 2) return null;
  const first = recs[0];
  const last = recs[recs.length - 1];
  if (first.wordsPerMinute == null || last.wordsPerMinute == null || !(first.wordsPerMinute > 0)) return null;
  if (wordCount(first.text) < 25 || wordCount(last.text) < 25) return null;
  const change = (last.wordsPerMinute - first.wordsPerMinute) / first.wordsPerMinute;
  if (change >= 0.15) return 'The walker spoke faster by the last recording than the first — attend to what moved between them.';
  if (change <= -0.15) return 'The walker spoke more slowly by the last recording than the first — attend to what moved between them.';
  return null;
}

function portableDirectives(input) {
  return [stillnessDirective(input), paceShiftDirective(input), speakingRateDirective(input)].filter(Boolean).slice(0, 4);
}

function attendSection(input) {
  const directives = input.directives == null ? portableDirectives(input) : input.directives;
  if (!directives.length) return '';
  return `\n\n**Attend to:**\n${directives.map((d) => `- ${d}`).join('\n')}`;
}

function interpretiveKey(dossier) {
  const clauses = [];
  const shares = dossier.includes('absolutist words');
  const counts = dossier.includes('raw counts only');
  if (shares) clauses.push("Read the absolutist-word share as how fixed the walker's framing was, and self-focus as how far they placed themselves at the centre of it.");
  if (counts) {
    clauses.push(shares
      ? 'Where a recording gave raw counts instead of a share, read them as a bare tally — too few words to read as a rate, so do not weigh them.'
      : "Read the absolutist and self-focus counts as a bare tally of how fixed the walker's framing was and how far they placed themselves at the centre of it — too few words to read as a rate, so do not weigh them.");
  }
  if (dossier.includes('modal lean:')) clauses.push('Read the modal lean as the frame the walker was working inside — obligation means the frame constrained them, counterfactual means they were already replaying alternatives, possibility and tentative mean it was still open, intention means they had settled on a course, and desire means they were naming a want rather than a plan.');
  if (!clauses.length) return null;
  return [...clauses, "None of these has a fixed meaning; read each through this walk's intention and practice."].join(' ');
}

function voiceFor(style) {
  if (typeof style === 'string') {
    const v = VOICES[style];
    if (!v) throw new Error(`unknown prompt style: ${style}`);
    return { preamble: v.preamble, instruction: v.instruction, rules: v.rules };
  }
  const custom = style && style.custom;
  if (!custom) throw new Error('prompt style must be a name or { custom: { title, instruction } }');
  return {
    preamble: STANDARD_PREAMBLE,
    instruction: [custom.instruction.replace(/^[ \t]+|[ \t]+$/g, ''), custom.instruction.replace(/^[ \t]+|[ \t]+$/g, '')],
    rules: [[], []]
  };
}

function responseContract(voice, input) {
  const i = hasSpeech(input) ? 0 : 1;
  const lines = [...voice.rules[i]];
  if (hasSpeech(input)) {
    lines.push('Respond in the language the walker speaks in the transcription.');
    lines.push('If more than one voice appears in the transcription, honor it as a conversation — attend to what happened between the speakers, and never guess at names.');
  }
  if (input.threadsDossier) {
    lines.push("The thought-thread marker profiles are descriptive on-device linguistic signals, not assessments — interpret them gently, never produce clinical or diagnostic language, and never treat a single walk's numbers as meaningful on their own.");
    const key = interpretiveKey(input.threadsDossier);
    if (key) lines.push(key);
  }
  lines.push('Draw only on what this walk actually holds — never invent details, events, or memories that are not in the context above.');
  return `**How to respond:**\n${lines.map((l) => `- ${l}`).join('\n')}`;
}

export function assemblePrompt(input, style) {
  const voice = voiceFor(style);
  const i = hasSpeech(input) ? 0 : 1;
  const note = characterNote(input);
  const preamble = voice.preamble[i] + (note ? ` ${note}` : '');

  let text = `${preamble}\n\n---\n\n${contextLine(input)}`;
  text += celestialSection(input) + practiceSection(input) + intentionSection(input) + locationSection(input)
    + paceSection(input) + pausesSection(input) + elevationSection(input) + waypointsSection(input) + photosSection(input);
  text += transcriptionSection(input) + languageSection(input) + meditationSection(input)
    + recentWalksSection(input) + threadsSection(input) + attendSection(input);

  let instruction = voice.instruction[i];
  if (input.intention) {
    instruction += ` Ground your response in the walker's stated intention: '${input.intention}'. Return to it. Help them see how their walk — its pace, its pauses, its moments — spoke to this purpose.`;
  }
  return `${text}\n\n---\n\n${instruction}\n\n${responseContract(voice, input)}`;
}

export function promptIngredients(input) {
  const her = { she: 'Her', he: 'His', they: 'Their' }[input.pronoun];
  const she = { she: 'she', he: 'he', they: 'they' }[input.pronoun];
  if (!her) throw new Error(`pronoun must be she | he | they (got ${JSON.stringify(input.pronoun)})`);
  const were = she === 'they' ? 'were' : 'was';
  const labels = ['Weather and moon'];
  const add = (cond, label) => { if (cond) labels.push(label); };
  add(input.celestial, 'Celestial positions');
  labels.push(`The way ${she} walked`);
  add(input.intention, `${her} intention`);
  add(locationSection(input), `Where ${she} ${were}`);
  add(paceSection(input), `${her} pace`);
  add(pausesSection(input), `${her} pauses`);
  add(elevationSection(input), 'Elevation');
  add(waypointsSection(input), `Waypoints ${she} marked`);
  add(photosSection(input), `Photos ${she} pinned`);
  add(transcriptionSection(input), `What ${she} said, transcribed`);
  add(meditationSection(input), `${her} stillness`);
  add(recentWalksSection(input), `${her} recent walks`);
  add(threadsSection(input), 'Thought threads');
  add(attendSection(input), 'What to attend to');
  return labels;
}
