#!/usr/bin/env node
// Standalone HTML Studio builder for "lg-washcombo" (3D Physical CAD Studio).
//
//   node build.mjs [--out <page.html>] [--mode interactive|studio] [--voice|--no-voice]
//
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { studioPage } from "../../../src/studio/director.mjs";
import { buildMode } from "../../../scripts/lib/presentation.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const manifest = new URL("../../../package.json", import.meta.url);
const REPO_ROOT = dirname(fileURLToPath(manifest));
const { buildSync } = createRequire(manifest)("esbuild");

const outArg = process.argv.indexOf("--out");
const out = outArg > 0 ? resolve(process.argv[outArg + 1]) : join(REPO_ROOT, "dist", "lg-washcombo.html");

// A silent request must not pick up a previously generated narration file.
const voicePath = join(HERE, "voice.json");
const evidence = JSON.parse(readFileSync(join(HERE, "evidence.json"), "utf8"));
const muted = process.argv.includes("--no-voice") || (false && !process.argv.includes("--voice"));
const VOICE = !muted && existsSync(voicePath) ? JSON.parse(readFileSync(voicePath, "utf8")) : null;

const modelSrc = readFileSync(join(HERE, "model.mjs"), "utf8");

const bundleRes = buildSync({
  entryPoints: [join(HERE, "scene.mjs")],
  bundle: true,
  write: false,
  format: "iife",
  platform: "browser",
  target: ["es2022"],
  minify: true,
  nodePaths: [join(REPO_ROOT, "node_modules")],
});
const engineBundle = bundleRes.outputFiles[0].text;

const DRY = { loadLb: 10, spinRpm: 1300, compressorPct: 70 };

const STEPS = [
  {
    step: 0, tab: "Overview", variant: "dry",
    title: "One drum washes, then dries",
    narration:
      "The near side and top are cut away. Laundry stays in one drum from start to finish. A direct drive motor turns it. A heat pump, drawn here above the tub, dries the load without a vent to the outside.",
    focus: null, reveal: null,
    camera: { preset: "hero", zoom: 1.0 }, sim: DRY,
    callouts: [
      { target: "compressor", label: "Heat pump dryer", place: "right" },
      { target: "laundry", label: "Drum holds the load throughout", place: "right" },
    ],
    tryOut: null,
  },
  {
    step: 1, tab: "Wash", variant: "wash",
    title: "Lift, drop, repeat",
    narration:
      "Water fills the outer tub and passes through holes in the drum. Lifters carry the laundry up the wall, then it falls back into the water. A pump at the bottom drains the tub.",
    focus: ["water", "laundry", "pump"],
    accents: { water: "cobalt", laundry: "teal", pump: "cobalt" },
    reveal: null,
    camera: { preset: "drum", zoom: 1.1 }, sim: DRY,
    callouts: [
      { target: "water", label: "Water in the tub", place: "bottom" },
      { target: "pump", label: "Drain pump", place: "left" },
    ],
    tryOut: null,
  },
  {
    step: 2, tab: "Spin", variant: "spin",
    title: "A fast spin does the first drying",
    narration:
      "Spinning presses the laundry against the wall and throws water out through the holes. At 1300 RPM, the model leaves 4.8 pounds of water in a 10 pound load. The heat pump has to remove whatever the spin leaves behind.",
    focus: ["laundry", "water", "motor"],
    accents: { water: "cobalt", motor: "orange", laundry: "teal" },
    reveal: null,
    camera: { preset: "spin", zoom: 1.2 }, sim: DRY,
    callouts: [
      { target: "drum", label: "Water leaves through the holes", place: "bottom" },
      { target: "motor", label: "Motor drives the drum directly", place: "right" },
    ],
    tryOut: {
      prompt: "Lower Spin speed to 800 RPM and watch the drying time.",
      checkSrc: "(sim) => sim.spinRpm === 800 && sim.loadLb === 10 && sim.compressorPct === 70",
      successText: "The load keeps 6.2 lb of water, up from 4.8 lb. Drying takes 119 minutes, up from 92.",
    },
  },
  {
    step: 3, tab: "Air loop", variant: "dry",
    title: "The same air goes around again",
    narration:
      "Hot, dry air picks up water from the laundry. The lint filter catches fluff. The cold evaporator chills the air until its water condenses and drains away. The hot condenser then reheats the same air for another pass.",
    focus: ["air", "evaporator", "condenser", "condensate", "filter", "fan"],
    accents: { evaporator: "cobalt", condenser: "ember", condensate: "cobalt", filter: "gold", fan: "orange", air: "gold" },
    reveal: null,
    camera: { preset: "loop", zoom: 1.08 }, sim: DRY,
    callouts: [
      { target: "evaporator", label: "Cold coil: water drips out", place: "top" },
      { target: "condenser", label: "Hot coil: air reheats", place: "right" },
    ],
    tryOut: null,
  },
  {
    step: 4, tab: "Heat pump", variant: "dry",
    title: "The compressor moves heat",
    narration:
      "The compressor squeezes refrigerant until it is hot. That heat warms the air in the condenser. After the expansion valve the refrigerant turns cold and soaks up heat in the evaporator, including heat released by the condensing water.",
    focus: ["compressor", "refrigerant", "evaporator", "condenser"],
    accents: { compressor: "orange", refrigerant: "gold", evaporator: "cobalt", condenser: "ember" },
    reveal: null,
    camera: { preset: "heatpump", zoom: 1.5 }, sim: DRY,
    callouts: [
      { target: "compressor", label: "Compressor", place: "right" },
      { target: "refrigerant", label: "Expansion valve", place: "bottom" },
    ],
    tryOut: null,
  },
  {
    step: 5, tab: "Energy", variant: "dry",
    title: "Less electricity than the heat it moves",
    narration:
      "Evaporating the water left in this 10 pound load takes 1.45 kilowatt-hours of heat. The model uses 1.39 kilowatt-hours of electricity, because heat goes around with the air instead of out a vent. It draws about 900 watts, within reach of a standard 120 volt outlet.",
    focus: ["compressor", "condenser", "evaporator", "air", "laundry"],
    accents: { compressor: "orange", condenser: "ember", evaporator: "cobalt", air: "gold", laundry: "teal" },
    reveal: null,
    camera: { preset: "hero", zoom: 1.08 }, sim: DRY,
    callouts: [{ target: "compressor", label: "About 900 W in the model", place: "right" }],
    tryOut: null,
  },
  {
    step: 6, tab: "Try it", variant: "dry",
    title: "Balance speed against energy",
    narration:
      "A faster compressor finishes sooner but uses more energy. A faster spin helps with both. Find settings that dry a bigger load within two hours without going over the energy limit.",
    focus: null, reveal: null,
    camera: { preset: "hero", zoom: 0.96 }, sim: { loadLb: 12, spinRpm: 1000, compressorPct: 100 },
    callouts: [{ target: "compressor", label: "Compressor speed", place: "right" }],
    tryOut: {
      prompt: "Dry at least 12 lb in 120 minutes or less, using no more than 1.7 kWh.",
      checkSrc: "(sim) => sim.loadLb >= 12 && sim.dryMin <= 120 && sim.dryKWh <= 1.7",
      successText: "Solved. A fast spin left less water, so a moderate compressor speed met both limits.",
    },
  },
];

const html = studioPage({
  title: (evidence.draft === true ? "Draft · " : "") + "How the LG WashCombo Works",
  about: "WM6998H all-in-one washer and heat pump dryer",
  hint: "Drag to orbit · Scroll to zoom",
  sceneId: "lg-washcombo",
  engine: "A",
  mode: buildMode(process.argv, "interactive"),
  muted,
  themeDefault: "light",
  variants: [
    { name: "wash", label: "Wash", defaults: { phase: 0, ...DRY } },
    { name: "spin", label: "Spin", defaults: { phase: 1, ...DRY } },
    { name: "dry", label: "Dry", defaults: { phase: 2, ...DRY } },
  ],
  controls: [
    { id: "spinRpm", label: "Spin speed", min: 600, max: 1300, step: 50, unit: " RPM" },
    { id: "loadLb", label: "Dry load", min: 4, max: 16, step: 1, unit: " lb" },
    { id: "compressorPct", label: "Compressor speed", min: 40, max: 100, step: 5, unit: "%" },
  ],
  telemetry: [
    { id: "waterLb", label: "Water left after spin", formatSrc: "(s) => `${s.waterLb.toFixed(1)} lb`" },
    { id: "dryMin", label: "Drying time", formatSrc: "(s) => `${s.dryMin} min`" },
    { id: "dryKWh", label: "Drying energy", formatSrc: "(s) => `${s.dryKWh.toFixed(2)} kWh`" },
  ],
  evidence: evidence.draft === true ? null : evidence,
  steps: STEPS,
  voice: VOICE,
  modelSrc,
  engineBundle,
});

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`Built ${out} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);
