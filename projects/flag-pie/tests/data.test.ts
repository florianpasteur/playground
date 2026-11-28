import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { deltaE2000, fromHex, rgbToLab } from "../scripts/lib/color.mjs";
import { groupFlags, matchSlices, render, slicesFromPixels } from "../scripts/lib/extract.mjs";
import raw from "../src/data/puzzles.json";
import type { FlagData, Slice } from "../src/game/types.ts";

const data = raw as FlagData;
const flag = (code: string): Slice[] =>
  slicesFromPixels(render(readFileSync(new URL(`../public/flags/${code.toLowerCase()}.svg`, import.meta.url))).pixels);

describe("colour difference", () => {
  // Reference pair from Sharma, Wu and Dalal's CIEDE2000 test data.
  it("matches the published CIEDE2000 value", () => {
    expect(deltaE2000([50, 2.6772, -79.7751], [50, 0, -82.7485])).toBeCloseTo(2.0425, 4);
  });
});

// SPEC 6.4: shares measured from the reel, largest first.
describe("reel reference flags", () => {
  it.each([
    ["IN", [33.3, 33.3, 31.2, 2.1]],
    ["ES", [50.5, 44]],
    ["CO", [50, 25, 25]],
    ["BT", [44.2, 40.7, 13.1, 2.0]],
    ["UY", [59.3, 36.3, 2.8]],
    ["GB", [38, 34, 28]],
  ])("%s is within 2 points", (code, expected) => {
    const slices = flag(code);
    expected.forEach((share, i) => expect(Math.abs(slices[i].share - share)).toBeLessThanOrEqual(2));
  });

  it("keeps India's colours in order: saffron, green, white, navy", () => {
    const labs = flag("IN").map((s) => rgbToLab(fromHex(s.color)));
    ["#FF9933", "#138808", "#FFFFFF", "#000080"].forEach((hex, i) =>
      expect(deltaE2000(labs[i], rgbToLab(fromHex(hex)))).toBeLessThan(8),
    );
  });
});

describe("generated puzzles", () => {
  it("places each of the 195 flags in exactly one puzzle", () => {
    const all = data.puzzles.flatMap((p) => p.flags);
    expect(Object.keys(data.countries)).toHaveLength(195);
    expect(all.sort()).toEqual(Object.keys(data.countries).sort());
  });

  it("has shares that total exactly 100", () => {
    for (const puzzle of data.puzzles) {
      expect(puzzle.slices.reduce((sum, s) => sum + Math.round(s.share * 10), 0)).toBe(1000);
    }
  });

  it.each([
    ["ID", "MC", "PL"],
    ["TD", "RO"],
    ["CI", "IE"],
  ])("groups look-alikes such as %s and %s", (...codes) => {
    const puzzle = data.puzzles.find((p) => p.flags.includes(codes[0]))!;
    expect(puzzle.flags).toEqual(expect.arrayContaining(codes));
  });

  it("is up to date with the flags", () => {
    for (const puzzle of data.puzzles.filter((p) => p.flags.length === 1)) {
      expect(puzzle.slices, puzzle.id).toEqual(flag(puzzle.id));
    }
  }, 60_000);
});

describe("grouping", () => {
  const two = (a: string, b: string, share = 50): Slice[] => [
    { color: a, share },
    { color: b, share: 100 - share },
  ];

  it("ignores the order of equal shares", () => {
    expect(matchSlices(two("#FF0000", "#FFFFFF"), two("#FFFFFF", "#FF0000"))).toEqual([1, 0]);
  });

  it("does not match different shares or colours", () => {
    expect(matchSlices(two("#FF0000", "#FFFFFF"), two("#FF0000", "#FFFFFF", 53))).toBeNull();
    expect(matchSlices(two("#FF0000", "#FFFFFF"), two("#0000FF", "#FFFFFF"))).toBeNull();
  });

  it("does not chain near matches", () => {
    const groups = groupFlags({
      AA: two("#FF0000", "#FFFFFF", 50),
      BB: two("#FF0000", "#FFFFFF", 51.5),
      CC: two("#FF0000", "#FFFFFF", 53),
    });
    expect(groups).toEqual([["AA", "BB"], ["CC"]]);
  });
});
