import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";

/** Writes a service worker that caches every built file, so the game works offline. */
function offline(): Plugin {
  let outDir = "dist";
  return {
    name: "flag-pie-offline",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => relative(outDir, join(entry.parentPath, entry.name)).split("\\").join("/"))
        .filter((file) => file !== "sw.js")
        .sort();
      const hash = createHash("sha256");
      for (const file of files) hash.update(file).update(readFileSync(join(outDir, file)));
      const template = readFileSync(new URL("./scripts/sw.template.js", import.meta.url), "utf8");
      writeFileSync(
        join(outDir, "sw.js"),
        template
          .replace("__VERSION__", hash.digest("hex").slice(0, 12))
          .replace("__FILES__", JSON.stringify(["./", ...files.map((file) => `./${file}`)])),
      );
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [offline()],
});
