/**
 * Normalize a meal name for correction matching:
 * lowercase, drop parentheticals, strip punctuation, collapse whitespace, and
 * naively singularize words so "Chicken Stir Fry (Tuesday)" and "chicken stir
 * fries" both map to "chicken stir fry".
 */
export function normalizeFoodName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ') // drop parenthetical notes
    .replace(/[^a-z0-9\s]/g, ' ') // strip punctuation
    .replace(/\s+/g, ' ')
    .trim();

  return base
    .split(' ')
    .map(singularize)
    .filter(Boolean)
    .join(' ');
}

function singularize(word: string): string {
  if (word.length <= 3) return word;
  if (word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.endsWith('sses') || word.endsWith('ches') || word.endsWith('shes')) {
    return word.slice(0, -2);
  }
  if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}
