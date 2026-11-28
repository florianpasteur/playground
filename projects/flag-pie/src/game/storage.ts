import { localDate } from "./pick.ts";
import { score, type Game } from "./state.ts";

export const STORAGE_KEY = "flagpie.v1";
export const RECENT_LIMIT = 60;
const DAILY_LIMIT = 400;

export interface Settings {
  sound: boolean;
  motion: "system" | "reduce" | "full";
}

export interface Saved {
  settings: Settings;
  stats: { games: number; totalScore: number; missed: Record<string, number> };
  /** Seen puzzle ids, oldest first. */
  recent: string[];
  daily: Record<string, Game>;
  introSeen: boolean;
}

export const defaults = (): Saved => ({
  settings: { sound: true, motion: "system" },
  stats: { games: 0, totalScore: 0, missed: {} },
  recent: [],
  daily: {},
  introSeen: false,
});

type Backend = Pick<Storage, "getItem" | "setItem">;

export interface Store {
  read(): Saved;
  /** Reads the latest data, applies the change and writes it back. */
  update(change: (saved: Saved) => void): Saved;
}

/** Falls back to memory when storage is missing, full or blocked. */
export function createStore(backend: () => Backend | undefined): Store {
  let memory = defaults();
  let broken = false;

  const read = (): Saved => {
    if (!broken) {
      try {
        const raw = backend()?.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<Saved>;
          const base = defaults();
          memory = {
            ...base,
            ...parsed,
            settings: { ...base.settings, ...parsed.settings },
            stats: { ...base.stats, ...parsed.stats },
          };
        }
      } catch {
        // Unreadable data: keep what is in memory.
      }
    }
    return structuredClone(memory);
  };

  return {
    read,
    update(change) {
      const saved = read();
      change(saved);
      memory = saved;
      try {
        const target = backend();
        if (!target) throw new Error("No storage");
        target.setItem(STORAGE_KEY, JSON.stringify(saved));
        broken = false;
      } catch {
        broken = true;
      }
      return structuredClone(saved);
    },
  };
}

export function markSeen(saved: Saved, id: string): void {
  saved.recent = [...saved.recent.filter((other) => other !== id), id].slice(-RECENT_LIMIT);
}

export function saveDaily(saved: Saved, game: Game): void {
  saved.daily[game.date] = game;
  const dates = Object.keys(saved.daily).sort();
  for (const date of dates.slice(0, Math.max(0, dates.length - DAILY_LIMIT))) delete saved.daily[date];
}

/** Adds a finished typed game to the statistics. Self-scored games are left out. */
export function recordResult(saved: Saved, game: Game): Game {
  if (!game.finished || game.recorded || game.mode === "notyping") return game;
  saved.stats.games++;
  saved.stats.totalScore += score(game);
  for (const round of game.rounds) {
    if (!round.solved) saved.stats.missed[round.puzzle] = (saved.stats.missed[round.puzzle] ?? 0) + 1;
  }
  return { ...game, recorded: true };
}

/** Runs of consecutive days with a finished daily game. */
export function streaks(daily: Record<string, Game>, today: string): { current: number; best: number } {
  const dayBefore = (date: string) => {
    const [y, m, d] = date.split("-").map(Number);
    return localDate(new Date(y, m - 1, d - 1));
  };
  const done = new Set(Object.keys(daily).filter((date) => daily[date].finished));
  const runEndingAt = (date: string) => {
    let length = 0;
    for (let day = date; done.has(day); day = dayBefore(day)) length++;
    return length;
  };
  // A streak survives until a whole day has been missed.
  const current = runEndingAt(done.has(today) ? today : dayBefore(today));
  return { current, best: Math.max(0, ...[...done].map(runEndingAt)) };
}
