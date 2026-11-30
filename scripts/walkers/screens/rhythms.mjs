// The app's breath rhythms (BreathRhythm.all): name, pattern, description.
// UserPreferences.breathRhythm is one preference, shared by Meditation Options and Settings → Sounds.
export const RHYTHMS = [['Calm', '5 / 7', 'Long exhale for gentle relaxation'], ['Equal', '4 / 4', 'Balanced and simple'],
  ['Relaxing', '4-7-8', 'Deep relaxation with held breath'], ['Box', '4-4-4-4', 'Four equal phases for focus'],
  ['Coherent', '5 / 5', 'Heart rate variability training'], ['Deep calm', '3 / 6', 'Short inhale, slow release'],
  ['None', '—', 'Still focus point, open meditation']];
export const rhythmSlug = (name) => name.toLowerCase().replace(/ /g, '-');
export const RHYTHM_SLUGS = RHYTHMS.map(([name]) => rhythmSlug(name));
