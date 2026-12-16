/**
 * Compact label for a resource name: the initial of each word, with numbers
 * kept whole. "Bay 1" -> "B1", "Oliver Smith" -> "OS", "Bay 12" -> "B12".
 */
export function shortName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => (/^\d+$/.test(word) ? word : word[0].toUpperCase()))
    .join('');
}
