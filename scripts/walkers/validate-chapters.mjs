import { renderChapterBody } from './chapter.mjs';
import { localDate } from './walk-schema.mjs';
import { turningForDate } from './turnings.mjs';
import { validateScreens } from './screens/validate.mjs';

export function validateChapters(chapters) {
  const slugs = new Set(chapters.map((c) => c.walk.slug));
  const errors = [];
  const numbers = new Map();
  const turnings = new Map();
  for (const { walk } of chapters) {
    if (numbers.has(walk.chapter)) errors.push(`${walk.slug}: chapter ${walk.chapter} is already taken by ${numbers.get(walk.chapter)}`);
    else numbers.set(walk.chapter, walk.slug);
    const date = localDate(walk.start, walk.place.timeZone);
    const month = Number(date.slice(5, 7));
    if (month !== walk.chapter) errors.push(`${walk.slug}: chapter ${walk.chapter} does not match the walk's local month ${month} (${date})`);
    const turning = turningForDate(date, walk.place.timeZone);
    if (turning) {
      if (turnings.has(turning.key)) errors.push(`${walk.slug}: shares the turning ${turning.key} with ${turnings.get(turning.key)}`);
      else turnings.set(turning.key, walk.slug);
    }
  }
  for (const { walk, screens } of chapters) {
    try { validateScreens(walk.slug, screens); } catch (e) { errors.push(e.message); }
  }
  for (const { walk, sourceHtml } of chapters) {
    for (const c of walk.crossings) {
      if (!slugs.has(c.with)) errors.push(`${walk.slug}: walk.json crossings names "${c.with}", which is not a chapter`);
    }
    const body = renderChapterBody(sourceHtml, walk);
    for (const to of body.crosses) {
      if (!slugs.has(to)) errors.push(`${walk.slug}: chapter.html <cross to="${to}"> names a chapter that does not exist`);
    }
    for (const s of body.sounds) {
      if (!walk.sounds.some((d) => d.kind === s.kind && d.id === s.id)) {
        errors.push(`${walk.slug}: chapter.html <sound kind="${s.kind}" id="${s.id}"> is not in walk.json sounds`);
      }
    }
  }
  return errors;
}
