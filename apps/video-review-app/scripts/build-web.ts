/**
 * Builds the standalone web bundle for the installable apps into ../web:
 * - CSS: Tailwind over the reviewer components, plus the .vr-page theme block
 *   cut from src/app/globals.css so the mint & beige theme has one source.
 * - JS: bun bundler (React + the shared reviewer components).
 * Run from the repo root: bun run app:web
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const appDir = path.resolve(import.meta.dir, "..");
const root = path.resolve(appDir, "../..");
const tmp = path.join(appDir, ".tmp");
const out = path.join(appDir, "web");

rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });
mkdirSync(out, { recursive: true });

function run(cmd: string, args: string[]) {
  const res = spawnSync(cmd, args, { cwd: appDir, stdio: "inherit" });
  if (res.status !== 0) throw new Error(`${cmd} ${args.join(" ")} failed with status ${res.status}`);
}

// 1. Cut the .vr-page theme block from the site stylesheet (single source).
const globals = readFileSync(path.join(root, "src/app/globals.css"), "utf8");
const start = globals.indexOf("/* Video review page");
if (start < 0) throw new Error("Could not find the video review theme block in src/app/globals.css");
const inputPath = path.join(tmp, "input.css");
writeFileSync(inputPath, `@tailwind base;\n@tailwind utilities;\n\n${globals.slice(start)}`);

// 2. Tailwind config scoped to the app shell and the shared reviewer components.
const configPath = path.join(tmp, "tailwind.config.cjs");
const content = [path.join(appDir, "web-src/**/*.{html,tsx}"), path.join(root, "src/components/video-review/**/*.tsx")];
writeFileSync(configPath, `module.exports = { content: ${JSON.stringify(content)} };\n`);
run(path.join(root, "node_modules/.bin/tailwindcss"), ["-c", configPath, "-i", inputPath, "-o", path.join(out, "app.css"), "--minify"]);

// 3. Bundle the JS (React included) and copy the HTML shell next to it.
run("bun", [
  "build",
  path.join(appDir, "web-src/main.tsx"),
  "--outfile",
  path.join(out, "app.js"),
  "--target",
  "browser",
  "--minify",
  "--define",
  'process.env.NODE_ENV="production"',
]);
copyFileSync(path.join(appDir, "web-src/index.html"), path.join(out, "index.html"));

rmSync(tmp, { recursive: true, force: true });
console.log(`\nWeb bundle ready in ${path.relative(root, out)}`);
