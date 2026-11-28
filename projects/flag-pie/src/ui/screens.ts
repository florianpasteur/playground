import { applyMotion, data, puzzles, reducedMotion, show, store } from "../app.ts";
import { encodeChallenge, shareText } from "../game/links.ts";
import { localDate } from "../game/pick.ts";
import { score, type Game, type Mode, type Round } from "../game/state.ts";
import { streaks, type Settings } from "../game/storage.ts";
import { button, h } from "./dom.ts";
import { countryName, flagImage } from "./flags.ts";
import { pie } from "./pie.ts";

const MODE_NAMES: Record<Mode, string> = {
  classic: "Classic",
  daily: "Daily",
  challenge: "Challenge",
  notyping: "No typing",
};

const examplePuzzle = () => data.puzzles.find((p) => p.flags.includes("GB"))!;

/** Shows a screen and moves focus to its main button, so Enter works at once. */
function open(screen: HTMLElement): void {
  show(screen);
  screen.querySelector<HTMLElement>("[data-focus]")?.focus({ preventScroll: true });
}

export interface HomeActions {
  start(mode: Mode): void;
  stats(): void;
  settings(): void;
  classicPaused: boolean;
}

export function homeScreen(actions: HomeActions): void {
  const daily = store.read().daily[localDate()];
  let dailyNote = "Same 10 flags for everyone today";
  if (daily?.finished) dailyNote = `Done today: ${score(daily)}/${daily.rounds.length}`;
  else if (daily) dailyNote = `Continue at round ${daily.current + 1}`;

  const mode = (id: Mode, title: string, note: string, primary = false) =>
    h(
      "button",
      {
        type: "button",
        class: primary ? "mode primary" : "mode",
        "data-focus": primary,
        onclick: () => actions.start(id),
      },
      h("strong", {}, title),
      h("span", {}, note),
    );

  open(
    h(
      "main",
      { class: "stage page home" },
      h("h1", { class: "title" }, "Flag Pie"),
      h("p", { class: "lead" }, "Guess the flag from its pie chart."),
      h("div", { class: "hero" }, pie(examplePuzzle().slices)),
      h(
        "nav",
        { class: "modes", "aria-label": "Game modes" },
        mode(
          "classic",
          actions.classicPaused ? "Resume Classic" : "Classic",
          "10 flags, 3 guesses each",
          true,
        ),
        mode("daily", "Daily", dailyNote),
        mode("notyping", "No typing", "Think, reveal and score yourself"),
      ),
      h(
        "div",
        { class: "links" },
        button("Stats", actions.stats, "button secondary"),
        button("Settings", actions.settings, "button secondary"),
      ),
    ),
  );
}

/** The worked example shown before a player's first game. */
export function introScreen(onStart: () => void): void {
  const puzzle = examplePuzzle();
  open(
    h(
      "main",
      { class: reducedMotion() ? "stage page intro" : "stage page intro animate" },
      h("p", { class: "pill" }, "Example"),
      h("div", { class: "intro-pie" }, pie(puzzle.slices)),
      h("div", { class: "intro-arrow", "aria-hidden": "true" }),
      h("div", { class: "intro-flag" }, flagImage("GB"), h("span", { class: "name" }, countryName("GB"))),
      h("h1", { class: "headline" }, "Guess the Flag from Its Pie Chart"),
      h("p", { class: "lead" }, "Each slice shows how much of that colour is on the flag."),
      button("Start", onStart, "button big", { "data-focus": true }),
    ),
  );
}

export function challengeScreen(onStart: () => void, onHome: () => void): void {
  open(
    h(
      "main",
      { class: "stage page" },
      h("h1", { class: "title" }, "You've been challenged"),
      h("p", { class: "lead" }, "10 flags, 3 guesses each. Same set as your friend."),
      h("div", { class: "hero" }, pie(examplePuzzle().slices)),
      button("Accept", onStart, "button big", { "data-focus": true }),
      button("Home", onHome, "button secondary"),
    ),
  );
}

function verdict(points: number): string {
  if (points === 10) return "A perfect pie!";
  if (points >= 8) return "Excellent!";
  if (points >= 5) return "Nicely done.";
  if (points >= 2) return "Tough slices.";
  return "Back to the atlas.";
}

function answerLine(game: Game, round: Round): string {
  if (game.mode === "notyping") return round.solved ? "Got it" : "Missed";
  const used = round.guesses.length;
  if (!used) return "Skipped";
  const count = `${used} ${used === 1 ? "guess" : "guesses"}`;
  if (round.solved) return `Your answer: ${countryName(round.guesses[used - 1])} · ${count}`;
  return `Guessed: ${round.guesses.map(countryName).join(", ")} · ${count}`;
}

export interface ResultActions {
  playClassic(): void;
  playNoTyping(): void;
  home(): void;
}

export function resultsScreen(game: Game, actions: ResultActions): void {
  const base = `${location.origin}${location.pathname}`;
  const challenge = `${base}#c=${encodeChallenge(game.rounds.map((r) => r.puzzle))}`;
  const status = h("p", { class: "message", role: "status" });

  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      status.replaceChildren(done);
    } catch {
      // Clipboard blocked: show the text so it can be copied by hand.
      const area = h("textarea", { readonly: true, rows: "5", "aria-label": "Text to copy" }, text);
      status.replaceChildren("Copy this text:", area);
      area.select();
    }
  };

  const share = async () => {
    const text = shareText(game, game.mode === "daily" ? base : challenge);
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    await copy(text, "Result copied.");
  };

  const again =
    game.mode === "notyping"
      ? button("Play again", actions.playNoTyping, "button big")
      : button(game.mode === "daily" ? "Play Classic" : "Play again", actions.playClassic, "button big");

  const rows = game.rounds.map((round, i) => {
    const puzzle = puzzles.get(round.puzzle)!;
    return h(
      "li",
      { class: round.solved ? "row solved" : "row" },
      h("span", { class: "row-pie" }, pie(puzzle.slices)),
      h(
        "span",
        { class: "row-text" },
        h(
          "span",
          { class: "row-flags" },
          ...puzzle.flags.map((code) =>
            h("span", { class: "row-flag" }, flagImage(code), h("span", {}, countryName(code))),
          ),
        ),
        h("span", { class: "row-answer" }, answerLine(game, round)),
      ),
      h("span", { class: "row-mark", role: "img", "aria-label": `Round ${i + 1}: ${round.solved ? "solved" : "missed"}` },
        round.solved ? "✓" : "✗"),
    );
  });

  const points = score(game);
  open(
    h(
      "main",
      { class: "stage page results" },
      h("p", { class: "pill" }, `${MODE_NAMES[game.mode]}${game.mode === "notyping" ? " · self-scored" : ""}`),
      h("h1", { class: "score", tabindex: "-1", "data-focus": true }, `${points} / ${game.rounds.length}`),
      h("p", { class: "lead" }, verdict(points)),
      h(
        "div",
        { class: "links" },
        button("Share", () => void share(), "button"),
        button("Challenge a friend", () => void copy(challenge, "Challenge link copied."), "button secondary"),
      ),
      status,
      h("ol", { class: "rows" }, ...rows),
      again,
      button("Home", actions.home, "button secondary"),
    ),
  );
}

export function statsScreen(onHome: () => void): void {
  const saved = store.read();
  const { games, totalScore, missed } = saved.stats;
  const { current, best } = streaks(saved.daily, localDate());
  const worst = Object.entries(missed)
    .filter(([id]) => puzzles.has(id))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const figure = (label: string, value: string) => h("div", { class: "figure" }, h("dt", {}, label), h("dd", {}, value));

  open(
    h(
      "main",
      { class: "stage page" },
      h("h1", { class: "title" }, "Stats"),
      h(
        "dl",
        { class: "figures" },
        figure("Games played", String(games)),
        figure("Average score", games ? (totalScore / games).toFixed(1) : "–"),
        figure("Daily streak", String(current)),
        figure("Best streak", String(best)),
      ),
      h("h2", {}, "Most missed"),
      worst.length
        ? h(
            "ol",
            { class: "rows" },
            ...worst.map(([id, times]) => {
              const puzzle = puzzles.get(id)!;
              return h(
                "li",
                { class: "row" },
                h("span", { class: "row-pie" }, pie(puzzle.slices)),
                h("span", { class: "row-text" }, puzzle.flags.map(countryName).join(", ")),
                h("span", { class: "row-mark" }, `×${times}`),
              );
            }),
          )
        : h("p", { class: "lead" }, "Nothing missed yet."),
      h("p", { class: "note" }, "No typing games are not counted."),
      button("Home", onHome, "button big", { "data-focus": true }),
    ),
  );
}

export function settingsScreen(onHome: () => void): void {
  const { settings } = store.read();
  const change = (next: Partial<Settings>) => {
    store.update((saved) => Object.assign(saved.settings, next));
    applyMotion();
  };
  const motion = h(
    "select",
    { onchange: (e) => change({ motion: (e.target as HTMLSelectElement).value as Settings["motion"] }) },
    ...(
      [
        ["system", "Follow my device"],
        ["reduce", "On"],
        ["full", "Off"],
      ] as const
    ).map(([value, label]) => h("option", { value, selected: settings.motion === value }, label)),
  );
  open(
    h(
      "main",
      { class: "stage page" },
      h("h1", { class: "title" }, "Settings"),
      h(
        "label",
        { class: "setting" },
        h("span", {}, "Sound"),
        h("input", {
          type: "checkbox",
          checked: settings.sound,
          onchange: (e) => change({ sound: (e.target as HTMLInputElement).checked }),
        }),
      ),
      h("label", { class: "setting" }, h("span", {}, "Reduced motion"), motion),
      button("Home", onHome, "button big", { "data-focus": true }),
    ),
  );
}
