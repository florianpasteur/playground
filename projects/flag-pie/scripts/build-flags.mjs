// Writes src/data/puzzles.json and review.html from public/flags and data/*.json.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { averageSlices, groupFlags, render, slicesFromPixels } from "./lib/extract.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));

const DATA_VERSION = 1;
const LEVELS = ["easy", "medium", "hard"];
const countries = readJson("data/countries.json");
const overrides = readJson("data/overrides.json");

const slices = {};
for (const code of Object.keys(countries)) {
  const svg = readFileSync(join(root, "public/flags", `${code.toLowerCase()}.svg`));
  slices[code] = slicesFromPixels(render(svg).pixels, overrides.flags[code]);
}

const puzzles = groupFlags(slices, overrides).map((flags) => ({
  id: flags[0],
  flags,
  difficulty: LEVELS[Math.min(...flags.map((code) => LEVELS.indexOf(countries[code].difficulty)))],
  slices: averageSlices(flags.map((code) => slices[code])),
}));

const data = {
  version: DATA_VERSION,
  countries: Object.fromEntries(
    Object.entries(countries).map(([code, { name, aliases = [] }]) => [
      code,
      { name, aliases, svg: `flags/${code.toLowerCase()}.svg` },
    ]),
  ),
  puzzles,
};

// One country or puzzle per line keeps diffs readable.
const lines = (entries) => entries.map((entry) => `    ${entry}`).join(",\n");
writeFileSync(
  join(root, "src/data/puzzles.json"),
  `{\n  "version": ${data.version},\n  "countries": {\n${lines(
    Object.entries(data.countries).map(([code, c]) => `${JSON.stringify(code)}: ${JSON.stringify(c)}`),
  )}\n  },\n  "puzzles": [\n${lines(puzzles.map((p) => JSON.stringify(p)))}\n  ]\n}\n`,
);

const wedge = (list) => {
  let start = 0;
  return list
    .map(({ color, share }) => {
      const end = start + share;
      const point = (p) => `${Math.sin((p / 50) * Math.PI)} ${-Math.cos((p / 50) * Math.PI)}`;
      const path =
        share >= 100
          ? `<circle r="1" fill="${color}"/>`
          : `<path fill="${color}" d="M0 0L${point(start)}A1 1 0 ${share > 50 ? 1 : 0} 1 ${point(end)}Z"/>`;
      start = end;
      return path;
    })
    .join("");
};

const card = (p) => `<figure>
  <svg viewBox="-1.02 -1.02 2.04 2.04">${wedge(p.slices)}<circle r="1" fill="none" stroke="#0003" stroke-width=".015"/></svg>
  <div>${p.flags.map((c) => `<img src="public/flags/${c.toLowerCase()}.svg" alt="">`).join("")}</div>
  <figcaption><b>${p.flags.map((c) => `${c} ${countries[c].name}`).join(" · ")}</b> (${p.difficulty})<br>
  ${p.slices.map((s) => `<i style="background:${s.color}"></i>${s.share}`).join(" ")}</figcaption>
</figure>`;

const groups = puzzles.filter((p) => p.flags.length > 1);
writeFileSync(
  join(root, "review.html"),
  `<!doctype html><meta charset="utf-8"><title>Flag Pie data review</title>
<style>body{font:12px system-ui;background:#e3f4fc}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px}
figure{margin:0;background:#fff;padding:6px;border-radius:6px}svg{width:110px;display:block}img{height:34px;margin:2px;border:1px solid #0002}
i{display:inline-block;width:9px;height:9px;border:1px solid #0004;margin-right:2px}</style>
<h1>Look-alike groups (${groups.length})</h1><main>${groups.map(card).join("")}</main>
<h1>All puzzles (${puzzles.length})</h1><main>${puzzles.map(card).join("")}</main>`,
);

console.log(`${Object.keys(slices).length} flags, ${puzzles.length} puzzles`);
for (const level of LEVELS) console.log(`  ${level}: ${puzzles.filter((p) => p.difficulty === level).length}`);
console.log(`Look-alike groups (${groups.length}):`);
for (const p of groups) console.log(`  ${p.flags.map((c) => countries[c].name).join(", ")}  [${p.slices.length} slices]`);
console.log("Reel reference flags:");
for (const code of ["IN", "ES", "CO", "BT", "UY", "GB"]) {
  console.log(`  ${code} ${slices[code].map((s) => `${s.color} ${s.share}`).join(" | ")}`);
}
