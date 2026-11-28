import { countryIndex } from "../app.ts";
import { resolve, suggest, type Entry } from "../game/answer.ts";
import { MAX_GUESSES } from "../game/state.ts";
import { button, h } from "./dom.ts";
import { countryName } from "./flags.ts";

export interface AnswerBox {
  element: HTMLElement;
  /** Prepares the box for a round, keeping the same input element. */
  update(guesses: string[], matches: number): void;
  focus(): void;
  shake(): void;
  say(message: string): void;
}

/** Combobox with suggestions, guess markers and Skip. */
export function answerBox(onGuess: (code: string) => void, onSkip: () => void): AnswerBox {
  let options: Entry[] = [];
  let active = -1;
  let tried: string[] = [];

  const input = h("input", {
    type: "text",
    class: "answer-input",
    role: "combobox",
    "aria-label": "Country name",
    "aria-controls": "suggestions",
    "aria-expanded": "false",
    "aria-autocomplete": "list",
    autocomplete: "off",
    autocapitalize: "words",
    autocorrect: "off",
    spellcheck: "false",
    enterkeyhint: "send",
  });
  const list = h("ul", { id: "suggestions", class: "suggestions", role: "listbox", "aria-label": "Countries" });
  const wrong = h("ul", { class: "wrong-guesses", "aria-label": "Wrong guesses" });
  const markers = h("div", { class: "markers", role: "img" });
  const message = h("p", { class: "message", role: "status" });

  const render = () => {
    list.replaceChildren(
      ...options.map((entry, i) =>
        h(
          "li",
          {
            id: `option-${entry.code}`,
            role: "option",
            "aria-selected": String(i === active),
            "aria-disabled": tried.includes(entry.code) ? "true" : undefined,
            // Keeps focus, and the on-screen keyboard, on the input.
            onpointerdown: (event) => event.preventDefault(),
            onclick: () => submit(entry.code),
          },
          entry.name,
        ),
      ),
    );
    input.setAttribute("aria-expanded", String(options.length > 0));
    const selected = options[active];
    if (selected) input.setAttribute("aria-activedescendant", `option-${selected.code}`);
    else input.removeAttribute("aria-activedescendant");
    list.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const clear = () => {
    input.value = "";
    options = [];
    active = -1;
    render();
  };

  const submit = (code: string) => {
    if (tried.includes(code)) {
      message.textContent = `You already tried ${countryName(code)}.`;
      return;
    }
    clear();
    onGuess(code);
  };

  input.addEventListener("input", () => {
    options = suggest(countryIndex, input.value);
    active = -1;
    message.textContent = "";
    render();
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!options.length) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      active = active < 0 && step < 0 ? options.length - 1 : (active + step + options.length) % options.length;
      render();
    } else if (event.key === "Escape") {
      clear();
    } else if (event.key === "Enter") {
      // Stops this key press from also activating the button focused next.
      event.preventDefault();
      if (event.repeat || event.isComposing || !input.value.trim()) return;
      const code = options[active]?.code ?? resolve(countryIndex, input.value) ?? (options.length === 1 ? options[0].code : null);
      if (code) submit(code);
      else {
        message.textContent = "Pick a country from the list.";
        shake();
      }
    }
  });

  const shake = () => {
    row.classList.remove("shake");
    void row.offsetWidth; // restarts the animation
    row.classList.add("shake");
  };

  const row = h("div", { class: "answer-row" }, markers, input, button("Skip", onSkip, "button secondary"));
  const element = h("section", { class: "answer" }, wrong, list, message, row);

  return {
    element,
    shake,
    say: (text) => (message.textContent = text),
    focus: () => input.focus({ preventScroll: true }),
    update(guesses, matches) {
      const isNewRound = guesses.length === 0;
      tried = [...guesses];
      if (isNewRound) {
        clear();
        message.textContent = "";
      }
      input.placeholder = matches > 1 ? `Name 1 of the ${matches} flags` : "Which country?";
      wrong.replaceChildren(...guesses.map((code) => h("li", {}, h("s", {}, countryName(code)))));
      const left = MAX_GUESSES - guesses.length;
      markers.setAttribute("aria-label", `${left} of ${MAX_GUESSES} guesses left`);
      markers.replaceChildren(
        ...Array.from({ length: MAX_GUESSES }, (_, i) =>
          h("span", { class: i < guesses.length ? "marker used" : "marker" }),
        ),
      );
    },
  };
}
