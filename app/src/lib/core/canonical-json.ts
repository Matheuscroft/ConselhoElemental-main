type Data = Record<string, unknown>;
const record = (value: unknown): value is Data => !!value && typeof value === 'object' && !Array.isArray(value);

/**
 * JSON with the keys of every object sorted and `undefined` fields left out,
 * so two values with the same content give the same text whatever order their
 * keys were written in. `undefined` inside an array becomes `null`, as in
 * `JSON.stringify`.
 *
 * The one copy for the whole app: the account merge, format 2 and the record
 * sync all compare through it, so a change here changes every comparison at once.
 */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(item => canonicalJson(item === undefined ? null : item)).join(',')}]`;
  if (record(value)) return `{${Object.keys(value).filter(key => value[key] !== undefined).sort().map(key => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
  return JSON.stringify(value) ?? 'null';
}
