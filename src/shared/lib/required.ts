/** Returns a value the code cannot work without, or fails at once with a message naming it. */
export function required<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) throw new Error(`Élément manquant : ${what}.`);
  return value;
}
