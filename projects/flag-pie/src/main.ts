import "./style.css";
import { applyMotion, data, puzzles, store } from "./app.ts";
import { decodeChallenge } from "./game/links.ts";
import { dailyPuzzles, localDate, pickPuzzles } from "./game/pick.ts";
import { createGame, type Game, type Mode } from "./game/state.ts";
import { markSeen, recordResult, saveDaily } from "./game/storage.ts";
import { removeNetlifyBadge } from "./ui/netlify-badge.ts";
import { playGame } from "./ui/round.ts";
import {
  challengeScreen,
  homeScreen,
  introScreen,
  resultsScreen,
  settingsScreen,
  statsScreen,
} from "./ui/screens.ts";
import { unlockAudio } from "./ui/sound.ts";

/** A Classic game left unfinished, kept until the page is closed. */
let paused: Game | undefined;

function home(): void {
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  homeScreen({
    start: (mode) => withIntro(() => start(mode)),
    stats: () => statsScreen(home),
    settings: () => settingsScreen(home),
    classicPaused: paused !== undefined,
  });
}

function withIntro(then: () => void): void {
  if (store.read().introSeen) return then();
  introScreen(() => {
    store.update((saved) => (saved.introSeen = true));
    then();
  });
}

const newGame = (mode: Mode, ids?: string[]): Game =>
  createGame(mode, ids ?? pickPuzzles(data.puzzles, Math.random, store.read().recent), localDate());

function dailyGame(): Game {
  const date = localDate();
  const saved = store.read().daily[date];
  // Saved games from older data that no longer fit are dropped.
  if (saved?.rounds.every((round) => puzzles.has(round.puzzle))) return saved;
  const game = createGame("daily", dailyPuzzles(data, date), date);
  store.update((s) => saveDaily(s, game));
  return game;
}

function start(mode: Mode, ids?: string[]): void {
  if (mode === "daily") return run(dailyGame());
  if (mode === "classic" && paused) return run(paused);
  run(newGame(mode, ids));
}

function run(initial: Game): void {
  let game = initial;
  const daily = game.mode === "daily";

  /** Saves the game, counts its result once and remembers which puzzle was shown. */
  const apply = (move: (current: Game) => Game): Game => {
    store.update((saved) => {
      // The stored daily game wins, so a second tab cannot grant new guesses.
      const current = daily ? (saved.daily[game.date] ?? game) : game;
      game = recordResult(saved, move(current));
      if (daily) saveDaily(saved, game);
      if (!game.finished) markSeen(saved, game.rounds[game.current].puzzle);
    });
    if (game.mode === "classic") paused = game.finished ? undefined : game;
    return game;
  };

  const finished = (result: Game) =>
    resultsScreen(result, {
      playClassic: () => start("classic"),
      playNoTyping: () => start("notyping"),
      home,
    });

  apply((current) => current);
  if (game.finished) finished(game);
  else playGame(game, { apply, finished, quit: home });
}

function route(): void {
  if (!location.hash.startsWith("#c=")) return home();
  const ids = decodeChallenge(location.hash, new Set(puzzles.keys()));
  if (!ids) return home();
  challengeScreen(() => withIntro(() => start("challenge", ids)), home);
}

/** Tracks the visible area, so the on-screen keyboard never covers the game. */
function watchViewport(): void {
  const viewport = window.visualViewport;
  const root = document.documentElement;
  const measure = () => {
    if (viewport && viewport.scale > 1.01) return; // pinch zoom, not a keyboard
    const height = viewport?.height ?? window.innerHeight;
    root.style.setProperty("--visible-height", `${height}px`);
    root.style.setProperty("--visible-top", `${viewport?.offsetTop ?? 0}px`);
    root.classList.toggle("compact", height < 520);
  };
  viewport?.addEventListener("resize", measure);
  viewport?.addEventListener("scroll", measure);
  window.addEventListener("resize", measure);
  measure();
}

for (const type of ["pointerdown", "keydown"]) window.addEventListener(type, unlockAudio, { capture: true });
window.addEventListener("hashchange", route);
watchViewport();
applyMotion();
route();
removeNetlifyBadge();

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  void navigator.serviceWorker.register("./sw.js").catch(() => {
    // Offline play is a bonus; the game works without it.
  });
}
