/**
 * The exercise catalog belongs to the app, not to each person (item 15; Matheus, 01/12/2026):
 * everyone reads the same 235 exercises from the code, and an account keeps only the exercises
 * the person created.
 *
 * Each catalog exercise has one stable id, the same on every device and account, computed from
 * its catalog id: plans and sessions point at it.
 *
 * Pure: no stores, storage or network.
 */

/** 128-bit string hash (cyrb128): deterministic, fast, and plenty for a few hundred ids. */
function hash128(text: string): [number, number, number, number] {
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
  for (let i = 0; i < text.length; i++) {
    const k = text.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4; h2 ^= h1; h3 ^= h1; h4 ^= h1;
  return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
}

/** The stable id of a catalog exercise: UUID v4-shaped (the native module requires it), from its catalog id. */
export function stableExerciseId(catalogId: string): `${string}-${string}-${string}-${string}-${string}` {
  const hex = hash128(`conselho-elemental/exercise/${catalogId}`).map(part => part.toString(16).padStart(8, '0')).join('').split('');
  hex[12] = '4';
  hex[16] = '89ab'[parseInt(hex[16], 16) & 3];
  const s = hex.join('');
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}
