# Flag Pie

Guess the flag from its pie chart: 10 flags per game, 3 guesses each, no clock.
The rules and design are in [SPEC.md](SPEC.md).

## Commands

Run from the repository root.

```bash
npm run dev --workspace projects/flag-pie
npm test --workspace projects/flag-pie
npm run data --workspace projects/flag-pie
```

`data` regenerates `src/data/puzzles.json` from the flags, and writes `review.html`,
which shows every pie beside its flags. Open it after any data change.

## Publishing

Live at <https://flag-pie.netlify.app/>, a Netlify site that holds only this game.
Deploys are manual. From the repository root, build and then upload:

```bash
npm run build --workspace projects/flag-pie
```

```bash
npx netlify-cli deploy --no-build --prod --filter flag-pie --dir "$PWD/projects/flag-pie/dist" --site 3f326bf4-fba3-4c27-a144-ac6636f2dffb
```

## Data

- `public/flags/*.svg` come from [hampusborgos/country-flags](https://github.com/hampusborgos/country-flags)
  at commit `c09927e63705529bbf59ca6684cd9b23225dddad`. That repository states the flags are public domain.
- `data/countries.json` holds names, aliases and difficulty, edited by hand.
- `data/overrides.json` adjusts colour merging per flag and forces look-alike groups together or apart.

## Not done yet

- Changing the data changes the current day's Daily set. SPEC 7.4 asks for changes to start on a future date.
- There is no fade between rounds (SPEC 5).
- Fonts are the device's own serif and sans; no web font is bundled.
- Not tried on a physical phone, in Safari or in Firefox. First-load time on 4G has not been measured.
