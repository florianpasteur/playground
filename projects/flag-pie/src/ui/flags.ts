import { data } from "../app.ts";
import { h } from "./dom.ts";

export const countryName = (code: string): string => data.countries[code]?.name ?? code;

export function flagImage(code: string, className = "flag"): HTMLImageElement {
  return h("img", { class: className, src: data.countries[code].svg, alt: `Flag of ${countryName(code)}` });
}

export function preload(codes: string[]): void {
  for (const code of codes) new Image().src = data.countries[code].svg;
}
