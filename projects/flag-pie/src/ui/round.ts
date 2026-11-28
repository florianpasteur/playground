import { cue, puzzles, reducedMotion, show } from "../app.ts";
import { currentRound, guess, judge, MAX_GUESSES, next, reveal, skip, type Game } from "../game/state.ts";
import type { Puzzle } from "../game/types.ts";
import { answerBox } from "./answer-box.ts";
import { button, h } from "./dom.ts";
import { countryName, flagImage, preload } from "./flags.ts";
import { pie } from "./pie.ts";

export interface RoundHost {
  /** Applies a move to the stored game and returns the result. */
  apply(move: (game: Game) => Game): Game;
  finished(game: Game): void;
  quit(): void;
}

/** Shows the rounds of a game. One screen is reused so the input survives between rounds. */
export function playGame(initial: Game, host: RoundHost): void {
  let game = initial;
  preload(game.rounds.flatMap((round) => puzzles.get(round.puzzle)!.flags));

  const puzzleNow = (): Puzzle => puzzles.get(currentRound(game).puzzle)!;
  /** Index of the round on screen. */
  let shown = -1;

  /**
   * Applies a move to the round on screen. If the stored game has moved on, for
   * instance in another tab, nothing is changed and false is returned after catching up.
   */
  const update = (move: (current: Game) => Game): boolean => {
    const index = shown;
    game = host.apply((current) => (current.current === index ? move(current) : current));
    if (game.current === index && !game.finished) return true;
    if (game.finished) host.finished(game);
    else render();
    return false;
  };

  const label = h("h1", { class: "pill" });
  const subtitle = h("p", { class: "pill subtitle" }, "Guess the Flag from Its Pie Chart");
  const banner = h("p", { class: "banner", role: "status" });
  const pieBox = h("div", { class: "pie-box" });
  const cards = h("div", { class: "cards", "aria-hidden": "true" });
  const result = h("section", { class: "reveal" });
  const announcer = h("p", { class: "visually-hidden", "aria-live": "polite" });

  const box = answerBox(
    (code) => {
      const puzzle = puzzleNow();
      let outcome = "ignored";
      const applied = update((current) => {
        const move = guess(current, puzzle, code);
        outcome = move.result;
        return move.game;
      });
      if (!applied) return;
      const round = currentRound(game);
      if (outcome === "correct") cue("correct");
      else if (outcome === "wrong") {
        cue("wrong");
        const left = MAX_GUESSES - round.guesses.length;
        const text = `Not ${countryName(code)}. ${left} ${left === 1 ? "guess" : "guesses"} left.`;
        box.update(round.guesses, puzzleNow().flags.length);
        box.say(text);
        box.shake();
      }
      if (round.status !== "guessing") render();
    },
    () => {
      if (!update(skip)) return;
      cue("reveal");
      render();
    },
  );

  const revealButton = button(
    "Reveal",
    () => {
      if (!update(reveal)) return;
      cue("reveal");
      render();
    },
    "button big",
  );
  const noTyping = h("section", { class: "answer" }, revealButton);

  const screen = h(
    "main",
    { class: "stage round" },
    h("header", { class: "top" }, button("✕", host.quit, "icon", { "aria-label": "Leave the game" }), label),
    subtitle,
    banner,
    pieBox,
    cards,
    game.mode === "notyping" ? noTyping : box.element,
    result,
    announcer,
  );

  // update() shows the next round, or the results, once the game has moved on.
  const advance = () => void update(next);

  const renderResult = (puzzle: Puzzle) => {
    const round = currentRound(game);
    const many = puzzle.flags.length > 1;
    const answer = round.guesses.find((code) => puzzle.flags.includes(code));
    const judging = round.status === "judging";

    let heading: string;
    if (many) {
      const verb = judging || round.solved ? "counted" : "would have counted";
      heading = judging ? `Any of these ${puzzle.flags.length} counts` : `Any of these ${puzzle.flags.length} ${verb}`;
    } else if (judging) heading = "Did you get it?";
    else heading = round.solved ? "Correct!" : "The answer was";

    const grid = h(
      "ul",
      { class: many ? "answers many" : "answers" },
      ...puzzle.flags.map((code, i) =>
        h(
          "li",
          { class: code === answer ? "yours" : "", style: `--delay:${300 + i * 100}ms` },
          flagImage(code),
          h("span", { class: "name" }, countryName(code)),
          many && code === answer ? h("span", { class: "badge" }, "Your answer") : null,
        ),
      ),
    );

    const last = game.current === game.rounds.length - 1;
    const actions = judging
      ? [
          button("Got it", () => settle(true), "button big good"),
          button("Missed", () => settle(false), "button big bad"),
        ]
      : [button(last ? "See results" : "Next", advance, "button big")];

    result.replaceChildren(
      h("h2", { class: round.solved ? "verdict good" : "verdict" }, heading),
      grid,
      h("div", { class: "actions" }, ...actions),
    );
    announcer.textContent = `${heading}: ${puzzle.flags.map(countryName).join(", ")}`;
    actions[0].focus({ preventScroll: true });
  };

  const settle = (solved: boolean) => {
    if (!update((current) => judge(current, solved))) return;
    if (solved) cue("correct");
    advance();
  };

  function render(): void {
    const round = currentRound(game);
    const puzzle = puzzleNow();
    const count = puzzle.flags.length;
    const guessing = round.status === "guessing";
    const newRound = shown !== game.current;
    const before = !newRound && !guessing ? pieBox.getBoundingClientRect() : null;
    shown = game.current;

    label.textContent = `ROUND ${game.current + 1} of ${game.rounds.length}`;
    subtitle.hidden = !(guessing && game.current === 0);
    screen.classList.toggle("revealed", !guessing);

    banner.hidden = !(guessing && count > 1);
    cards.hidden = banner.hidden;
    if (newRound) {
      banner.textContent = "";
      pieBox.replaceChildren(pie(puzzle.slices));
    }
    if (!banner.hidden) {
      cards.replaceChildren(...puzzle.flags.map(() => h("span", { class: "card" }, "?")));
    }

    box.element.hidden = !guessing;
    noTyping.hidden = !guessing;
    result.hidden = guessing;

    if (guessing) {
      result.replaceChildren();
      box.update(round.guesses, count);
      // Filled after the region is visible, so screen readers announce it.
      if (count > 1) banner.innerHTML = `<span>${count} flags match this pie.</span> <strong>Name any ONE of them.</strong>`;
      if (newRound && !reducedMotion()) {
        pieBox.animate([{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: 500, easing: "ease-out" });
      }
      if (game.mode === "notyping") revealButton.focus({ preventScroll: true });
      else box.focus();
    } else {
      renderResult(puzzle);
      if (before && !reducedMotion()) {
        // The pie glides from its old place to the smaller one.
        const after = pieBox.getBoundingClientRect();
        const dy = before.top + before.height / 2 - (after.top + after.height / 2);
        const scale = Math.min(before.width, before.height) / Math.max(1, Math.min(after.width, after.height));
        pieBox.animate([{ transform: `translateY(${dy}px) scale(${scale})` }, { transform: "none" }], {
          duration: 400,
          easing: "ease-in-out",
        });
      }
    }
  }

  show(screen);
  render();
}
