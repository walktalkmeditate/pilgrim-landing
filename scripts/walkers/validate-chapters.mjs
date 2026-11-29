import { renderChapterBody } from './chapter.mjs';

export function validateChapters(chapters) {
  const slugs = new Set(chapters.map((c) => c.walk.slug));
  const errors = [];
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
