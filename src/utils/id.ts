let counter = 0;

/**
 * Generates a collision-resistant, URL-safe identifier with a readable prefix.
 * Kept dependency-free so it also works in Node-based tests.
 */
export function createId(prefix: string): string {
  counter = (counter + 1) % 1296;
  const time = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 10);
  const seq = counter.toString(36).padStart(2, '0');
  return `${prefix}_${time}${seq}${random}`;
}
