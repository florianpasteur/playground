import { seeded, shuffle, type Random } from "./random.ts";
import type { Difficulty, FlagData, Puzzle } from "./types.ts";

export const PLAN: [Difficulty, number][] = [
  ["easy", 4],
  ["medium", 4],
  ["hard", 2],
];
export const ROUNDS = PLAN.reduce((sum, [, count]) => sum + count, 0);

/**
 * Puzzle ids for one game, easy first. `recent` lists seen puzzles, oldest first.
 * They are avoided unless a difficulty runs short, then the oldest come back first.
 */
export function pickPuzzles(puzzles: readonly Puzzle[], random: Random, recent: readonly string[] = []): string[] {
  const seen = new Map(recent.map((id, index) => [id, index]));
  return PLAN.flatMap(([difficulty, count]) => {
    const pool = shuffle(
      puzzles.filter((p) => p.difficulty === difficulty).map((p) => p.id),
      random,
    );
    const unseen = pool.filter((id) => !seen.has(id));
    const oldest = pool.filter((id) => seen.has(id)).sort((a, b) => seen.get(a)! - seen.get(b)!);
    return [...unseen, ...oldest].slice(0, count);
  });
}

export function dailyPuzzles(data: FlagData, date: string): string[] {
  return pickPuzzles(data.puzzles, seeded(`${date}|v${data.version}`));
}

/** The player's local calendar date as YYYY-MM-DD. */
export function localDate(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
