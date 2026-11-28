import type { Country } from "./types.ts";

/** Ignores case, accents, spaces and punctuation. */
export function normalise(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "");
}

export interface Entry {
  code: string;
  name: string;
  /** Normalised name first, then aliases. */
  keys: string[];
  /** Normalised tails starting at each later word, such as "korea" for "South Korea". */
  words: string[];
}

export function buildIndex(countries: Record<string, Country>): Entry[] {
  return Object.entries(countries).map(([code, { name, aliases }]) => {
    const labels = [name, ...aliases];
    return {
      code,
      name,
      keys: labels.map(normalise),
      words: labels.flatMap((label) => {
        const parts = label.split(/[\s'’-]+/);
        return parts.slice(1).map((_, i) => normalise(parts.slice(i + 1).join("")));
      }),
    };
  });
}

/** Countries matching what was typed, best first. Never looks at colours. */
export function suggest(index: readonly Entry[], query: string, limit = 6): Entry[] {
  const q = normalise(query);
  if (!q) return [];
  const rank = ({ keys, words }: Entry) => {
    if (keys.includes(q)) return 0;
    if (keys[0].startsWith(q)) return 1;
    if (keys.some((key) => key.startsWith(q))) return 2;
    if (words.some((word) => word.startsWith(q))) return 3;
    if (keys.some((key) => key.includes(q))) return 4;
    return null;
  };
  return index
    .map((entry) => ({ entry, score: rank(entry) }))
    .filter((r): r is { entry: Entry; score: number } => r.score !== null)
    .sort((a, b) => a.score - b.score || a.entry.name.localeCompare(b.entry.name))
    .slice(0, limit)
    .map((r) => r.entry);
}

/** The country named exactly by `text`, by name or alias. */
export function resolve(index: readonly Entry[], text: string): string | null {
  const q = normalise(text);
  if (!q) return null;
  return index.find((entry) => entry.keys.includes(q))?.code ?? null;
}
