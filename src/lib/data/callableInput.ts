/**
 * Firebase's callable serializer turns top-level `undefined` values into `null`.
 * Optional server schemas reject `null`, so strip unset fields before sending.
 */
export function definedFields(data: unknown): unknown {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return data
  return Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined))
}
