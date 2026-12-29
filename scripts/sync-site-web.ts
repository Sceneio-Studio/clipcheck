/**
 * Copies the built web bundle (apps/video-review-app/web) into the Sceneio
 * Studio website so /clipcheck serves the same code as the apps.
 * Run from the repo root: bun run app:sync-site
 * Target override: bun run scripts/sync-site-web.ts --out /path/to/public/clipcheck
 */
import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dir, "..");
const bundle = path.join(root, "apps/video-review-app/web");
const outArg = process.argv.indexOf("--out");
const target = path.resolve(
  process.env.CLIPCHECK_SITE_DIR ??
    (outArg > 0 ? process.argv[outArg + 1] : undefined) ??
    path.join(root, "../projects/Sceneio-Portfolio/website/public/clipcheck"),
);
const files = ["app.css", "app.js"];

for (const name of files) {
  if (!existsSync(path.join(bundle, name))) {
    throw new Error(`Missing ${name} in ${bundle}. Run "bun run app:web" first.`);
  }
}
if (!existsSync(target) || !statSync(target).isDirectory()) {
  throw new Error(`Site folder not found: ${target}`);
}
if (!existsSync(path.join(target, "index.html"))) {
  throw new Error(`Missing the standalone page shell at ${path.join(target, "index.html")}`);
}

mkdirSync(target, { recursive: true });
for (const name of files) {
  copyFileSync(path.join(bundle, name), path.join(target, name));
}
console.log(`Synced ${files.join(", ")} to ${path.relative(root, target)}`);
