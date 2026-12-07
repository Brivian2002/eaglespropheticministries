/**
 * Older deployments stored settings in a TEXT column while newer code writes
 * JSONB values. Decode valid JSON text at read time; never mutate stored data.
 */
export function deserializeSettingValue(value: unknown): unknown {
  if (typeof value !== "string") return value;

  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}
