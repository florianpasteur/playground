/** A plain colour name, used in the pie's text alternative. */
export function colourName(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const light = (max + min) / 2;
  const delta = max - min;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * light - 1));

  if (light <= 0.12) return "black";
  if (light >= 0.9) return "white";
  if (saturation < 0.15) return light > 0.75 ? "light grey" : "grey";

  const sector =
    max === r ? ((g - b) / delta + 6) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  const hue = sector * 60;

  if (hue < 12 || hue >= 330) return light < 0.3 ? "dark red" : "red";
  if (hue < 40) return light < 0.35 ? "brown" : "orange";
  if (hue < 46) return light < 0.35 ? "brown" : "gold";
  if (hue < 70) return light < 0.35 ? "olive" : "yellow";
  if (hue < 170) return light < 0.22 ? "dark green" : "green";
  if (hue < 195) return "turquoise";
  if (hue < 255) return light < 0.3 ? "navy" : light > 0.55 ? "light blue" : "blue";
  return "purple";
}
