# playground

Small, unrelated projects, published together to GitHub Pages:
<https://florianpasteur.github.io/playground/>

| Project | Description |
|---|---|
| [flag-pie](projects/flag-pie/) | Guess the flag from its pie chart. |

## Commands

Needs Node 24 or newer.

```bash
npm install
```

```bash
npm run dev        # Flag Pie with hot reload
npm test           # tests of every project
npm run build      # builds every project into dist/
npm run preview    # serves dist/ at http://localhost:4173/playground/
```

Pushing to `main` runs the tests, builds the site and deploys it.

## Adding a project

1. Create `projects/<slug>/`. The slug is also its URL.
2. Add a `project.json`:

   ```json
   { "title": "…", "description": "…", "thumbnail": "icon.svg", "listed": true }
   ```

3. For a built project, add a `package.json` with a `build` script that writes to `dist/`.
   Without a `build` script the folder is published as it is.

Rules for every project:

- No imports from another project. Add shared code (`packages/`) only once two projects need it.
- Relative asset URLs only.
- All projects share one web origin, so storage keys and cache names start with the project's name.
- A service worker is scoped to its project folder.
