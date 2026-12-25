// The Nile Crisis: a pure, deterministic monthly model of Sudan. No DOM, no clock, no random state.
// ILLUSTRATIVE SCENARIO MODEL. Observed anchors are in ANCHOR (each cited in data.mjs).
// Every other constant is an author assumption, listed on the page and varied in the ensemble.

export const HORIZONS = [[1, "30 days"], [3, "90 days"], [6, "6 months"], [12, "12 months"], [24, "24 months"], [60, "5 years"]];
export const MONTHS = 60;

// Observed or officially estimated baselines.
export const ANCHOR = {
  ipc3: 19.5, ipc4: 5.0, ipc5: 0.135, ipcShare: 0.41,      // million people, Feb-May 2026
  idp: 8.594507,                                           // million, IOM DTM 16 Nov 2026
  unsafeWater: 17, sam: 0.825,                             // million people, million children, 2026
  sorghum: 4.046, millet: 0.768, wheat: 0.4335, cereals: 5.2, imports: 2.8, // Mt
  cattle: 33.5, sheep: 42.9, goats: 33.8, camels: 5.1,     // million head
  agVA: 11.02, agShare: 0.2208, agJobs: 0.3977,            // US$bn 2024, share of GDP 2024, share of employment 2022
  hydroShare: 0.48, gridMW: 1900,
  hnrp: 3.3, targeted: 23.3, funded26: 1.54, hnrp26: 2.87, // US$bn, million people
  floodAffected: 0.317,                                    // million, late August 2024
};
export const POP = ANCHOR.ipc3 / ANCHOR.ipcShare;          // about 47.6 million, implied by the IPC share

export const CONTROLS = {
  drought:   { name: "Drought severity", min: 0, max: 100, step: 5, base: 0, unit: "%", note: "100 = highland inflow −40% and Sudan rain −38%" },
  rain:      { name: "Rainfall deviation, Sudan", min: -50, max: 50, step: 5, base: 0, unit: "%", signed: true, note: "Added to the drought effect" },
  inflow:    { name: "Blue Nile inflow deviation", min: -60, max: 60, step: 5, base: 0, unit: "%", signed: true, note: "Flow entering GERD, added to the drought effect" },
  ops:       { name: "Reservoir coordination", min: 0, max: 100, step: 5, base: 50, unit: "", note: "0 = unilateral, storage first · 100 = joint daily operation" },
  duration:  { name: "Duration of disruption", min: 1, max: 36, step: 1, base: 12, unit: " mo", note: "Outages last this long. Climate shocks last whole seasons" },
  start:     { name: "Year the shock begins", min: 1, max: 4, step: 1, base: 1, unit: "", note: "Year 1 is 2027. Climate shocks, outages and dam failures wait until then" },
  irrDep:    { name: "Sorghum grown under irrigation", min: 10, max: 60, step: 5, base: 25, unit: "%", note: "More irrigation shelters crops from rain and exposes them to outages" },
  livWater:  { name: "Livestock water availability", min: 20, max: 120, step: 5, base: 100, unit: "%", note: "100 = access today" },
  aid:       { name: "Humanitarian aid funded", min: 0, max: 100, step: 2, base: 54, unit: "%", note: "Share of the UN plan funded; 2026 was about 54%" },
  imports:   { name: "Food import availability", min: 20, max: 140, step: 5, base: 100, unit: "%", note: "100 = the 2.8 Mt FAO requirement is met" },
  conflict:  { name: "Conflict disruption", min: 0, max: 100, step: 5, base: 55, unit: "", note: "Damage to water, power, farms and markets" },
  econ:      { name: "Economic resilience", min: 0, max: 100, step: 5, base: 35, unit: "", note: "Purchasing power, inputs, import finance" },
};
export const DAM_FAIL = {  // Share of each region's people inside the hypothetical inundation zone. Assumption, no published count found.
  gerd:     { name: "Grand Ethiopian Renaissance Dam", zone: { BN: .22, SE: .42, GZ: .28, KH: .33, RN: .42, NO: .42 } },
  roseires: { name: "Roseires Dam", zone: { BN: .06, SE: .24, GZ: .10, KH: .07, RN: .03 } },
  sennar:   { name: "Sennar Dam", zone: { SE: .03, GZ: .03 } },
  merowe:   { name: "Merowe Dam", zone: { NO: .38 } },
  jebel:    { name: "Jebel Aulia Dam", zone: { KH: .05, RN: .01 } },
  setit:    { name: "Upper Atbara and Setit complex", zone: { KA: .12, GD: .02, RN: .08 } },
  girba:    { name: "Khashm el-Girba Dam", zone: { KA: .04, RN: .02 } },
};
const HYDRO = { merowe: .66, setit: .17, roseires: .145, jebel: .012, sennar: .008, girba: .005 };

export const BASE = Object.fromEntries(Object.entries(CONTROLS).map(([k, c]) => [k, c.base]));
export const FLAGS = { cascade: false, fail: "", outage: "", infra: false, aidPlan: false };
export const SCENARIOS = {
  A: { name: "Diplomatic resolution", kind: "Plausible", d: { ops: 45, econ: 8 }, not: "B",
       text: "Egypt, Ethiopia and Sudan sign a binding agreement with joint drought rules and daily data." },
  B: { name: "Continued confrontation", kind: "Current path", d: { ops: -30, econ: -8 }, not: "A",
       text: "No comprehensive deal. Releases stay unpredictable and investment stays away." },
  C: { name: "Additional Ethiopian dams", kind: "Proposed", d: {}, f: { cascade: true },
       text: "Karadobi, Mandaya and Beko Abo proceed, and the first begins storing water after three years." },
  D: { name: "Prolonged drought", kind: "Plausible", d: { drought: 75, duration: 12 }, not: "E",
       text: "Two failed rainy seasons in the Ethiopian Highlands and Sudan." },
  E: { name: "Exceptional rain and flooding", kind: "Plausible", d: { rain: 35, inflow: 40 }, not: "D",
       text: "A very wet season with high Blue Nile flow and flash floods." },
  F: { name: "Major dam failure", kind: "Hypothetical", d: { duration: 12 }, f: { fail: "gerd" },
       text: "An abstract loss of a named dam, used only to size civil protection and relief." },
  G: { name: "Infrastructure loss", kind: "Hypothetical", d: { econ: -8 }, f: { outage: "roseires" },
       text: "A named dam stops regulating water and making power. The cause is not modelled." },
  H: { name: "Sudan network disruption", kind: "Plausible", d: { conflict: 10 }, f: { infra: true },
       text: "Canals, pumps and power lines inside Sudan lose much of their function." },
  I: { name: "Compound catastrophe", kind: "Worst plausible", d: { drought: 80, duration: 12, ops: -40, conflict: 35, econ: -22, aid: -26, imports: -40 }, f: { infra: true, outage: "roseires" },
       text: "Drought, escalation, network loss, war and economic decline arrive together." },
  J: { name: "Recovery and intervention", kind: "Response", d: { aid: 40, imports: 20, econ: 12, conflict: -15, livWater: 15 }, f: { aidPlan: true },
       text: "Funded relief, imports, water trucking, herd support and rehabilitation." },
};
export function compose(keys) {
  const p = { ...BASE }, f = { ...FLAGS };
  for (const k of keys) {
    for (const [c, v] of Object.entries(SCENARIOS[k].d)) p[c] += v;
    for (const [c, v] of Object.entries(SCENARIOS[k].f ?? {})) f[c] = v;
  }
  for (const [k, c] of Object.entries(CONTROLS)) p[k] = Math.min(c.max, Math.max(c.min, p[k]));
  return { p, f, keys: [...keys] };
}

// Regions. Weights are author approximations, rescaled so national totals equal the anchors.
// pop M · ipc share · nile livelihood share · river flood exposure · pastoral share · P5 weight · system mix · crop, herd weights
const region = (id, name, pop, ipc, nile, flood, past, p5, sys, sor, mil, whe, irr, cat, she, goa, cam) =>
  ({ id, name, pop, ipc, nile, flood, past, p5, sys, sor, mil, whe, irr, cat, she, goa, cam });
export const REGIONS = [
  region("BN", "Blue Nile", 1.5, .48, .20, .06, .45, 1.0, "blue", .09, 0, 0, .1, 2.15, 4.08, .48, .01),
  region("SE", "Sennar", 2.3, .32, .50, .15, .30, .4, "blue", .14, .01, .03, .9, 1.6, 1.6, 1.1, .12),
  region("GZ", "Al Jazirah", 5.5, .33, .85, .08, .15, .4, "blue", .20, 0, .42, 2.8, 2.2, 2.3, 1.9, .10),
  region("KH", "Khartoum", 6.5, .42, .80, .12, .05, .8, "blue", .005, 0, .02, 3.5, .25, .45, .65, .01),
  region("WN", "White Nile", 3.2, .38, .50, .10, .30, .5, "white", .06, .01, .07, .8, 3.0, 2.5, 2.2, .04),
  region("RN", "River Nile", 2.0, .25, .95, .15, .10, .2, "main", .01, 0, .15, 3.5, .10, 1.0, 1.2, .12),
  region("NO", "Northern", 1.5, .22, .98, .12, .05, .2, "main", .003, 0, .25, 3.5, .25, .9, 1.1, .05),
  region("GD", "Gedaref", 3.0, .33, .12, .03, .30, .4, "atbara", .22, .01, 0, .3, 1.11, 2.23, 1.11, .35),
  region("KA", "Kassala", 2.8, .34, .35, .05, .35, .4, "atbara", .05, 0, .06, 1.6, .90, 2.11, 1.75, .71),
  region("RS", "Red Sea", 1.7, .32, 0, 0, .25, .3, "none", .002, .002, 0, 0, .12, .42, .75, .30),
  region("NK", "North Kordofan", 2.8, .45, .02, .01, .50, 1.2, "none", .05, .16, 0, 0, 1.3, 6.6, 3.6, 1.0),
  region("SK", "South & West Kordofan", 3.6, .55, .01, .01, .50, 2.4, "none", .08, .08, 0, 0, 7.6, 6.0, 5.0, 1.1),
  region("ND", "North Darfur", 2.6, .62, 0, 0, .55, 3.2, "none", .02, .15, 0, 0, .7, 3.9, 2.9, .65),
  region("SD", "South Darfur", 4.0, .55, 0, 0, .45, 1.8, "none", .04, .25, 0, 0, 2.48, 2.6, 2.5, .10),
  region("ED", "East Darfur", 1.5, .50, 0, 0, .50, .8, "none", .04, .12, 0, 0, 2.9, 2.1, 1.9, .12),
  region("CD", "Central Darfur", 1.9, .52, 0, 0, .40, .9, "none", .02, .12, 0, 0, 2.6, 1.7, 1.7, .15),
  region("WD", "West Darfur", 1.7, .48, 0, 0, .45, 1.0, "none", .02, .12, 0, 0, 2.6, 2.3, 2.2, .30),
];
// How hard a failed rainy season lands: drier regions with fewer alternatives lose more. Author assumption.
const ARID = { ND: 1.4, RS: 1.35, NK: 1.3, KA: 1.2, ED: 1.1, WD: 1, SD: .95, CD: .9, SK: .9, GD: .85, KH: .9, WN: .8, BN: .7, SE: .75, RN: .7, NO: .7, GZ: .6 };
for (const r of REGIONS) r.arid = ARID[r.id];
{ // Rescale to anchors.
  const s = k => REGIONS.reduce((a, r) => a + r[k], 0);
  const pop = s("pop"); for (const r of REGIONS) r.pop *= POP / pop;
  const ipc = REGIONS.reduce((a, r) => a + r.pop * r.ipc, 0); for (const r of REGIONS) r.ipc *= ANCHOR.ipc3 / ipc;
  const p5 = REGIONS.reduce((a, r) => a + r.pop * r.ipc * r.p5, 0) / ANCHOR.ipc3; for (const r of REGIONS) r.p5 /= p5;
  for (const [k, n] of [["cat", "cattle"], ["she", "sheep"], ["goa", "goats"], ["cam", "camels"]]) { const t = s(k); for (const r of REGIONS) r[k] *= ANCHOR[n] / t; }
  for (const [k, n] of [["sor", "sorghum"], ["mil", "millet"], ["whe", "wheat"]]) { const t = s(k); for (const r of REGIONS) r[k] *= ANCHOR[n] / t; }
  const iw = REGIONS.reduce((a, r) => a + r.sor * r.irr, 0) / ANCHOR.sorghum; for (const r of REGIONS) r.irr /= iw;
}

// Monthly climatology, billion cubic metres. Rounded shape of the published border hydrograph, scaled to about 50 a year.
export const BLUE = [.9, .5, .5, .5, .7, 1.7, 6.8, 15.4, 12.3, 6.9, 2.6, 1.4];
export const WHITE = [2.4, 1.9, 1.8, 1.6, 1.6, 1.6, 1.7, 1.8, 2.1, 2.5, 2.6, 2.6];
export const ATBARA = [.1, 0, 0, 0, 0, .1, 1.6, 5.2, 3.5, .9, .3, .2];
export const DEMAND = [.9, .8, .6, .3, .3, .6, .9, .8, 1.1, 1.3, 1.1, .9]; // Blue Nile irrigation, Sudan
export const GERD = { full: 74, live: 59.2, dead: 14.8, evap: 1.7 };

export const DRAW0 = { rain: 1, irr: 1, price: 1, food: 1, p5: 1, herd: 1, flood: 1, move: 1, water: 1, econ: 1, s0: 58, h26: .75 };
const SPREAD = { rain: .22, irr: .22, price: .3, food: .28, p5: .55, herd: .4, flood: .4, move: .35, water: .28, econ: .3 };
export function draws(n, seed = 7) { // Seeded: the same state always gives the same range.
  let a = seed >>> 0;
  const u = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const z = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
  return Array.from({ length: n }, () => {
    const d = {}; for (const [k, s] of Object.entries(SPREAD)) d[k] = Math.exp(s * Math.max(-2.2, Math.min(2.2, z())));
    d.s0 = 46 + 22 * u(); d.h26 = .68 + .14 * u(); return d;
  });
}
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lgt = p => Math.log(p / (1 - p)), sig = x => 1 / (1 + Math.exp(-x));
export const union = ps => 1 - ps.reduce((a, p) => a * (1 - cl(p)), 1);

// Water balance for the regulated Blue Nile. Every cubic metre is inflow, storage change, evaporation or release.
export function hydrology(state, draw = DRAW0) {
  const { p, f } = state, seasons = Math.ceil(p.duration / 12) * 12, c = p.ops / 100;
  let S = draw.s0, Sr = 5, Sc = 0, dry = 0, low = 0; const out = [], shift = (p.start - 1) * 12;
  for (let t = 1; t <= MONTHS; t++) {
    const m = (t - 1) % 12, k = t - shift, on = k >= 1 && k <= seasons, down = k >= 1 && k <= p.duration;
    const ra = on ? cl(p.rain / 100 - .38 * p.drought / 100, -.75, .75) : 0;
    const ia = on ? cl(p.inflow / 100 - .40 * p.drought / 100, -.75, .75) : 0;
    let q = BLUE[m] * (1 + ia); const natural = q;
    // A failed season is felt from midsummer until the next rains, never before it happens.
    if (m >= 6 && m <= 9) { dry = ra; low = ia; }
    let hold = 0;
    if (f.cascade && t >= 36 && m >= 6 && m <= 9) { hold = Math.min(q * (.34 - .2 * c), 61.6 - Sc); Sc += hold; q -= hold; }
    const lost = f.fail === "gerd" && k >= 1, idle = f.outage === "gerd" && down;
    let rel, ev = 0, S0 = S;
    if (lost) { S = 0; S0 = 0; rel = q; }
    else if (idle) rel = q;
    else {
      ev = GERD.evap / 12 * cl(S / GERD.full);
      const frac = cl((S - GERD.dead) / GERD.live);
      const goal = 4.02 * (1 - (1 - c) * .75 * Math.max(0, .7 - frac) / .7) * (m === 6 ? 1 - (1 - c) * .35 : 1) * (m >= 4 && m <= 6 && frac > .8 ? 1 + .6 * c : 1);
      rel = cl(goal, 0, Math.max(0, S + q - ev - GERD.dead));
      S = S + q - ev - rel; if (S > GERD.full) { rel += S - GERD.full; S = GERD.full; }
    }
    const rosOut = ((f.fail === "gerd" || f.fail === "roseires") && k >= 1) || (f.outage === "roseires" && down);
    const need = DEMAND[m] + .5; let blue = rel, avail = rel;
    if (!rosOut) {
      avail = rel + Math.max(0, Sr - 1);
      const next = Math.min(cl(Sr + rel - Math.max(need, m === 5 || m === 6 ? rel + 1 : 0), 1, 6), Sr + Math.max(.4, .3 * rel)); // refill is gradual, so the river below keeps flowing
      blue = rel + Sr - next; Sr = next;
    } else Sr = 1;
    const volume = cl(avail / need);
    const atb = ATBARA[m] * (1 + .9 * ia), white = WHITE[m];
    out.push({ t, m, k, ra, ia, dry, low, natural, inflow: q, hold, cascade: Sc, storage: S, prev: S0, evap: ev, release: rel, blue, volume, white, atbara: atb,
      main: Math.max(.3, blue - DEMAND[m] * volume) + white * .93 + atb,
      surge: cl((blue - 13) / 8) * draw.flood, down, on });
  }
  return out;
}

export function simulate(state, draw = DRAW0) {
  const { p, f } = state, H = hydrology(state, draw), c = p.ops / 100, plan = f.aidPlan;
  const conf1 = (p.conflict - 55) / 45, ec1 = (p.econ - 35) / 65, aid1 = (p.aid - 54) / 46;
  const lossOf = d => d === "gerd" ? 0 : (HYDRO[d] ?? 0);
  const failSet = f.fail === "gerd" ? ["roseires", "sennar"] : f.fail === "roseires" ? ["roseires", "sennar"] : f.fail ? [f.fail] : [];
  const st = REGIONS.map(r => ({ r, x: r.ipc, x0: lgt(r.ipc), pr: 1, past: .82, herd: [r.cat, r.she, r.goa, r.cam], dead: [0, 0, 0, 0], wx: [], dry: 0, fl: 0, flFail: 0, sorN: r.sor * draw.h26, milN: r.mil * draw.h26, wheN: r.whe }));
  const nat = []; let my = { sorghum: ANCHOR.sorghum * draw.h26, millet: ANCHOR.millet * draw.h26, wheat: ANCHOR.wheat, maize: draw.h26, veg: 1 };
  let priceN = 1.12, cum = { crop: 0, herd: 0, power: 0, flood: 0, relief: 0 };
  for (const h of H) {
    const { t, m, k } = h, back = p.duration;
    // Harm arrives at once. Relief, imports, repairs and recovery have to be built up.
    const up = n => cl(t / n), conf = conf1 < 0 ? conf1 * up(9) : conf1, ec = ec1 > 0 ? ec1 * up(12) : ec1, aid = aid1 > 0 ? aid1 * up(6) : aid1, imports = p.imports > 100 ? 100 + (p.imports - 100) * up(4) : p.imports;
    // Outages last for the duration, then recover over a year (half that with a rehabilitation plan).
    const tail = plan ? 6 : 14, after = k < 1 ? 0 : k <= back ? 1 : cl(1 - (k - back) / tail);
    const net = f.infra ? .45 * after : 0;
    const out = new Set(k >= 1 ? failSet : []); if (f.outage && h.down) out.add(f.outage);
    let power = 0; for (const d of out) power += lossOf(d) * ANCHOR.hydroShare;
    const gerdOff = (f.fail === "gerd" && k >= 1) || (f.outage === "gerd" && h.down);
    power += (gerdOff ? .05 : 0) + .30 * (f.infra ? after : 0) + .22 * conf + .2 * Math.max(0, -h.low) * ANCHOR.hydroShare - .06 * ec - (plan ? .06 * cl(t / 18) : 0);
    power = cl(power, -.35, .95);
    const works = cl(1 - .32 * conf - net * draw.irr + (plan ? .08 * cl(t / 18) : 0), .12, 1.22);
    const timing = 1 + (c - .5) * .16;
    const pump = 1 - .3 * Math.max(0, power) + .1 * Math.max(0, -power);
    const sys = {
      blue: cl(Math.pow(h.volume, draw.irr) * (out.has("sennar") ? .35 : 1) * (out.has("roseires") && !out.has("sennar") ? .72 : 1) * cl(.7 + .3 * h.blue / 1.5, 0, 1) * works * timing * pump, 0, 1.25),
      white: cl((out.has("jebel") ? .68 : 1) * works * pump, 0, 1.25),
      main: cl((out.has("merowe") ? .85 : 1) * works * pump * cl(h.main / 3.2, .4, 1) * (.5 + .5 * timing), 0, 1.25),
      atbara: cl((out.has("setit") ? .55 : 1) * (out.has("girba") ? .5 : 1) * works * pump * (1 + .7 * Math.min(0, h.low)), 0, 1.25), none: 1 };
    const rainFx = (h.ra < 0 ? 1 + .95 * h.ra * draw.rain : h.ra < .2 ? 1 + .3 * h.ra : 1.06 - .8 * (h.ra - .2));
    const access = cl(1 - .30 * conf, .5, 1.22) * (1 + .10 * ec);
    // Regions: water delivery, flood, harvest.
    let newFlood = 0;
    for (const s of st) {
      const { r } = s, rainR = h.ra < 0 ? 1 + .95 * h.ra * draw.rain * r.arid : rainFx, w = r.sys === "none" ? 1 : sys[r.sys]; s.w = w; s.wx[m] = w;
      let nf = 0;
      if (m === 7) nf += ANCHOR.floodAffected / POP * draw.flood * Math.exp(3.6 * h.ra);
      if (r.sys !== "none") nf += r.flood * .55 * h.surge * (r.sys === "blue" || r.sys === "main" ? 1 : .2);
      let zone = k === 1 && f.fail ? cl((DAM_FAIL[f.fail].zone[r.id] ?? 0) * draw.flood, 0, .85) : 0;
      nf = cl(nf, 0, .6); s.newF = nf; s.zone = zone; newFlood += r.pop * (nf + zone);
      s.fl = cl(s.fl * .87 + nf); s.flFail = zone || s.flFail * (plan ? .93 : .955);
      const mean = (a, b) => { let n = 0, k = 0; for (let i = a; i <= b; i++) if (s.wx[i % 12] !== undefined) { n += s.wx[i % 12]; k++; } return k ? n / k : w; };
      s.inund = cl((s.inund ?? 0) * .94 + .6 * nf + .5 * zone);
      if (m === 10) {
        const ir = cl(p.irrDep / 100 * r.irr, 0, .97), wi = mean(5, 9);
        const y = cl(ir * wi + (1 - ir) * rainR, .08, 1.3) * access * (1 - s.inund);
        s.sorN = r.sor * y; s.milN = r.mil * cl(rainR, .08, 1.3) * access; s.vegN = cl(.85 * wi + .15 * rainR) * access * (1 - s.inund);
      }
      if (m === 2) s.wheN = r.whe * cl((s.wx[10] === undefined ? w : mean(10, 14)), .05, 1.25) * access * (1 - s.inund);
    }
    const sum = k => st.reduce((a, s) => a + s[k], 0);
    if (m === 10) { my.sorghum = sum("sorN"); my.millet = sum("milN"); my.maize = my.sorghum / ANCHOR.sorghum; my.veg = st.reduce((a, s) => a + (s.vegN ?? 1) * s.r.irr * s.r.sor, 0) / ANCHOR.sorghum; }
    if (m === 2) my.wheat = sum("wheN");
    // National cereal balance and price.
    const grow = Math.pow(1.025, t / 12), need = 6.95 * grow;
    const local = (my.sorghum + my.millet + my.wheat) * .85, imp = ANCHOR.imports * imports / 100 * (1 + .22 * ec);
    const food = .35 * (54 + 46 * aid) / 54, supply = local + imp + food;
    let ratio = supply / (7.57 * grow);
    if (m >= 7 && m <= 9) ratio = .7 * ratio + .3 * ((ANCHOR.sorghum + ANCHOR.millet) * .85 * rainFx * access + my.wheat * .85 + imp + food) / (7.57 * grow); // traders look ahead
    const goal = Math.pow(cl(ratio, .25, 1.6), -1.15 * draw.price) * (1 + .22 * conf) * (1 - .10 * ec) * (1 + .12 * Math.max(0, power));
    priceN += .35 * (goal - priceN);
    // Livestock, food phases and movement.
    let n = { t, m, ipc3: 0, ipc4: 0, ipc5: 0, water: 0, idpNew: 0, flood: 0, sam: 0, dead: [0, 0, 0, 0], herd: [0, 0, 0, 0], idpBy: { flood: 0, drought: 0, food: 0 } };
    const reg = {};
    const idpBase = Math.exp((-.08 + .16 * conf) * t / 12);
    for (const s of st) {
      const { r } = s;
      const grass = cl(1 + 1.15 * h.ra * draw.rain * (h.ra < 0 ? r.arid : .25), .15, 1.1);
      if (m >= 6 && m <= 9) s.past += .35 * (grass - s.past);
      const river = r.nile * (1 - Math.min(1, s.w)) * .4, lw = cl(p.livWater / 100 * (1 - .5 * r.arid * Math.max(0, -h.dry)) * (1 - river), .05, 1.2);
      const heat = Math.max(0, -h.dry) / .38, vet = cl(.3 + .3 * conf - (plan ? .25 : 0), 0, 1);
      const stress = cl(.50 * (1 - s.past) + .38 * (1 - lw) + .08 * heat + .10 * vet + .3 * s.flFail);
      s.stress = stress;
      const dryM = m >= 1 && m <= 5 ? 1.6 : m >= 6 && m <= 9 ? .5 : .75;
      const rate = Math.pow(Math.max(0, stress - .10), 1.15) * .95 * draw.herd * (plan ? .6 : 1) / 12 * dryM;
      const full = [r.cat, r.she, r.goa, r.cam];
      [1, .72, .45, .22].forEach((v, i) => {
        const die = s.herd[i] * cl(rate * v + s.zone * .35); s.dead[i] += die; s.herd[i] -= die;
        if (stress < .16) s.herd[i] += Math.min(full[i] - s.herd[i], s.herd[i] * .05 / 12);
      });
      const herdR = (s.herd[0] * 6 + s.herd[1] + s.herd[2]) / (full[0] * 6 + full[1] + full[2]);
      const milk = herdR * (1 - .75 * stress);
      const prod = r.sor + r.mil + r.whe, own = prod ? cl((s.sorN + s.milN + s.wheN) / prod, 0, 1.3) : 1;
      const farm = cl(.75 - r.past * .4 - (r.id === "KH" ? .45 : 0), .1, 1);
      const job = r.nile * (1 - s.w);
      const inc = cl(.45 * farm * (1 - own) + .5 * r.past * (1 - milk) + .35 * job + .10 * Math.max(0, power) - .12 * ec, -.3, .9);
      s.inc = inc;
      const lean = m >= 5 && m <= 8 ? .04 : m >= 10 || m === 0 ? -.03 : 0;
      const push = (.65 * Math.log(priceN) + 1.25 * inc + .55 * conf - .50 * aid - .06 * ec + .9 * s.flFail + .6 * s.fl);
      const damp = draw.food * (push > 0 ? 1.2 * Math.tanh(push / 1.2) : .6 * Math.tanh(push / .6)); // effects level off instead of growing without limit
      const target = sig(s.x0 + lean + damp); s.x += .33 * (target - s.x);
      const dl = lgt(cl(s.x, .01, .99)) - s.x0;
      const p4 = cl(ANCHOR.ipc4 / ANCHOR.ipc3 * Math.exp(.55 * dl), .1, .6);
      const p5 = cl(ANCHOR.ipc5 / ANCHOR.ipc3 * r.p5 * Math.exp((2.1 * dl + .5 * conf) * Math.sqrt(draw.p5)) * Math.exp(.5 * Math.log(draw.p5)) * (1 - .55 * aid), 0, .16);
      const x3 = r.pop * s.x;
      // Safe water: today's gap plus the part of the remaining people newly cut off.
      const w0 = ANCHOR.unsafeWater / POP;
      const cut = union([r.nile * .5 * Math.max(0, 1 - s.w) * draw.water, .22 * Math.max(0, power) * (r.id === "KH" ? 1.6 : 1) * draw.water, (1 - r.nile) * .3 * r.arid * Math.max(0, -h.dry) * draw.water, .5 * s.fl, .7 * s.flFail]);
      const better = .06 * Math.max(0, -conf) + (plan ? .10 * cl(t / 12) : 0);
      const wat = cl(w0 + (1 - w0) * cut - better, .05, 1); s.wat = wat;
      const mF = cl((.30 * s.fl + .65 * s.flFail) * draw.move), mD = cl(.16 * Math.max(0, 1 - s.past - .2) * (1 - r.nile) * draw.move), mH = cl(.22 * Math.max(0, s.x * p4 - r.ipc * ANCHOR.ipc4 / ANCHOR.ipc3) * draw.move);
      const mv = union([mF, mD, mH]);
      const sam = cl(Math.pow((x3 * p4) / (r.pop * r.ipc * ANCHOR.ipc4 / ANCHOR.ipc3), .75) * (1 + .35 * (wat - w0)) * (1 - .25 * aid), .3, 3.5);
      n.ipc3 += x3; n.ipc4 += x3 * p4; n.ipc5 += x3 * p5; n.water += r.pop * wat; n.idpNew += r.pop * mv;
      n.flood += r.pop * union([s.fl, s.flFail]); n.sam += r.pop * r.ipc / ANCHOR.ipc3 * ANCHOR.sam * sam;
      n.idpBy.flood += r.pop * mF; n.idpBy.drought += r.pop * mD; n.idpBy.food += r.pop * mH;
      s.dead.forEach((d, i) => { n.dead[i] += d; n.herd[i] += s.herd[i]; });
      reg[r.id] = { ipc3: s.x, p4, p5, w: s.w, own, stress, milk, water: wat, move: mv, flood: union([s.fl, s.flFail]), inc, dead: [...s.dead], cereal: s.sorN + s.milN + s.wheN };
    }
    const agM = ANCHOR.agVA / 12, tot = my.sorghum + my.millet + my.wheat, full = ANCHOR.sorghum + ANCHOR.millet + ANCHOR.wheat;
    const cropI = .8 * tot / full + .2 * my.veg, milkN = REGIONS.reduce((a, r) => a + reg[r.id].milk * r.cat, 0) / ANCHOR.cattle;
    const gdp = ANCHOR.agVA / ANCHOR.agShare, lastDead = nat.length ? nat[nat.length - 1].dead : [0, 0, 0, 0];
    cum.crop += (1 - cropI) * agM * .56 * draw.econ; cum.herd += (1 - milkN) * agM * .40 * draw.econ + n.dead.reduce((a, d, i) => a + (d - lastDead[i]) * [.45, .07, .045, .8][i], 0) * draw.econ;
    cum.power += power * .13 * (gdp - ANCHOR.agVA) / 12 * draw.econ;
    cum.flood += (newFlood - REGIONS.reduce((a, r) => a + r.pop * st.find(s => s.r === r).zone, 0)) * .5 * draw.econ + st.reduce((a, s) => a + s.r.pop * s.zone, 0) * 2.2 * draw.econ;
    cum.relief += n.ipc3 * ANCHOR.hnrp / ANCHOR.targeted / 12;
    const cont = cl(24 + 40 * (n.water / POP - ANCHOR.unsafeWater / POP) / .3 + 30 * n.flood / 6 + (m >= 6 && m <= 9 ? 12 : 0) + 14 * conf - 10 * aid, 2, 100);
    Object.assign(n, { h, reg, power, sys, idp: Math.min(POP * .6, ANCHOR.idp * idpBase + n.idpNew), price: priceN, need, supply, local, imp, foodAid: food,
      crop: { ...my }, cereals: tot, cropI, milk: milkN, meat: n.herd.reduce((a, x, i) => a + x * [6, 1, 1, 7][i], 0) / (ANCHOR.cattle * 6 + ANCHOR.sheep + ANCHOR.goats + ANCHOR.camels * 7) * (1 - .3 * REGIONS.reduce((a, r) => a + reg[r.id].stress * r.cat, 0) / ANCHOR.cattle),
      delivery: REGIONS.reduce((a, r) => a + reg[r.id].w * r.nile * r.pop, 0) / REGIONS.reduce((a, r) => a + r.nile * r.pop, 0),
      income: REGIONS.reduce((a, r) => a + reg[r.id].inc * r.pop, 0) / POP, disease: cont, health: cl(.40 + .22 * conf + .15 * Math.max(0, power) - (plan ? .08 : 0) - .06 * aid, .1, .9),
      cost: { ...cum }, floodNow: newFlood });
    nat.push(n);
  }
  return nat;
}

// Difference from business as usual, run with the same draw. Additional people are never the sum of causes.
export const METRICS = {
  affected: { name: "Extra people affected", unit: "M people", bad: 1, d: 1 },
  ipc3:     { name: "In acute food insecurity (IPC 3+)", unit: "M people", bad: 1, d: 1, level: 1 },
  ipc5:     { name: "In catastrophe conditions (IPC 5)", unit: "K people", bad: 1, d: 0, level: 1 },
  cattle:   { name: "Extra cattle deaths", unit: "M head", bad: 1, d: 2 },
  shoats:   { name: "Extra sheep and goat deaths", unit: "M head", bad: 1, d: 2 },
  camels:   { name: "Extra camel deaths", unit: "K head", bad: 1, d: 0 },
  crop:     { name: "Cereal output against the usual path", unit: "%", bad: -1, d: 0 },
  land:     { name: "Farmland losing over 20% of output", unit: "% of cereal land", bad: 1, d: 0, level: 1 },
  price:    { name: "Real food price against the usual path", unit: "%", bad: 1, d: 0 },
  idp:      { name: "Extra people displaced", unit: "M people", bad: 1, d: 2 },
  water:    { name: "Extra people without safe water", unit: "M people", bad: 1, d: 1 },
  delivery: { name: "Nile water delivered to users", unit: "% of today", bad: -1, d: 0, level: 1 },
  power:    { name: "Grid electricity lost", unit: "% of supply", bad: 1, d: 0 },
  econ:     { name: "Cumulative economic damage", unit: "US$ bn", bad: 1, d: 1 },
  relief:   { name: "Extra relief funding needed, cumulative", unit: "US$ bn", bad: 1, d: 1 },
  sam:      { name: "Children with severe acute malnutrition", unit: "K a year", bad: 1, d: 0, level: 1 },
};
export function measure(a, b) { // scenario month a, business-as-usual month b
  let aff = 0, land = 0, allLand = 0; const by = {};
  for (const r of REGIONS) {
    const x = a.reg[r.id], y = b.reg[r.id], up = (p, q) => Math.max(0, p - q) / Math.max(.02, 1 - q);
    const live = Math.max(0, x.inc - y.inc) * .35;
    const u = union([up(x.ipc3, y.ipc3), up(x.water, y.water), up(x.flood, y.flood), up(x.move, y.move), live]);
    aff += r.pop * u; const area = r.sor + r.mil * 3 + r.whe * .5; allLand += area; if (y.cereal > 0 && x.cereal / y.cereal < .8) land += area;
    by[r.id] = { affected: u, ipc3: x.ipc3, crop: y.cereal > .001 ? x.cereal / y.cereal - 1 : 0, w: x.w, stress: x.stress, flood: x.flood, move: x.move, water: x.water, p5: x.p5 * x.ipc3, dead: x.dead.map((d, i) => d - y.dead[i]) };
  }
  const tot = c => c.crop + c.herd + c.power + c.flood;
  return { affected: aff, ipc3: a.ipc3, dIpc3: a.ipc3 - b.ipc3, ipc4: a.ipc4, ipc5: a.ipc5 * 1000, dIpc5: (a.ipc5 - b.ipc5) * 1000,
    cattle: a.dead[0] - b.dead[0], shoats: a.dead[1] + a.dead[2] - b.dead[1] - b.dead[2], sheep: a.dead[1] - b.dead[1], goats: a.dead[2] - b.dead[2], camels: (a.dead[3] - b.dead[3]) * 1000,
    crop: (a.cereals / b.cereals - 1) * 100, land: land / allLand * 100, price: (a.price / b.price - 1) * 100, idp: a.idp - b.idp, water: a.water - b.water,
    delivery: a.delivery * 100, power: (a.power - b.power) * 100, econ: tot(a.cost) - tot(b.cost), relief: a.cost.relief - b.cost.relief, sam: a.sam * 1000, by };
}
const BAU = compose([]);
export const bauState = () => ({ p: { ...BAU.p }, f: { ...BAU.f }, keys: [] });
const memo = new Map();
function bauRuns(n) { if (!memo.has(n)) memo.set(n, draws(n).map(d => [d, simulate(BAU, d)])); return memo.get(n); }
let central; const bauCentral = () => central ??= simulate(BAU);

export function run(state, n = 40) { // central path plus the 10th to 90th percentile across assumption draws
  const sim = simulate(state), bau = bauCentral(), path = sim.map((a, i) => measure(a, bau[i])), bauPath = bau.map(b => measure(b, b));
  const keys = [...Object.keys(METRICS), "dIpc3", "dIpc5", "sheep", "goats", "ipc4"], lo = {}, hi = {};
  const all = bauRuns(n).map(([d, b]) => simulate(state, d).map((a, i) => measure(a, b[i])));
  for (const k of keys) {
    lo[k] = []; hi[k] = [];
    for (let i = 0; i < MONTHS; i++) { const v = all.map(r => r[i][k]).sort((x, y) => x - y), c = path[i][k]; lo[k][i] = Math.min(c, v[Math.floor(.1 * (n - 1))] ?? c); hi[k][i] = Math.max(c, v[Math.ceil(.9 * (n - 1))] ?? c); }
  }
  const regDead = Object.fromEntries(REGIONS.map(r => [r.id, HORIZONS.map(([t]) => { const v = all.map(x => x[t - 1].by[r.id].dead[0]).sort((x, y) => x - y); return [v[Math.floor(.1 * (n - 1))], v[Math.ceil(.9 * (n - 1))]]; })]));
  return { state, sim, bau, path, bauPath, lo, hi, n, regDead };
}
// One change at a time around the current state.
export function sensitivity(state, t, key = "dIpc3") {
  const at = p => measure(simulate({ ...state, p })[t - 1], bauCentral()[t - 1])[key], mid = at(state.p);
  return Object.entries(CONTROLS).map(([k, c]) => {
    const s = (c.max - c.min) * .2, v = x => at({ ...state.p, [k]: Math.min(c.max, Math.max(c.min, x)) });
    return { k, name: c.name, lo: v(state.p[k] - s) - mid, hi: v(state.p[k] + s) - mid, step: s, unit: c.unit };
  }).sort((a, b) => Math.max(Math.abs(b.lo), Math.abs(b.hi)) - Math.max(Math.abs(a.lo), Math.abs(a.hi)));
}
// How much of the result disappears when one assumption returns to its baseline.
export function drivers(state, t, key = "dIpc3") {
  const at = s => measure(simulate(s)[t - 1], bauCentral()[t - 1])[key], full = at(state), out = [];
  for (const [k, c] of Object.entries(CONTROLS)) if (state.p[k] !== c.base) out.push({ name: c.name, v: full - at({ ...state, p: { ...state.p, [k]: c.base } }) });
  const label = { cascade: "Extra Ethiopian dams", fail: "Dam failure", outage: "Dam outage", infra: "Network disruption", aidPlan: "Recovery plan" };
  for (const k of Object.keys(FLAGS)) if (state.f[k]) out.push({ name: label[k], v: full - at({ ...state, f: { ...state.f, [k]: FLAGS[k] } }) });
  return { full, parts: out.sort((a, b) => Math.abs(b.v) - Math.abs(a.v)) };
}
// Dated events read from the simulated path. A scenario that never crosses a threshold gets no event.
export function events(res) {
  const { sim, bau, path } = res, ev = [], first = (g, phase, tone, text) => { const i = sim.findIndex((s, i) => g(s, i)); if (i >= 0) ev.push({ t: i + 1, phase, tone, text: typeof text === "function" ? text(sim[i], i) : text }); };
  const f = res.state.f;
  const t0 = (res.state.p.start - 1) * 12 + 1;
  if (f.fail) ev.push({ t: t0, phase: "Water", tone: "red", text: `Hypothetical loss of the ${DAM_FAIL[f.fail].name}. Warning, evacuation and rescue dominate.` });
  if (f.outage) ev.push({ t: t0, phase: "Water", tone: "amber", text: `${DAM_FAIL[f.outage].name} stops regulating water and generating power.` });
  first((s, i) => path[i].power > 10, "Power", "amber", (s, i) => `Grid supply falls ${Math.round(path[i].power)}% below the usual path. Pumps and hospitals are first affected.`);
  first((s, i) => s.delivery < bau[i].delivery - .15, "Water", "amber", s => `Water delivered to Nile users drops to ${Math.round(s.delivery * 100)}% of today.`);
  first(s => s.h.ra < -.12 && s.m === 6, "Farming", "amber", s => `Rains start ${Math.round(-s.h.ra * 100)}% short. Planting is delayed and seedlings fail.`);
  first((s, i) => s.floodNow > bau[i].floodNow + .5 && !(i === t0 - 1 && f.fail), "Water", "red", s => `Flooding reaches about ${s.floodNow.toFixed(1)} million people this month.`);
  first((s, i) => path[i].price > 10, "Markets", "amber", "Real food prices pass 10% above the usual path.");
  first((s, i) => path[i].cattle > .3, "Herds", "amber", "Extra cattle deaths pass 300,000. Distress sales spread.");
  first((s, i) => s.m === 10 && path[i].crop < -8, "Farming", "red", (s, i) => `Main harvest comes in ${Math.round(-path[i].crop)}% below the usual path.`);
  first((s, i) => s.m === 2 && s.crop.wheat < bau[i].crop.wheat * .85, "Farming", "amber", (s, i) => `Irrigated wheat harvest is ${Math.round((1 - s.crop.wheat / bau[i].crop.wheat) * 100)}% down.`);
  first((s, i) => path[i].dIpc3 > 1, "People", "red", "One million more people are in acute food insecurity.");
  first((s, i) => path[i].dIpc3 > 5, "People", "red", "Five million more people are in acute food insecurity.");
  first(s => s.ipc5 > ANCHOR.ipc5 * 2, "People", "red", "People in catastrophe conditions double from the early 2026 level. Famine review would be needed.");
  first((s, i) => path[i].idp > .5, "People", "amber", "Half a million more people are displaced.");
  first((s, i) => path[i].econ > 5, "Economy", "amber", "Cumulative damage passes US$5 billion.");
  first((s, i) => s.h.hold > 1, "Water", "gold", "New upstream reservoir starts storing wet-season water.");
  first((s, i) => i > 5 && path[i].dIpc3 < -1, "People", "green", "One million fewer people are in acute food insecurity than on the usual path.");
  first((s, i) => i > 5 && path[i].crop > 4, "Farming", "green", "Harvests run ahead of the usual path.");
  const peak = path.reduce((b, x, i) => x.dIpc3 > path[b].dIpc3 ? i : b, 0);
  if (path[peak].dIpc3 > .5) { ev.push({ t: peak + 1, phase: "People", tone: "red", text: `Extra food insecurity peaks at ${path[peak].dIpc3.toFixed(1)} million people.` });
    const r = path.findIndex((x, i) => i > peak && x.dIpc3 < path[peak].dIpc3 / 2); if (r > 0) ev.push({ t: r + 1, phase: "People", tone: "green", text: "Extra food insecurity has halved from its peak." }); }
  return ev.sort((a, b) => a.t - b.t);
}
