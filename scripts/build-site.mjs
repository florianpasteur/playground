// Builds every folder in projects/ into dist/<slug>/ and writes the index page.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const projectsDir = join(root, "projects");
const dist = join(root, "dist");

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

const listed = [];
const slugs = readdirSync(projectsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

for (const slug of slugs) {
  const dir = join(projectsDir, slug);
  const meta = readJson(join(dir, "project.json"));
  const pkgPath = join(dir, "package.json");
  const hasBuild = existsSync(pkgPath) && Boolean(readJson(pkgPath).scripts?.build);

  if (hasBuild) {
    console.log(`\n> building ${slug}`);
    execFileSync("npm", ["run", "build", "--workspace", `projects/${slug}`], { cwd: root, stdio: "inherit" });
    cpSync(join(dir, "dist"), join(dist, slug), { recursive: true });
  } else {
    console.log(`\n> copying ${slug}`);
    const skipped = new Set(["node_modules", "project.json", "package.json"]);
    cpSync(dir, join(dist, slug), {
      recursive: true,
      filter: (source) => !skipped.has(source.split("/").pop()),
    });
  }

  if (meta.listed !== false) listed.push({ slug, ...meta });
}

const cards = listed
  .map(
    (project) => `      <li>
        <a href="./${encodeURIComponent(project.slug)}/">
          ${project.thumbnail ? `<img src="./${encodeURIComponent(project.slug)}/${escapeHtml(project.thumbnail)}" alt="" width="64" height="64">` : ""}
          <span><strong>${escapeHtml(project.title)}</strong><br>${escapeHtml(project.description)}</span>
        </a>
      </li>`,
  )
  .join("\n");

writeFileSync(
  join(dist, "index.html"),
  `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Playground</title>
  <style>
    :root { color-scheme: light dark; font-family: system-ui, sans-serif; }
    body { max-width: 40rem; margin: 3rem auto; padding: 0 1rem; }
    ul { list-style: none; padding: 0; display: grid; gap: .75rem; }
    a { display: flex; gap: 1rem; align-items: center; padding: 1rem; border: 1px solid #8886; border-radius: 12px; color: inherit; text-decoration: none; }
    a:hover, a:focus-visible { border-color: #818cf8; }
  </style>
</head>
<body>
  <h1>Playground</h1>
  <p>Small, unrelated projects.</p>
  <ul>
${cards}
  </ul>
</body>
</html>
`,
);

console.log(`\nSite written to dist/ with ${slugs.length} project(s).`);
