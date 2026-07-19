import { cp, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceRoot = path.resolve(repoRoot, "..", "personal-site");
const clientRoot = path.join(sourceRoot, "dist", "client");
const publicRoot = path.join(sourceRoot, "public");

const { default: worker } = await import(
  pathToFileURL(path.join(sourceRoot, "dist", "server", "index.js")).href
);

const response = await worker.fetch(
  new Request("https://susanjiaoxing-collab.github.io/"),
  {
    ASSETS: {
      fetch: async () => new Response("Not found", { status: 404 }),
    },
  },
  {
    waitUntil() {},
    passThroughOnException() {},
  },
);

if (!response.ok) {
  throw new Error(`Static render failed with HTTP ${response.status}`);
}

const localFontPrefix = `${sourceRoot.replaceAll("\\", "/")}/.vinext/fonts/`;
const html = (await response.text())
  .replaceAll(localFontPrefix, "/assets/_vinext_fonts/")
  .replace(
    "</head>",
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml"/></head>',
  );

await mkdir(repoRoot, { recursive: true });
await cp(publicRoot, repoRoot, { recursive: true, force: true });
await cp(clientRoot, repoRoot, { recursive: true, force: true });
await writeFile(path.join(repoRoot, "index.html"), html, "utf8");
await writeFile(path.join(repoRoot, "404.html"), html, "utf8");
await writeFile(path.join(repoRoot, ".nojekyll"), "", "utf8");

console.log(`Exported ${html.length.toLocaleString()} characters of HTML.`);
