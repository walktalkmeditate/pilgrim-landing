export const fail = (walk, message) => { throw new Error(`${walk.slug}: ${message}`); };

export function rejectParams(walk, screen, params) {
  if (params.length) fail(walk, `${screen} takes no params, got "${params.join(' ')}"`);
}
