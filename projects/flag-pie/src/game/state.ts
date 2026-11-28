import type { Puzzle } from "./types.ts";

export const MAX_GUESSES = 3;

export type Mode = "classic" | "daily" | "challenge" | "notyping";

export interface Round {
  puzzle: string;
  /** Country codes guessed so far. */
  guesses: string[];
  /** "judging" is the No typing step between the reveal and "Got it" or "Missed". */
  status: "guessing" | "judging" | "done";
  solved: boolean;
}

export interface Game {
  mode: Mode;
  /** Local date the game was started, YYYY-MM-DD. */
  date: string;
  rounds: Round[];
  current: number;
  finished: boolean;
  /** Set once the result has been added to the statistics. */
  recorded?: boolean;
}

export type GuessResult = "correct" | "wrong" | "repeat" | "ignored";

export function createGame(mode: Mode, puzzles: readonly string[], date: string): Game {
  return {
    mode,
    date,
    rounds: puzzles.map((puzzle) => ({ puzzle, guesses: [], status: "guessing", solved: false })),
    current: 0,
    finished: false,
  };
}

export const currentRound = (game: Game): Round => game.rounds[game.current];

function withRound(game: Game, changes: Partial<Round>): Game {
  return { ...game, rounds: game.rounds.map((r, i) => (i === game.current ? { ...r, ...changes } : r)) };
}

const open = (game: Game) => !game.finished && currentRound(game).status === "guessing";

export function guess(game: Game, puzzle: Puzzle, code: string): { game: Game; result: GuessResult } {
  const round = currentRound(game);
  if (!open(game) || game.mode === "notyping" || puzzle.id !== round.puzzle) return { game, result: "ignored" };
  if (round.guesses.includes(code)) return { game, result: "repeat" };
  const guesses = [...round.guesses, code];
  if (puzzle.flags.includes(code)) {
    return { game: withRound(game, { guesses, status: "done", solved: true }), result: "correct" };
  }
  const status = guesses.length >= MAX_GUESSES ? "done" : "guessing";
  return { game: withRound(game, { guesses, status }), result: "wrong" };
}

export function skip(game: Game): Game {
  return open(game) && game.mode !== "notyping" ? withRound(game, { status: "done" }) : game;
}

export function reveal(game: Game): Game {
  return open(game) && game.mode === "notyping" ? withRound(game, { status: "judging" }) : game;
}

export function judge(game: Game, solved: boolean): Game {
  return currentRound(game).status === "judging" ? withRound(game, { status: "done", solved }) : game;
}

export function next(game: Game): Game {
  if (game.finished || currentRound(game).status !== "done") return game;
  if (game.current === game.rounds.length - 1) return { ...game, finished: true };
  return { ...game, current: game.current + 1 };
}

export const score = (game: Game): number => game.rounds.filter((r) => r.solved).length;
