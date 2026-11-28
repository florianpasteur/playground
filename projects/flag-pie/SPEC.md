# Flag Pie: guess the flag from its pie chart

Specification for a web-only game with no backend.
Working title: **Flag Pie**.

## 1. Source

Reel: <https://www.instagram.com/p/DdMKykftan0/> by `tomsatlas` and `geotom7` (62 s, 1080×1920).

> Each slice represents how much of that colour appears on the flag. The viewer guesses the country before the countdown ends and comments a score out of five.

The game reuses the idea only. It must not reuse the creators' video, logo, names or other assets.

Sections marked **[Reel]** describe what was observed in the video's frames. Sections marked **[New]** are additions needed to turn a passive video into a playable game. Audio was not analysed.

## 2. What the reel does [Reel]

This section is a record of the video. The game does **not** keep the countdown or the automatic advance (section 3).

### 2.1 Structure

1. Intro: a worked example (United Kingdom).
2. Five rounds.
3. No end screen. The video stops on the last answer.

| Segment | Pie appears | Countdown appears | Answer reveal | Answer |
|---|---|---|---|---|
| Intro | 0.0 s | none | 0.5 s | United Kingdom |
| Round 1 | 3.4 s | ~4.0 s | ~9.5 s | India |
| Round 2 | 12.4 s | ~15.5 s | ~21.0 s | Spain |
| Round 3 | 23.9 s | ~27.0 s | ~32.3 s | Colombia |
| Round 4 | 35.3 s | ~38.7 s | ~44.0 s | Bhutan |
| Round 5 | 47.2 s | ~50.0 s | ~55.4 s | Uruguay |

Timings are accurate to about ±0.5 s.

### 2.2 One round

| Phase | Duration | What is on screen |
|---|---|---|
| Enter | 0.5 s | Pie grows from the centre. Round label at the top. |
| Look | ~2.5 s (~0.5 s in round 1) | Pie only. |
| Countdown | 5 s, then ~0.5 s on `00` | Ring timer below the pie, `05` to `00`. |
| Reveal | ~0.5 s | Timer disappears. Pie shrinks and moves up. Country name appears. Flag unfolds vertically from a thin line. |
| Hold | ~2.5 s | Small pie, flag, name. |

Round 1 only: the label reads `ROUND 1 of 5` and a second label reads `Guess the Flag from Its Pie Chart` during the question. Later labels read `ROUND n`.

### 2.3 Intro

A large pie shrinks and moves up, a red arrow draws downwards, the flag unfolds under it. An `Example` label sits at the top and the title `Guess the Flag from Its Pie Chart` at the bottom. It lasts 3.4 s.

### 2.4 Pie chart rules

- First slice starts at 12 o'clock. Slices run clockwise.
- Slices are sorted from largest to smallest. Equal shares keep flag order (Colombia: yellow, blue, red).
- Slice colours are the flag colours.
- No labels, percentages, legend or gaps between slices.
- Very small slices are kept (down to about 0.2 % on Spain).
- A very light outline keeps white slices visible against the background.

### 2.5 Layout

Reference stage: 1080×1920. Positions are measured from video frames.

| Element | Question state | Reveal state |
|---|---|---|
| Background | `#E3F4FC` | same |
| Round label | centred, y ≈ 200–320, near-black rounded pill, white bold serif | same |
| Subtitle pill (round 1) | y ≈ 320–480 | hidden |
| Pie | centre (540, 960), diameter 855 | centre (540, ~650), diameter ~540 |
| Timer (not used in the game) | centre (540, 1560), diameter 224 | hidden |
| Flag | hidden | centred, ~525 wide, y ≈ 1000–1360 (3:2 flag) |
| Country name | hidden | centred, y ≈ 1500, white bold serif with black outline |

Fonts: the game uses the device's serif and sans fonts. A self-hosted look-alike such as Literata Bold could replace the serif.

## 3. Game design [New]

The game is **untimed**. There is no countdown, no clock and nothing advances on its own. The player sets the pace.

### 3.1 Modes

| Mode | Description |
|---|---|
| **Classic** (default) | 10 random rounds, typed answers, automatic score. |
| **Daily** | The same 10 puzzles for everyone on a given local date, one scored attempt per browser. |
| **Challenge** | Replays an exact set of puzzles from a shared link. |
| **No typing** | As in the reel: the player thinks, taps "Reveal", then taps "Got it" or "Missed". |

A **puzzle** is one pie chart together with every flag that matches it (section 3.5). Most puzzles have one flag.

### 3.2 Flow

```
Home → Intro example (first visit, skippable) → Round 1..10 → Results → Home / Play again

Round: ENTER → GUESS → REVEAL → "Next" → next round
```

Every game has **10 rounds**, so the player has 10 flags to find. A look-alike puzzle counts as one. Each round is labelled `ROUND n of 10`.

GUESS ends on a correct answer, on the third wrong answer, or on **Skip**.

### 3.3 Answering

- Autocomplete lists up to 6 countries matching what was typed. It searches names and aliases, ignoring case, accents, spaces and punctuation.
- Submit with Enter, or by tapping a suggestion.
- Each round allows **3 guesses**, shown as three markers beside the input. Without a limit or a clock, a player could try countries until one worked.
- A wrong guess uses one marker, shakes the input and clears it. The wrong country is shown struck through.
- Submitting text that matches no country, or a country already tried this round, uses no marker.
- A correct guess ends the round at once.
- **Skip** reveals the answer and scores 0.
- Autocomplete must not filter or rank by colour, as that would give the answer away.
- After the reveal, the player presses **Next** (or Enter) to continue.

### 3.4 Scoring

- 1 point per puzzle solved within 3 guesses, shown as `x / 10`.
- The number of guesses used is shown on the results screen. It does not change the score.

### 3.5 Look-alike flags

Some flags produce the same or nearly the same chart (for example Indonesia, Monaco and Poland, or Chad and Romania). The player must be told this clearly, and naming **any one** of them solves the puzzle.

**While guessing**, when N ≥ 2:

- A large banner directly above the pie, in an accent colour that no other label uses:
  `3 flags match this pie. Name any ONE of them.`
- N face-down flag cards under the pie, so the number is visible without reading.
- The input placeholder reads `Name 1 of the 3 flags`.
- The banner appears with the pie, before the first guess, and stays until the reveal.
- Screen readers announce the banner text when the round starts.

When N = 1, none of this is shown.

**At the reveal:**

- All N cards flip to show every flag with its country name, in a grid (two columns, scrolling if needed).
- The player's correct answer is highlighted and marked "Your answer". The others look equal: none is presented as the real one.
- Heading: `Any of these 3 counted`. After a miss: `Any of these 3 would have counted`.

**Data rules:**

- Two flags match when they have the same number of slices and, ignoring the order of equal shares, each pair of slices is within ±2 percentage points with a small colour distance (CIEDE2000 ΔE < 14).
- Every flag in a group must match every other, so near matches cannot chain into a large group.
- Treat the thresholds as tunable and review all groups by hand. The current data has 182 puzzles, 10 of them with look-alikes.
- The pie of a group uses the average colours and shares of its members, so it favours none of them.

### 3.6 Choosing puzzles

- Flags: 193 UN member states plus Vatican City and Palestine (195). Each flag belongs to exactly one puzzle.
- Each puzzle has a hand-set difficulty: `easy`, `medium` or `hard`.
- A game draws 4 easy, 4 medium and 2 hard, in that order, with no puzzle twice.
- Classic avoids the last 60 puzzles this browser has seen. If a difficulty has too few unseen puzzles, it reuses the ones seen longest ago.

### 3.7 Results screen

- Score and a one-line verdict.
- One row per round (10, scrolling): pie, all matching flags and names, the player's answer, guesses used.
- **Share**: Web Share API, falling back to copy to clipboard. Text contains no country names:

  ```
  Flag Pie · 2026-11-28 · 8/10
  🟩🟩🟥🟩🟩
  🟩🟩🟩🟥🟩
  <link>
  ```
- Buttons: Play again, Challenge a friend (copies the challenge link), Home.

### 3.8 Settings and stats

- Settings: sound on/off, reduced motion (defaults to the system preference).
- Stats: games played, average score, current and best daily streak, most missed puzzles.

## 4. Screens and responsive behaviour [New]

- The game does not copy the reel's colours. It uses a warm "paper atlas" theme: beige background, brown ink, cream cards and a teal accent. The values are the variables at the top of `src/style.css`.
- The game is drawn in a 9:16 stage that scales to fit. On desktop it is centred and the background colour fills the window.
- Sizes scale from the 1080×1920 reference.
- The input sits under the pie, with the guess markers and the Skip button beside it.
- **On-screen keyboard:** use `visualViewport` to detect it. While it is open, shrink the pie, replace the face-down cards with the banner alone and pin the input and suggestions just above the keyboard. The whole pie, the banner and the input must stay visible without scrolling on a 375×667 screen.
- Focus the input at the start of each round. On iOS, keep one input element alive between rounds so the keyboard can stay open.
- Home screen: title, example pie, buttons for Daily, Classic and No typing, links to stats and settings.

## 5. Animation and sound

| Transition | Behaviour |
|---|---|
| Pie enter | scale 0 → 1, 500 ms, ease-out |
| Reveal: pie | shrink and move up, 400 ms, ease-in-out |
| Reveal: name | fade in, 200 ms |
| Reveal: flag | `scaleY` 0 → 1, 300 ms, starting ~300 ms into the reveal; look-alike cards 100 ms apart |
| Round exit | clear content, 200 ms |

With reduced motion, replace movement with short fades.

Sound [New]: correct, wrong and reveal cues, generated with Web Audio. Start audio only after a user gesture.

## 6. Flag data

All data is produced at build time and shipped as static files. Nothing is computed from a remote service at runtime.

### 6.1 Source

- Flag artwork: SVGs from [`hampusborgos/country-flags`](https://github.com/hampusborgos/country-flags), which follows official proportions. Its README states the flags are public domain. The repository declares no licence for its other contents, so copy only the SVGs and record the commit used.
- Do not use 1:1 or 4:3 flag sets for measuring: redrawn proportions change the colour shares.
- Country names, aliases and difficulty: a hand-maintained `countries.json`.

### 6.2 Extraction script (`scripts/build-flags.mjs`)

1. Render each SVG at its native aspect ratio, about 1200 px wide.
2. Count opaque pixels per colour. Transparent pixels are ignored (Nepal).
3. Merge near-identical colours and anti-aliasing fringes into the most frequent neighbour.
4. Fold slices under 0.15 % into the nearest remaining colour.
5. Normalise shares to 100 %, round to one decimal, correct the largest slice so the sum is exactly 100.
6. Sort by share, descending. Break ties (within 0.2 points) by first appearance on the flag, top to bottom then left to right.
7. Build the puzzles: group matching flags (section 3.5).
8. Write `puzzles.json` and a review page showing every pie beside its flags.

Allow overrides for colours that merge badly (gradients, detailed emblems) and for groups (force together or apart).

### 6.3 Format

```json
{
  "version": 1,
  "countries": {
    "ID": { "name": "Indonesia", "aliases": [], "svg": "flags/id.svg" },
    "MC": { "name": "Monaco", "aliases": [], "svg": "flags/mc.svg" },
    "PL": { "name": "Poland", "aliases": [], "svg": "flags/pl.svg" }
  },
  "puzzles": [
    {
      "id": "ID",
      "flags": ["ID", "MC", "PL"],
      "difficulty": "easy",
      "slices": [
        { "color": "#E30A17", "share": 50.0 },
        { "color": "#FFFFFF", "share": 50.0 }
      ]
    }
  ]
}
```

The values above are illustrative. `id` is the first country code in the group.

### 6.4 Reference values from the reel

Use these to test the script. Shares are measured from video frames, listed clockwise.

| Flag | Slices (%) |
|---|---|
| India | saffron 33.3, green 33.3, white 31.2, navy 2.1 |
| Spain | red ~50.5, yellow ~44, dark red ~1.7, ochre ~1.4, several under 1 |
| Colombia | yellow 50, blue 25, red 25 |
| Bhutan | yellow 44.2, orange 40.7, white 13.1, black 2.0 |
| Uruguay | white 59.3, blue 36.3, brown 2.8, gold 1.6 |
| United Kingdom (example) | red ~38, white ~34, navy ~28 (estimated by eye) |

## 7. Technical design

### 7.1 Constraints

- Static files only. No server, database, account, API key or runtime third-party request.
- Hosted on its own Netlify site. Asset URLs are relative, so it also works under a sub-path.
- No analytics or cookies.

### 7.2 Stack

- TypeScript and Vite, no UI framework.
- Pie drawn as inline SVG `path` elements.
- Animations with CSS and the Web Animations API.

### 7.3 Repository

Flag Pie lives in [`playground`](https://github.com/florianpasteur/playground), a repository shared by several small, unrelated projects. The game is served at `https://flag-pie.netlify.app/`.

```
playground/
  README.md
  package.json                npm workspaces: "projects/*"
  tsconfig.base.json
  scripts/
    build-site.mjs            builds every project into dist/<slug>/ for local preview
  .github/workflows/
    test.yml                  test and build on every push
  projects/
    flag-pie/
      project.json            title, description, thumbnail, listed
      package.json            dev, build, test
      SPEC.md
      index.html
      vite.config.ts          base: "./"
      public/flags/*.svg
      src/
        main.ts
        game/state.ts         round state machine, scoring (no DOM)
        game/pick.ts          puzzle selection, seeded random
        game/answer.ts        text normalising and matching
        ui/                   pie, input, screens
        data/puzzles.json     generated
      scripts/build-flags.mjs
      data/                   countries.json, overrides.json
      tests/
    <next-project>/
```

Rules for every project:

- One folder under `projects/`, named like its URL. It does not import from another project.
- It has a `project.json`. If its `package.json` has a `build` script, `dist/` is what gets published. Otherwise the folder is a plain static site.
- Relative asset URLs only.
- Storage keys and cache names start with the project's name, as the local preview serves all projects from one origin.
- A service worker is scoped to its project folder.
- Add shared code (`packages/`) only once two projects need the same thing.

### 7.4 Daily and challenge links

- Daily: seed a small deterministic generator (for example mulberry32) with `YYYY-MM-DD` and the data version. A data change takes effect from a stated future date so the current day's set never changes.
- Challenge: `#c=<base64url of the 10 puzzle ids>`. Ignore invalid links and open the home screen.
- Answers are readable by anyone who inspects the files. This is accepted, as there is no server to hide them.

### 7.5 Storage

One versioned `localStorage` key, `flagpie.v1`: settings, stats, recently seen puzzles, daily results and any unfinished daily game, including guesses already used (so a reload does not grant new ones). The game must still work if storage is unavailable.

### 7.6 Quality targets

- First round playable within 2 s on a 4G connection. Preload only the flags of the current game.
- Works offline after the first visit (service worker).
- Latest two versions of Safari, Chrome, Firefox and Edge, including iOS and Android.
- Fully keyboard playable. Autocomplete follows the ARIA combobox pattern. Wrong guesses and guesses left are announced.
- Each pie has a text alternative giving colour names and shares, with no country name.

## 8. Acceptance criteria

1. A Classic game shows 10 different puzzles (4 easy, 4 medium, 2 hard) and ends on a results screen with the correct score.
2. No countdown or clock is shown, and nothing advances without player input apart from animations.
3. The script reproduces section 6.4 within ±2 points for every listed slice of 2 % or more, in the same order.
4. Every puzzle's shares sum to 100, and every one of the 195 flags is in exactly one puzzle.
5. Typing `cote divoire`, `Côte d'Ivoire` or `ivory coast` selects the same country.
6. A puzzle with N ≥ 2 shows the count N in the banner, the cards and the placeholder before the first guess.
7. For such a puzzle, naming any one of its flags scores the point, and the reveal shows all N.
8. The third wrong guess ends the round with 0 points.
9. Two browsers on the same date and data version get the same Daily set.
10. Reloading during or after a Daily game grants no new attempt or guess.
11. On a 375×667 screen with the keyboard open, pie, banner and input are all visible.
12. After the first load, a full game works with the network off.
13. The network panel shows no request to any other origin.

## 9. Delivery order

1. Repository skeleton and deployment.
2. Data script and review page.
3. Classic mode with typed answers, look-alike handling, results screen.
4. Animations and mobile keyboard layout.
5. Daily, Challenge, share, stats.
6. No typing mode, sound, offline support.

## 10. Open decisions

| Question | Assumed here |
|---|---|
| Game name | Flag Pie |
| Typed answers or self-scoring as the main mode | Typed |
| Language | English only, strings kept in one file |
