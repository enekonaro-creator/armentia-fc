import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const [html, css, javascript, data, tools] = await Promise.all([
  readFile(resolve(root, "index.html"), "utf8"),
  readFile(resolve(root, "style.css"), "utf8"),
  readFile(resolve(root, "script.js"), "utf8"),
  readFile(resolve(root, "data/site.json"), "utf8"),
  readFile(resolve(root, "match-tools.js"), "utf8")
]);

const previewScript = javascript.replace(
  /const response = await fetch\("data\/site\.json", \{ cache: "no-cache" \}\);[\s\S]*?state\.data = await response\.json\(\);/,
  () => `state.data = ${data.trim().replaceAll("<", "\\u003c")};`
);

const preview = html
  .replace('<link rel="preload" href="data/site.json" as="fetch" crossorigin>', "")
  .replace(/<link rel="stylesheet" href="style\.css(?:\?[^"]*)?">/, () => `<style>${css}</style>`)
  .replace(/<script src="(?:match-tools|script)\.js(?:\?[^"]*)?" defer><\/script>/g, "")
  .replace("</body>", () => `<script>${tools}</script><script>${previewScript}</script></body>`);

await writeFile(resolve(root, ".preview.html"), preview, "utf8");
console.log("Vista previa creada en .preview.html");
