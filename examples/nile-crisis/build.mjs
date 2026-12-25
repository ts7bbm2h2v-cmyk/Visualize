// node examples/nile-crisis/build.mjs [--out file]  →  one self-contained HTML file.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)), read = f => readFileSync(join(here, f), "utf8");
const i = process.argv.indexOf("--out"), out = i > 0 ? resolve(process.argv[i + 1]) : join(here, "../../dist/nile-crisis.html");
const geo = Object.fromEntries(["countries", "states", "rivers", "lakes"].map(k => [k, JSON.parse(read(`geo/${k}.json`)).features.map(f => [f.properties.n, f.geometry.type, f.geometry.coordinates])]));
const strip = s => s.replace(/^export /gm, "");
const js = [strip(read("model.mjs")), strip(read("data.mjs")), "const GEO=" + JSON.stringify(geo) + ";", read("app.js")].join("\n").replace(/<\/script/gi, "<\\/script");
const html = read("page.html").replace("/*CSS*/", () => read("style.css")).replace("/*JS*/", () => js);
mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, html);
console.log(out, Math.round(html.length / 1024) + " KB");
