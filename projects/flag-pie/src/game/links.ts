import { ROUNDS } from "./pick.ts";
import { score, type Game } from "./state.ts";

export function encodeChallenge(ids: readonly string[]): string {
  return btoa(ids.join(",")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** The puzzle ids in a `#c=` hash, or null if the link is not a valid game. */
export function decodeChallenge(hash: string, valid: ReadonlySet<string>): string[] | null {
  const code = /^#c=([A-Za-z0-9_-]+)$/.exec(hash)?.[1];
  if (!code) return null;
  let ids: string[];
  try {
    ids = atob(code.replace(/-/g, "+").replace(/_/g, "/")).split(",");
  } catch {
    return null;
  }
  const ok = ids.length === ROUNDS && new Set(ids).size === ROUNDS && ids.every((id) => valid.has(id));
  return ok ? ids : null;
}

/** Result summary without any country name. */
export function shareText(game: Game, url: string): string {
  const squares = game.rounds.map((r) => (r.solved ? "🟩" : "🟥"));
  const rows = [squares.slice(0, 5).join(""), squares.slice(5).join("")];
  return [`Flag Pie · ${game.date} · ${score(game)}/${game.rounds.length}`, ...rows, url].join("\n");
}
