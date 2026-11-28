import raw from "./data/puzzles.json";
import { buildIndex } from "./game/answer.ts";
import { createStore } from "./game/storage.ts";
import type { FlagData, Puzzle } from "./game/types.ts";
import { play, type Cue } from "./ui/sound.ts";

export const data = raw as FlagData;
export const puzzles = new Map<string, Puzzle>(data.puzzles.map((p) => [p.id, p]));
export const countryIndex = buildIndex(data.countries);
export const store = createStore(() => window.localStorage);

const systemReduced = window.matchMedia("(prefers-reduced-motion: reduce)");

export function reducedMotion(): boolean {
  const { motion } = store.read().settings;
  return motion === "system" ? systemReduced.matches : motion === "reduce";
}

export function applyMotion(): void {
  document.documentElement.dataset.motion = reducedMotion() ? "reduce" : "full";
}

systemReduced.addEventListener("change", applyMotion);

export function cue(name: Cue): void {
  if (store.read().settings.sound) play(name);
}

export function show(screen: HTMLElement): void {
  document.getElementById("app")!.replaceChildren(screen);
}
