import { describe, expect, it } from "vitest";
import raw from "../src/data/puzzles.json";
import { buildIndex, resolve, suggest } from "../src/game/answer.ts";
import { colourName } from "../src/game/colour.ts";
import { decodeChallenge, encodeChallenge, shareText } from "../src/game/links.ts";
import { dailyPuzzles, localDate, pickPuzzles, PLAN, ROUNDS } from "../src/game/pick.ts";
import { seeded } from "../src/game/random.ts";
import { createGame, currentRound, guess, judge, next, reveal, score, skip, type Game } from "../src/game/state.ts";
import { createStore, markSeen, recordResult, saveDaily, STORAGE_KEY, streaks } from "../src/game/storage.ts";
import type { FlagData } from "../src/game/types.ts";

const data = raw as FlagData;
const byId = new Map(data.puzzles.map((p) => [p.id, p]));
const puzzleWith = (code: string) => data.puzzles.find((p) => p.flags.includes(code))!;
const index = buildIndex(data.countries);
const ids = dailyPuzzles(data, "2026-11-28");

describe("answers", () => {
  it.each(["cote divoire", "Côte d'Ivoire", "ivory coast", "  IVORY-COAST "])("accepts %s", (text) => {
    expect(resolve(index, text)).toBe("CI");
  });

  it("rejects unknown and empty text", () => {
    expect(resolve(index, "atlantis")).toBeNull();
    expect(resolve(index, " ' ")).toBeNull();
    expect(suggest(index, "")).toEqual([]);
  });

  it("suggests at most six countries, name prefixes first", () => {
    const names = suggest(index, "ma").map((e) => e.name);
    expect(names).toHaveLength(6);
    expect(names[0].startsWith("Ma")).toBe(true);
    expect(suggest(index, "korea").map((e) => e.code)).toEqual(expect.arrayContaining(["KR", "KP"]));
  });

  it("gives every country a distinct set of names", () => {
    const keys = index.flatMap((e) => e.keys);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("choosing puzzles", () => {
  it("draws 4 easy, 4 medium and 2 hard in order, without repeats", () => {
    for (let i = 0; i < 50; i++) {
      const picked = pickPuzzles(data.puzzles, seeded(`game ${i}`));
      expect(new Set(picked).size).toBe(ROUNDS);
      expect(picked.map((id) => byId.get(id)!.difficulty)).toEqual(PLAN.flatMap(([d, n]) => Array(n).fill(d)));
    }
  });

  it("avoids recently seen puzzles", () => {
    const recent = pickPuzzles(data.puzzles, seeded("a"));
    const picked = pickPuzzles(data.puzzles, seeded("a"), recent);
    expect(picked.filter((id) => recent.includes(id))).toEqual([]);
  });

  it("brings back the oldest puzzles when a difficulty runs short", () => {
    const easy = data.puzzles.filter((p) => p.difficulty === "easy").map((p) => p.id);
    const picked = pickPuzzles(data.puzzles, seeded("b"), easy);
    expect(picked.slice(0, 4).sort()).toEqual(easy.slice(0, 4).sort());
  });

  it("gives everyone the same daily set", () => {
    expect(dailyPuzzles(data, "2026-11-28")).toEqual(ids);
    expect(dailyPuzzles(data, "2026-11-29")).not.toEqual(ids);
  });

  it("formats the local date", () => {
    expect(localDate(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("rounds", () => {
  const triple = puzzleWith("ID");
  const start = createGame("classic", [triple.id, ids[0]], "2026-11-28");

  it.each(triple.flags)("accepts %s for a look-alike puzzle", (code) => {
    const { game, result } = guess(start, triple, code);
    expect(result).toBe("correct");
    expect(score(game)).toBe(1);
  });

  it("ends on the third wrong guess", () => {
    let game: Game = start;
    for (const code of ["FR", "DE", "IT"]) {
      expect(currentRound(game).status).toBe("guessing");
      game = guess(game, triple, code).game;
    }
    expect(currentRound(game)).toMatchObject({ status: "done", solved: false });
    expect(guess(game, triple, triple.flags[0]).result).toBe("ignored");
  });

  it("does not spend a guess on a repeat", () => {
    const first = guess(start, triple, "FR").game;
    const again = guess(first, triple, "FR");
    expect(again.result).toBe("repeat");
    expect(currentRound(again.game).guesses).toEqual(["FR"]);
  });

  it("only moves on when asked, after the round is over", () => {
    expect(next(start)).toBe(start);
    const second = next(skip(start));
    expect(second.current).toBe(1);
    expect(next(skip(second)).finished).toBe(true);
  });

  it("lets the player score themself in No typing", () => {
    const game = createGame("notyping", [triple.id], "2026-11-28");
    expect(guess(game, triple, triple.flags[0]).result).toBe("ignored");
    expect(score(judge(reveal(game), true))).toBe(1);
    expect(score(judge(game, true))).toBe(0);
  });
});

describe("links", () => {
  const valid = new Set(byId.keys());

  it("round-trips a challenge", () => {
    expect(decodeChallenge(`#c=${encodeChallenge(ids)}`, valid)).toEqual(ids);
  });

  it.each([
    "",
    "#c=",
    "#c=%%%",
    "#c=a",
    `#c=${encodeChallenge(ids.slice(1))}`,
    `#c=${encodeChallenge([...ids.slice(1), ids[1]])}`,
    `#c=${encodeChallenge([...ids.slice(1), "XX"])}`,
  ])("rejects %s", (hash) => {
    expect(decodeChallenge(hash, valid)).toBeNull();
  });

  it("shares a result without country names", () => {
    const game = createGame("daily", ids, "2026-11-28");
    game.rounds.forEach((r, i) => (r.solved = i !== 2 && i !== 8));
    expect(shareText(game, "https://example.test/")).toBe(
      "Flag Pie · 2026-11-28 · 8/10\n🟩🟩🟥🟩🟩\n🟩🟩🟩🟥🟩\nhttps://example.test/",
    );
  });
});

describe("storage", () => {
  const memoryBackend = () => {
    const items = new Map<string, string>();
    return {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
    };
  };

  it("keeps used guesses across reloads", () => {
    const backend = memoryBackend();
    const game = createGame("daily", ids, "2026-11-28");
    const puzzle = byId.get(ids[0])!;
    const wrong = Object.keys(data.countries).find((c) => !puzzle.flags.includes(c))!;
    createStore(() => backend).update((s) => saveDaily(s, guess(game, puzzle, wrong).game));
    expect(createStore(() => backend).read().daily["2026-11-28"].rounds[0].guesses).toEqual([wrong]);
  });

  it("works when storage is blocked", () => {
    const store = createStore(() => {
      throw new Error("blocked");
    });
    store.update((s) => markSeen(s, "FR"));
    store.update((s) => markSeen(s, "DE"));
    expect(store.read().recent).toEqual(["FR", "DE"]);
  });

  it("keeps working when saved data is corrupt", () => {
    const backend = memoryBackend();
    backend.setItem(STORAGE_KEY, "{not json");
    expect(createStore(() => backend).read().stats.games).toBe(0);
  });

  it("counts a finished game once", () => {
    const store = createStore(() => memoryBackend());
    let game: Game = { ...createGame("classic", ids, "2026-11-28"), finished: true };
    const saved = store.update((s) => {
      game = recordResult(s, game);
      game = recordResult(s, game);
    });
    expect(saved.stats.games).toBe(1);
    expect(saved.stats.missed[ids[0]]).toBe(1);
  });

  it("computes streaks across month ends", () => {
    const done = (date: string): Game => ({ ...createGame("daily", ids, date), finished: true });
    const daily = Object.fromEntries(
      ["2026-10-20", "2026-10-21", "2026-10-22", "2026-10-31", "2026-11-01"].map((d) => [d, done(d)]),
    );
    expect(streaks(daily, "2026-11-02")).toEqual({ current: 2, best: 3 });
    expect(streaks(daily, "2026-11-03")).toEqual({ current: 0, best: 3 });
  });
});

describe("colour names", () => {
  it.each([
    ["#CE1126", "red"],
    ["#FF9933", "orange"],
    ["#FCD116", "yellow"],
    ["#000088", "navy"],
    ["#0038A8", "blue"],
    ["#128807", "green"],
    ["#FFFFFF", "white"],
    ["#000000", "black"],
    ["#7B3F00", "brown"],
  ])("names %s %s", (hex, name) => expect(colourName(hex)).toBe(name));
});
