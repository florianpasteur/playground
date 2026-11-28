import { colourName } from "../game/colour.ts";
import type { Slice } from "../game/types.ts";

const SVG = "http://www.w3.org/2000/svg";

function shape(tag: string, attributes: Record<string, string>): SVGElement {
  const element = document.createElementNS(SVG, tag);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

/** Colour names and shares only, never a country name. */
export function describePie(slices: Slice[]): string {
  return `Pie chart: ${slices.map((s) => `${colourName(s.color)} ${s.share}%`).join(", ")}`;
}

/** First slice at 12 o'clock, running clockwise, with a light outline for white slices. */
export function pie(slices: Slice[]): SVGSVGElement {
  const svg = shape("svg", {
    viewBox: "-1.01 -1.01 2.02 2.02",
    class: "pie",
    role: "img",
    "aria-label": describePie(slices),
  }) as SVGSVGElement;
  const point = (percent: number) => {
    const angle = (percent / 50) * Math.PI;
    return `${Math.sin(angle).toFixed(5)} ${(-Math.cos(angle)).toFixed(5)}`;
  };
  let start = 0;
  for (const { color, share } of slices) {
    const end = start + share;
    if (share >= 100) svg.append(shape("circle", { r: "1", fill: color }));
    else {
      const large = share > 50 ? 1 : 0;
      svg.append(shape("path", { fill: color, d: `M0 0L${point(start)}A1 1 0 ${large} 1 ${point(end)}Z` }));
    }
    start = end;
  }
  svg.append(shape("circle", { r: "1", fill: "none", stroke: "#0b2a4a33", "stroke-width": "0.012" }));
  return svg;
}
