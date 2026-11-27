export function normalizeTagName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase().slice(0, 32);
}

/** Splits a comma separated tag input into unique, normalized names. */
export function parseTagInput(input: string | string[] | null | undefined): string[] {
  if (!input) return [];
  const raw = Array.isArray(input) ? input : input.split(',');
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    const normalized = normalizeTagName(item);
    if (normalized.length === 0 || seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(normalized);
  }
  return result.slice(0, 10);
}
