// node examples/nile-crisis/build.mjs [--out file]  →  one self-contained HTML file.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
const here = dirname(fileURLToPath(import.meta.url)), read = f => readFileSync(join(here, f), "utf8"), json = f => JSON.parse(read(`geo/${f}.json`));
const i = process.argv.indexOf("--out"), out = i > 0 ? resolve(process.argv[i + 1]) : join(here, "../../dist/nile-crisis.html");
const geo = Object.fromEntries(["countries", "states", "rivers", "lakes"].map(k => [k, json(k).features.map(f => [f.properties.n, f.geometry.type, f.geometry.coordinates])]));
const three = await build({ stdin: { resolveDir: here, contents: `export { WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Mesh, InstancedMesh, Points, LineSegments, BufferGeometry, BufferAttribute, Float32BufferAttribute, BoxGeometry, RingGeometry, CircleGeometry, IcosahedronGeometry, MeshLambertMaterial, MeshBasicMaterial, PointsMaterial, LineBasicMaterial, CanvasTexture, Color, Vector2, Vector3, Matrix4, Quaternion, Spherical, Raycaster, SRGBColorSpace, DoubleSide } from "three"; export { OrbitControls } from "three/addons/controls/OrbitControls.js";` }, bundle: true, minify: true, format: "iife", globalName: "T", write: false, legalComments: "inline", target: "es2022" });
const strip = s => s.replace(/^export /gm, ""), safe = s => s.replace(/<\/script/gi, "<\\/script");
const app = read("app.js").replace("/*STAGE*/", () => read("stage.js"));
const js = safe([strip(read("model.mjs")), strip(read("data.mjs")), `const GEO=${JSON.stringify(geo)};`, `const OUTLINE=${JSON.stringify(json("outline").geometries[0])};`, `const RELIEF=${JSON.stringify(json("relief"))};`, app].join("\n"));
const html = read("page.html").replace("/*CSS*/", () => read("style.css")).replace("/*THREE*/", () => safe(three.outputFiles[0].text)).replace("/*JS*/", () => js);
mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, html);
console.log(out, Math.round(html.length / 1024) + " KB");
