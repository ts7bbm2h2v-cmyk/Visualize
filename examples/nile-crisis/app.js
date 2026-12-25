// Interface. One state object S feeds every view. Views build once, then update() refills their dynamic slots.
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem("nile-crisis-" + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("nile-crisis-" + k, JSON.stringify(v)); return true; } catch { return false; } } };
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dateOf = t => MON[(t - 1) % 12] + " " + (2027 + Math.floor((t - 1) / 12));
const spanOf = t => HORIZONS.find(h => h[0] === t)?.[1] ?? t + " months";
const COL = ["#3b8fe0", "#c9922e", "#d9534a", "#2f9e74"];
const CMP = [COL[0], COL[1], COL[3], COL[2]]; // comparison slots, ending in red because presets put the worst case last
const S = { st: compose(["D"]), t: 12, view: "overview", layer: "ipc3", over: { rivers: true, dams: true, cities: true, farm: false, unsure: false }, region: null, box: "sudan", dam: "gerd", dmode: "all", cmp: ["BAU", "D", "H", "I"], cmpKey: "dIpc3", runs: 40, side: "All", kind: "All", live: store.get("live", null) };
let R;

const f1 = (v, d = 1) => { const a = Math.abs(v); return a.toLocaleString("en-US", { minimumFractionDigits: a && a < 10 ? d : 0, maximumFractionDigits: a < 10 ? d : 0 }); };
const mil = v => Math.abs(v) >= 10 && Math.abs(v) < 100 ? Math.abs(v).toFixed(1) : f1(v); // 21.4 and 22.1 million must stay distinguishable
const sign = v => v > 0 ? "+" : v < 0 ? "−" : "";
function val(k, v, short) { // one formatter for every number on the page
  const m = METRICS[k] ?? { d: 1 }, s = m.level ? "" : sign(+v.toFixed(m.d ?? 1)); const u = m.unit ?? "";
  if (short && !u.startsWith("%") && Math.abs(v) < (u.startsWith("K") ? .5 : .005)) return "0";
  if (u.startsWith("%")) return s + f1(v, 0) + "%";
  if (u.startsWith("US$") && v && Math.abs(v) < .95) return sign(v) + "$" + Math.round(Math.abs(v) * 100) * 10 + (short ? "M" : " million");
  if (u.startsWith("US$")) return s + "$" + f1(v, 1) + (short ? "bn" : " billion");
  if (u.startsWith("K")) return s + (Math.abs(v) >= 1000 ? f1(v / 1000, 1) + (short ? "M" : " million") : (Math.round(Math.abs(v) / (Math.abs(v) >= 100 ? 10 : 1)) * (Math.abs(v) >= 100 ? 10 : 1)) + (short ? "K" : v ? ",000" : ""));
  const w = Math.abs(v) < .005 ? 0 : v; return s + (Math.abs(w) >= 10 ? mil(w) : f1(w, Math.abs(w) < 1 ? 2 : m.d || 1)) + (short ? "M" : " million");
}
METRICS.dIpc3 = { name: "Extra people in acute food insecurity", unit: "M people", bad: 1, d: 1 };
METRICS.sheep = { name: "Extra sheep deaths", unit: "M head", bad: 1, d: 2 }; METRICS.goats = { name: "Extra goat deaths", unit: "M head", bad: 1, d: 2 };
const range = (k, i = S.t - 1, r = R) => { const a = r.lo[k][i], b = r.hi[k][i]; return Math.abs(b - a) < 1e-6 ? (Math.abs(a) < 1e-6 ? "no change" : "same in every run") : val(k, a, 1) === val(k, b, 1) ? (/^0%?$/.test(val(k, a, 1)) ? "no change" : "about the same in every run") : val(k, a, 1) + " to " + val(k, b, 1); };
const tone = (k, v) => { const m = METRICS[k], h = v * (m.bad ?? 1); return h > 0 ? "red" : h < 0 ? "green" : "mute"; };
const cite = ids => ids.map(i => `<a href="${esc(SOURCES[i][3])}" target="_blank" rel="noopener">${esc(SOURCES[i][0])}</a>, ${esc(SOURCES[i][2])}`).join(" · ");

const EXPLAIN = {
  affected: ["Sudan, 17 modelled regions", "Union of extra food insecurity, lost safe water, flooding, displacement and lost livelihood in each region, so one person is counted once.", "Population implied by IPC: 19.5 million is 41%", ["fao"]],
  ipc3: ["Sudan", "Regional baseline share, moved by real food price, lost farm, herd and wage income, conflict, floods and aid. Effects level off.", "19.5 million, Feb to May 2026", ["fao", "wfp"]],
  dIpc3: ["Sudan", "Scenario minus the business-as-usual path run with the same assumptions.", "Business as usual in the same month", ["fao", "wfp"]],
  ipc5: ["Sudan", "Share of the food insecure in IPC Phase 5, rising steeply in regions already in conflict. This counts people in catastrophe. It is not a Famine classification.", "Nearly 135,000, Feb to May 2026", ["fao", "ipc"]],
  cattle: ["Sudan", "Monthly losses once pasture, water, heat and disease stress pass a threshold, less the losses expected anyway.", "33.5 million cattle", ["liv", "her", "hoa"]],
  shoats: ["Sudan", "As for cattle, with sheep at 72% and goats at 45% of cattle sensitivity.", "42.9 million sheep, 33.8 million goats", ["liv"]],
  camels: ["Sudan", "As for cattle, at 22% of cattle sensitivity.", "5.1 million camels", ["liv"]],
  crop: ["Sudan, harvest currently in use", "Rain, irrigation delivery, farm access and flooding set each region's sorghum, millet and wheat.", "5.2 million tonnes in 2025. The 2026 harvest is assumed 25% lower", ["cfsam", "dep", "st4"]],
  land: ["Sudan, cereal regions", "Share of modelled cereal land in regions where output is more than 20% below the usual path.", "Business as usual in the same month", ["cfsam"]],
  price: ["Sudan, national average", "Cereal supply against need, plus conflict, power and purchasing power. Inflation is excluded.", "Business as usual. Prices already rose in November 2026", ["ifp"]],
  idp: ["Sudan", "Flood, drought and hunger movement combined without double counting, on top of a slowly changing war total.", "8.59 million displaced, 16 Nov 2026", ["iom"]],
  water: ["Sudan", "People newly cut off by failed delivery, power loss, dry wells or flood contamination.", "About 17 million already lack safe water", ["fao"]],
  delivery: ["Regions that use the Nile and its tributaries", "River volume, control structures, canals, pumps and power. This is water reaching users, not water in the river.", "100% is delivery today, which is already degraded", ["whe", "bas"]],
  power: ["National grid", "Hydropower lost by dam, network damage, conflict and low flow.", "About 1,900 MW, 48% of it hydropower", ["act", "euaa"]],
  econ: ["Sudan, sum since January 2027", "Lost crops, herds, milk, power-dependent output and flood damage. Dam repair is excluded because no reliable cost exists.", "Agriculture adds $11.02 billion a year", ["ge"]],
  relief: ["Sudan, sum since January 2027", "Extra people in IPC 3+ times $142 a year.", "$3.3 billion plan for 23.3 million people", ["hnrp"]],
  sam: ["Children under five, annual rate", "Moves with people in emergency conditions, unsafe water and aid.", "825,000 expected in 2026", ["uni"]],
};

// State changes
let raf = 0, slow = 0;
function solve(n = S.runs) { R = run(S.st, n); }
function touched() { const b = compose(S.st.keys); return JSON.stringify([b.p, b.f]) !== JSON.stringify([S.st.p, S.st.f]); }
const nameOf = (keys, adj) => (keys.length ? keys.map(k => SCENARIOS[k].name).join(" + ") : "Business as usual") + (adj ? ", adjusted" : "");
const kindOf = st => st.f.fail || st.f.outage ? ["Hypothetical event", "hyp"] : st.f.cascade ? ["Includes proposed dams", "prop"] : ["Simulated", "sim"];
function changed(full = true) { S.runs = 40; if (full) solve(40); else { R = run(S.st, 9); clearTimeout(slow); slow = setTimeout(() => { solve(40); paint(); }, 160); } paint(); keep(); }
function keep() { store.set("last", { st: S.st, t: S.t, cmp: S.cmp }); }
function setT(t) { S.t = Math.max(1, Math.min(MONTHS, t)); paint(); }
function setKeys(keys) { S.st = compose(keys); changed(); VIEWS[S.view].sync?.(); }
function toggle(k) { let a = S.st.keys; a = a.includes(k) ? a.filter(x => x !== k) : [...a.filter(x => x !== SCENARIOS[k].not), k].sort(); setKeys(a); }
let timer = 0;
function play(on = !timer) { clearInterval(timer); timer = 0; if (on) { if (S.t >= MONTHS) S.t = 0; timer = setInterval(() => { if (S.t >= MONTHS) return play(false); setT(S.t + 1); }, 420); } const b = $("#play"); b.textContent = on ? "Pause" : "Play five years"; b.setAttribute("aria-pressed", !!on); }
function flash(m) { const f = $("#flash"); f.textContent = m; f.style.display = "block"; clearTimeout(flash.t); flash.t = setTimeout(() => f.style.display = "none", 3200); }

// Tooltip
const tip = $("#tip");
function showTip(e, html) { tip.innerHTML = html; tip.style.display = "block"; const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = Math.max(6, Math.min(innerWidth - w - 8, e.clientX + 14)) + "px"; tip.style.top = Math.max(6, Math.min(innerHeight - h - 8, e.clientY + 14)) + "px"; }
const hideTip = () => tip.style.display = "none";

// Charts
const trim = s => s.replace(/(\.\d*?)0+(?=\D|$)/, "$1").replace(/\.(?=\D|$)/, "").replace(/^\$?0(M|K|bn)$/, "0"); // 5.0M reads 5M on an axis
function niceMax(v) { const p = 10 ** Math.floor(Math.log10(v || 1)); return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map(x => x * p).find(x => x >= v) ?? v; }
function lineChart(el, { series, fmt, h = 230, min = 0, label = "", base }) {
  if (!el) return; const W = el.clientWidth || 600, L = 54, Rr = 12, T = 12, B = 26, n = series[0].v.length;
  let hi = -1e9, lo = 1e9; for (const s of series) { hi = Math.max(hi, ...s.v, ...(s.hi ?? [])); lo = Math.min(lo, ...s.v, ...(s.lo ?? [])); }
  if (base !== undefined) { hi = Math.max(hi, base); lo = Math.min(lo, base); }
  if (min !== null) lo = Math.min(min, lo); const span = hi - lo || 1; hi = lo < 0 ? hi + span * .06 : lo > 0 ? hi + span * .08 : niceMax(hi || 1); if (lo < 0) lo -= span * .06;
  const x = i => L + i / (n - 1) * (W - L - Rr), y = v => T + (1 - (v - lo) / (hi - lo)) * (h - T - B);
  const path = v => v.map((q, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(q).toFixed(1)).join("");
  const step = [1, 2, 2.5, 5, 10].map(q => q * 10 ** Math.floor(Math.log10((hi - lo) / 4))).find(q => (hi - lo) / q <= 5) ?? (hi - lo) / 4, ticks = []; for (let q = Math.ceil(lo / step) * step; q <= hi + 1e-9; q += step) ticks.push(Math.abs(q) < step / 1e6 ? 0 : q);
  el.innerHTML = `<svg height="${h}" role="img" aria-label="${esc(label)}">${ticks.map(q => `<line x1="${L}" x2="${W - Rr}" y1="${y(q)}" y2="${y(q)}" stroke="${q === 0 && lo < 0 ? "#54698a" : "#22324a"}"/><text x="${L - 8}" y="${y(q) + 4}" text-anchor="end">${esc(trim(fmt(q)))}</text>`).join("")}
${[0, 12, 24, 36, 48].map(i => `<text x="${x(i)}" y="${h - 6}" text-anchor="${i ? "middle" : "start"}">${2027 + i / 12}</text>`).join("")}
${series.map(s => s.lo ? `<path d="${path(s.hi)}${s.lo.map((q, i) => i).reverse().map(i => "L" + x(i).toFixed(1) + " " + y(s.lo[i]).toFixed(1)).join("")}Z" fill="${s.c}" opacity=".17"/>` : "").join("")}
${base !== undefined ? `<line x1="${L}" x2="${W - Rr}" y1="${y(base)}" y2="${y(base)}" stroke="#a3b3c8" stroke-width="1.5" stroke-dasharray="6 4"/>` : ""}
<line x1="${x(S.t - 1)}" x2="${x(S.t - 1)}" y1="${T}" y2="${h - B}" stroke="#eaf0f7" stroke-opacity=".6"/>
${series.map(s => `<path d="${path(s.v)}" fill="none" stroke="${s.c}" stroke-width="2" stroke-linejoin="round" ${s.dash ? 'stroke-dasharray="5 4"' : ""}/>`).join("")}
${series.map(s => `<circle cx="${x(S.t - 1)}" cy="${y(s.v[S.t - 1])}" r="4.5" fill="${s.c}" stroke="#0b1422" stroke-width="2"/>`).join("")}</svg>${series.length > 1 ? `<div class="keys">${series.map(s => `<span><i style="background:${s.c}"></i>${esc(s.name)}</span>`).join("")}</div>` : ""}`;
  const svg = $("svg", el), idx = e => { const b = svg.getBoundingClientRect(); return Math.max(0, Math.min(n - 1, Math.round((e.clientX - b.left - L) / (W - L - Rr) * (n - 1)))); };
  svg.onpointermove = e => { const i = idx(e); showTip(e, `<b>${dateOf(i + 1)}</b>` + series.map(s => `<div><span>${esc(s.name)}</span><span>${esc(fmt(s.v[i]))}</span></div>` + (s.lo ? `<div class="mute"><span>Range</span><span>${esc(fmt(s.lo[i]))} to ${esc(fmt(s.hi[i]))}</span></div>` : "")).join("")); };
  svg.onpointerleave = hideTip; svg.onclick = e => { hideTip(); setT(idx(e) + 1); };
}
// Horizontal bars around a zero line, with an optional range whisker.
function bars(rows, { fmt, l = 210, act } = {}) {
  const lo = Math.min(0, ...rows.map(r => Math.min(r.v, r.lo ?? r.v))), hi = Math.max(1e-9, 0, ...rows.map(r => Math.max(r.v, r.hi ?? r.v))), p = v => (v - lo) / (hi - lo) * 100;
  return `<div class="rows" style="--l:${l}px">` + rows.map(r => { const tag = act ? "button" : "div"; return `<${tag} class="row" ${act ? `data-act="${act}" data-k="${esc(r.k)}"` : ""} ${r.tip ? `data-tip="${esc(r.tip)}"` : ""}><span>${r.name}</span><span class="t"><i style="left:${p(Math.min(0, r.v))}%;width:${Math.max(.3, Math.abs(p(r.v) - p(0)))}%;background:${r.c ?? "var(--blue)"};${r.v < 0 ? "border-radius:4px 0 0 4px" : ""}"></i>${r.lo !== undefined ? `<u style="left:${p(r.lo)}%;width:${p(r.hi) - p(r.lo)}%"></u>` : ""}<em style="left:${p(0)}%"></em></span><span>${esc(fmt(r.v))}</span></${tag}>`; }).join("") + "</div>";
}

// Map: one instance, moved between views.
const LAYERS = {
  ipc3: { name: "Food insecurity", grp: "Food security", c: "#e0574c", lo: .15, hi: .85, f: m => m.ipc3, t: "Share of people in IPC 3 or worse", fmt: v => f1(v * 100, 0) + "%" },
  affected: { name: "People newly affected", grp: "Population", c: "#d98cc0", lo: 0, hi: .8, f: m => m.affected, t: "Share of people affected beyond the usual path", fmt: v => f1(v * 100, 0) + "%" },
  w: { name: "Nile water shortfall", grp: "Water", c: "#4a9fee", lo: 0, hi: .9, f: m => Math.max(0, 1 - m.w), t: "Shortfall in delivery. Regions off the river stay dark", fmt: v => f1(v * 100, 0) + "%" },
  crop: { name: "Crop loss", grp: "Agriculture", c: "#d9a03a", lo: 0, hi: .8, f: m => Math.max(0, -m.crop), t: "Cereal output below the usual path", fmt: v => f1(v * 100, 0) + "%" },
  stress: { name: "Herd stress", grp: "Livestock", c: "#c98a5a", lo: .05, hi: .6, f: m => m.stress, t: "Pasture, water, heat and disease stress index", fmt: v => f1(v * 100, 0) },
  flood: { name: "Flood exposure", grp: "Water", c: "#46b4c9", lo: 0, hi: .4, f: m => m.flood, t: "Share of people still affected by flooding", fmt: v => f1(v * 100, 0) + "%" },
  move: { name: "New displacement", grp: "Displacement", c: "#a48be8", lo: 0, hi: .3, f: m => m.move, t: "Share of people newly displaced by water and food shocks", fmt: v => f1(v * 100, 0) + "%" },
};
const mix = (a, b, t) => { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = h(a), y = h(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const shade = (L, v) => mix("#1b2b43", L.c, Math.max(0, Math.min(1, (v - L.lo) / (L.hi - L.lo))) ** .85);
const NAMES = { "Central Darfur": "CD", "Southern Darfur": "SD", Gedarif: "GD", "Blue Nile": "BN", Sennar: "SE", Northern: "NO", "River Nile": "RN", "North Darfur": "ND", "Western Darfur": "WD", "Red Sea": "RS", Kassala: "KA", "White Nile": "WN", "South Kordufan": "SK", "Eastern Darfur": "ED", Gezira: "GZ", Khartoum: "KH", "North Kordufan": "NK" };
const WEAK = new Set(["ND", "SD", "CD", "WD", "ED", "SK", "NK", "BN"]); // active conflict, few surveys
const REG = Object.fromEntries(REGIONS.map(r => [r.id, r]));
const merc = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI;
const PX = (lon, lat) => [(lon - 20) * 20, -merc(lat) * 20];
const geoPath = ([, type, co]) => { const line = l => l.map((p, i) => (i ? "L" : "M") + PX(p[0], p[1]).map(v => v.toFixed(1)).join(" ")).join(""); const d = type.includes("Polygon"); return (type.startsWith("Multi") ? (d ? co.flat() : co) : d ? co : [co]).map(l => line(l) + (d ? "Z" : "")).join(""); };
const centre = ([, type, co]) => { const rings = type === "MultiPolygon" ? co.map(p => p[0]) : [co[0]]; const big = rings.sort((a, b) => b.length - a.length)[0]; let a = 0, x = 0, y = 0; for (let i = 0; i < big.length - 1; i++) { const q = big[i][0] * big[i + 1][1] - big[i + 1][0] * big[i][1]; a += q; x += (big[i][0] + big[i + 1][0]) * q; y += (big[i][1] + big[i + 1][1]) * q; } return [x / (3 * a), y / (3 * a)]; };
const BOX = { sudan: [21.4, 8.2, 39.2, 22.6], basin: [21, 1.5, 42.5, 32], blue: [30.5, 8.6, 39.6, 17.2] };
const map = document.createElement("div"); map.className = "map";
map.innerHTML = `<div class="mapctl"><button data-act="box" data-k="sudan">Sudan</button><button data-act="box" data-k="basin">Basin</button><button data-act="zoom" data-k="1.35" aria-label="Zoom in">+</button><button data-act="zoom" data-k="0.74" aria-label="Zoom out">−</button></div><svg role="img" aria-label="Map of Sudan and the Nile Basin"><defs><pattern id="hat" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line y2="7" stroke="#fff" stroke-opacity=".33" stroke-width="1.4"/></pattern><pattern id="farmp" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.5" fill="#9fe0a8" fill-opacity=".75"/></pattern></defs><g id="mg"></g><g id="ml"></g></svg><div class="legend" id="lg"></div>`;
const M = { k: 1, x: 0, y: 0, W: 0, H: 0 };
{
  const g = $("#mg", map), core = ["EGY", "ETH", "SDS"], order = ["sobat", "white", "atbara", "blue", "main"];
  g.innerHTML = GEO.countries.filter(c => c[0] !== "SDN").map(c => `<path class="ctry ${core.includes(c[0]) ? "core" : ""}" d="${geoPath(c)}" vector-effect="non-scaling-stroke"/>`).join("")
    + GEO.states.map(s => `<path class="reg" data-r="${NAMES[s[0]]}" d="${geoPath(s)}" vector-effect="non-scaling-stroke"/>`).join("")
    + `<g id="ov" pointer-events="none">${GEO.states.map(s => `<path data-o="${NAMES[s[0]]}" d="${geoPath(s)}" fill="none"/>`).join("")}</g>`
    + `<g id="rv">${GEO.lakes.map(l => `<path class="lake" d="${geoPath(l)}"/>`).join("")}${GEO.rivers.sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])).map(r => `<path class="riv" data-v="${r[0]}" stroke="${r[0] === "white" || r[0] === "sobat" ? "#8fb7dc" : "#4aa8ff"}" d="${geoPath(r)}" vector-effect="non-scaling-stroke"/><path class="flow" d="${geoPath(r)}" vector-effect="non-scaling-stroke"/>`).join("")}</g>`;
}
function fit(b) { const [a, c] = PX(b[0], b[3]), [d, e] = PX(b[2], b[1]); M.k = Math.min(M.W / (d - a), M.H / (e - c)); M.x = M.W / 2 - (a + d) / 2 * M.k; M.y = M.H / 2 - (c + e) / 2 * M.k; }
const CENTRES = Object.fromEntries(GEO.states.map(s => [NAMES[s[0]], centre(s)])); CENTRES.KH = [32.6, 16.05]; CENTRES.GZ = [33.1, 14.75]; CENTRES.NO = [29.3, 19.3]; CENTRES.SE = [34.0, 12.75];
function damMark(d, z) {
  const out = S.st.f.fail === d.id ? "fail" : S.st.f.outage === d.id && R.sim[S.t - 1].h.down ? "out" : "", on = S.dam === d.id && S.view === "dams";
  const c = out === "fail" || out === "out" ? "#ff6a5e" : d.status.startsWith("Proposed") ? "#eabf68" : d.status.startsWith("Damaged") || d.status.includes("unverified") || d.status.includes("outages") ? "#ff9f5a" : "#ffffff";
  const prop = d.status.startsWith("Proposed"), r = d.id === "gerd" || d.id === "aswan" ? 7 : 5.5; let extra = "";
  if (d.id === "gerd" && !out) { const s = R.sim[S.t - 1].h.storage / 74; extra = `<circle r="13" fill="none" stroke="#2b4d73" stroke-width="4"/><circle r="13" fill="none" stroke="#4aa8ff" stroke-width="4" stroke-dasharray="${s * 81.7} 90" transform="rotate(-90)"/>`; }
  return `<g class="dam" data-act="dam" data-k="${d.id}" transform="translate(${z[0].toFixed(1)} ${z[1].toFixed(1)})" tabindex="0" role="button" aria-label="${esc(d.name)}"><circle r="17" fill="transparent"/>${extra}${on ? '<circle r="18" fill="none" stroke="#fff" stroke-width="1.5"/>' : ""}${out ? `<path d="M-6-6L6 6M6-6L-6 6" stroke="${c}" stroke-width="3.5"/>` : `<rect x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" transform="rotate(45)" fill="${prop ? "#0a1220" : c}" stroke="${prop ? c : "#0a1220"}" stroke-width="2" ${prop ? 'stroke-dasharray="3 2"' : ""}/>`}</g>`;
}
function drawMap() {
  const b = map.getBoundingClientRect(); if (!b.width) return;
  if (Math.abs(b.width - M.W) > 2 || Math.abs(b.height - M.H) > 2) { M.W = b.width; M.H = b.height; if (BOX[S.box]) fit(BOX[S.box]); }
  $("#mg", map).setAttribute("transform", `translate(${M.x} ${M.y}) scale(${M.k})`);
  const by = R.path[S.t - 1].by, L = LAYERS[S.layer], h = R.sim[S.t - 1].h;
  $$(".reg", map).forEach(p => { p.setAttribute("fill", shade(L, L.f(by[p.dataset.r]))); p.classList.toggle("on", p.dataset.r === S.region); });
  $$("[data-o]", map).forEach(p => { const r = REG[p.dataset.o]; p.setAttribute("fill", S.over.farm && (r.sor + r.whe > .28) ? "url(#farmp)" : S.over.unsure && WEAK.has(r.id) ? "url(#hat)" : "none"); });
  $("#rv", map).style.display = S.over.rivers ? "" : "none";
  const flow = { blue: h.blue, white: h.white, main: h.main, atbara: h.atbara, sobat: 1.1 }; $$(".riv", map).forEach(p => p.setAttribute("stroke-width", (1.3 + Math.min(7, Math.sqrt(flow[p.dataset.v]) * 1.7)).toFixed(1)));
  const P = (lon, lat) => { const [x, y] = PX(lon, lat); return [x * M.k + M.x, y * M.k + M.y]; }, lab = [], zoom = M.k, wide = zoom > 1.45;
  const boxes = $$(".mapctl,.legend", map).map(e => [e.offsetLeft - 4, e.offsetTop - 4, e.offsetLeft + e.offsetWidth + 4, e.offsetTop + e.offsetHeight + 4]), put = (x, y, s, cls, force) => { const w = s.length * 6.6 + 4, q = [x - w / 2, y - 12, x + w / 2, y + 4]; if (q[0] < 2 || q[2] > M.W - 2 || q[1] < 2 || q[3] > M.H - 2) return; if (!force && boxes.some(o => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1])) return; boxes.push(q); lab.push(`<text class="lab ${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${esc(s)}</text>`); };
  const marks = []; if (S.over.dams) for (const d of DAMS) { const z = P(d.lon, d.lat); if (z[0] < -20 || z[1] < -20 || z[0] > M.W + 20 || z[1] > M.H + 20) continue; if (zoom < 1.2 && ["kajbar", "toshka", "barrages", "beles"].includes(d.id)) continue; boxes.push([z[0] - 9, z[1] - 9, z[0] + 9, z[1] + 9]); marks.push([d, z]); }
  const short = { gerd: "GERD", setit: "Atbara–Setit", girba: "Khashm el-Girba", aswan: "Aswan High Dam", barrages: "Nile barrages", toshka: "Toshka" };
  for (const [d, z] of marks) if (zoom > 1.1 || ["gerd", "merowe", "aswan", "roseires"].includes(d.id)) put(z[0], z[1] - 15 - (d.id === "gerd" ? 6 : 0), short[d.id] ?? d.name.replace(" Dam", ""), "", d.id === "gerd");
  if (wide) for (const r of REGIONS) { const z = P(...CENTRES[r.id]); put(z[0], z[1], r.name, "", 0); }
  for (const [n, lon, lat, s] of [["Egypt", 28.5, 26.5], ["Ethiopia", 40.2, 8.6], ["South Sudan", 30.2, 7.3], ["Eritrea", 38.4, 16.1], ["Chad", 21.9, 16.3], ["Libya", 22.8, 26.5]]) { const z = P(lon, lat); put(z[0], z[1], n, "n"); }
  if (!wide) { const z = P(29, 14.5); put(z[0], z[1], "Sudan", "n", 1); }
  if (S.over.rivers) for (const [n, lon, lat] of [["White Nile", 32.1, 11.6], ["Blue Nile", 34.6, 12.75], ["Main Nile", 34.6, 18.6], ["Atbara", 35.1, 16.7]]) { const z = P(lon, lat); put(z[0], z[1], n, "r"); }
  if (S.over.cities) for (const [n, lon, lat, cap] of CITIES) { if (zoom < 1.2 && !cap) continue; const z = P(lon, lat), a = lab.length; put(z[0], z[1] + 17, n, "c"); if (lab.length > a) lab.push(`<circle cx="${z[0]}" cy="${z[1]}" r="${cap ? 3.5 : 2.5}" fill="#fff" stroke="#0a1220"/>`); }
  $("#ml", map).innerHTML = lab.join("") + marks.map(([d, z]) => damMark(d, z)).join("");
  $("#lg", map).innerHTML = `<b>${L.name}</b>, ${dateOf(S.t)}<br><span class="mute">${L.t}</span><div class="ramp" style="background:linear-gradient(90deg,${[0, .25, .5, .75, 1].map(q => shade(L, L.lo + q * (L.hi - L.lo))).join(",")})"></div><div class="tk"><span>${L.fmt(L.lo)}</span><span>${L.fmt((L.lo + L.hi) / 2)}</span><span>${L.fmt(L.hi)}+</span></div>${S.over.dams ? `<div class="ic"><span>◆ operating</span><span style="color:#ff9f5a">◆ damaged or unclear</span><span style="color:#eabf68">◇ proposed</span><span style="color:#ff6a5e">✕ lost in scenario</span></div>` : ""}`;
}
{
  const svg = $("svg", map); let drag = null;
  svg.onpointerdown = e => { drag = [e.clientX, e.clientY, M.x, M.y, false]; };
  addEventListener("pointermove", e => { if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; if (!drag[4] && Math.hypot(dx, dy) < 6) return; if (e.pointerType === "touch" && !drag[4] && Math.abs(dy) > Math.abs(dx)) { drag = null; return; } drag[4] = true; S.box = ""; M.x = drag[2] + dx; M.y = drag[3] + dy; hideTip(); cancelAnimationFrame(raf); raf = requestAnimationFrame(drawMap); });
  addEventListener("pointerup", () => { if (drag?.[4]) { map.dataset.dragged = "1"; setTimeout(() => delete map.dataset.dragged, 30); } drag = null; }); addEventListener("pointercancel", () => drag = null);
  svg.addEventListener("wheel", e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const b = svg.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.12 : .89, e.clientX - b.left, e.clientY - b.top); }, { passive: false });
  svg.addEventListener("pointermove", e => { if (drag?.[4]) return; const g = e.target.closest(".dam"), r = e.target.closest(".reg"); if (g) { const d = DAMS.find(x => x.id === g.dataset.k); showTip(e, `<b>${esc(d.name)}</b><br>${esc(d.country)}, ${esc(d.river)}<br>${esc(d.status)}`); } else if (r) showTip(e, regionTip(r.dataset.r)); else hideTip(); });
  svg.addEventListener("pointerleave", hideTip);
}
function zoomAt(f, x = M.W / 2, y = M.H / 2) { const k = Math.max(.5, Math.min(9, M.k * f)); M.x = x - (x - M.x) * k / M.k; M.y = y - (y - M.y) * k / M.k; M.k = k; S.box = ""; drawMap(); }
const regionTip = id => { const m = R.path[S.t - 1].by[id], q = (a, b) => `<div><span>${a}</span><span>${b}</span></div>`; return `<b>${esc(REG[id].name)}</b>` + q("Food insecure", f1(m.ipc3 * 100, 0) + "%") + q("Newly affected", f1(m.affected * 100, 0) + "%") + q("Cereal output", sign(Math.round(m.crop * 100)) + f1(m.crop * 100, 0) + "%") + (REG[id].sys === "none" ? q("Nile water", "not dependent") : q("Water delivered", f1(m.w * 100, 0) + "%")) + q("Extra cattle deaths", f1(Math.max(0, m.dead[0]) * 1000, 0) + "K"); };
new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(drawMap); }).observe(map);

// Shared pieces
function headline() {
  const x = R.path[S.t - 1], d = x.dIpc3, n = nameOf(S.st.keys, touched()), w = S.t === 1 ? "after 30 days" : S.t === 3 ? "after 90 days" : "after " + spanOf(S.t);
  if (!S.st.keys.length && !touched()) return `Without a new shock, about ${mil(x.ipc3)} million Sudanese face acute hunger ${w}`;
  if (Math.abs(d) < .15) return `${n}: little change in hunger ${w}, compared with the usual path`;
  return `${n}: ${mil(d)} million ${d > 0 ? "more" : "fewer"} people in acute food insecurity ${w}`;
}
const kpi = k => { const v = R.path[S.t - 1][k], t = tone(k, METRICS[k].level ? v - R.bauPath[S.t - 1][k] : v); return `<button class="kpi" data-act="why" data-k="${k}"><span><i class="dot" style="background:var(--${t})"></i>${METRICS[k].name}</span><b>${val(k, v)}</b><small>${range(k)}</small></button>`; };
const SCEN = () => [["BAU", []], ...Object.keys(SCENARIOS).map(k => [k, [k]])];
const memoRun = new Map(); // scenario presets at 24 draws, computed once
function preset(id) { const st = cmpState(id), key = JSON.stringify([st.p, st.f]); if (!memoRun.has(key)) { if (memoRun.size > 40) memoRun.clear(); memoRun.set(key, run(st, 24)); } return memoRun.get(key); }
function cmpState(id) { if (id === "BAU") return compose([]); if (id === "NOW") return S.st; if (id === "BEST") return compose(["A", "J"]); if (id.startsWith("S:")) return store.get("saves", []).find(s => "S:" + s.name === id)?.st ?? compose([]); return compose(id.split("+")); }
const cmpName = id => id === "BAU" ? "Business as usual" : id === "NOW" ? "Current settings" : id === "BEST" ? "Best case: agreement and recovery" : id.startsWith("S:") ? id.slice(2) : id.split("+").map(k => SCENARIOS[k].name).join(" + ");
function table(keys, res = R) {
  const i = S.t - 1;
  return `<div class="scroll"><table><thead><tr><th>Indicator</th><th class="n">Usual path</th><th class="n">Scenario</th><th class="n">Range across assumptions</th><th>Unit and scope</th></tr></thead><tbody>${keys.map(k => { const m = METRICS[k], b = res.bauPath[i][k]; return `<tr data-act="why" data-k="${k}"><td><button class="lk">${m.name}</button></td><td class="n">${m.level ? val(k, b, 1) : "0"}</td><td class="n"><b>${val(k, res.path[i][k], 1)}</b></td><td class="n">${range(k, i, res)}</td><td class="mute">${m.unit}, ${EXPLAIN[k][0].toLowerCase().replace("sudan", "Sudan").replace("nile", "Nile").replace("january", "January")}</td></tr>`; }).join("")}</tbody></table></div>`;
}
function matrix(keys) { return `<div class="scroll"><table><thead><tr><th>Indicator</th>${HORIZONS.map(h => `<th class="n">${h[1]}</th>`).join("")}</tr></thead><tbody>${keys.map(k => `<tr data-act="why" data-k="${k}"><td><button class="lk">${METRICS[k].name}</button></td>${HORIZONS.map(([t]) => `<td class="n">${val(k, R.path[t - 1][k], 1)}<br><small>${range(k, t - 1)}</small></td>`).join("")}</tr>`).join("")}</tbody></table></div>`; }
function chain() {
  const s = R.sim[S.t - 1], b = R.bau[S.t - 1], x = R.path[S.t - 1], p = v => sign(Math.round(v)) + f1(v, 0) + "%", c = (v, a, r) => v <= -r ? "r" : v <= -a ? "a" : v >= a ? "g" : "";
  const rain = s.h.dry * 100, q = (s.h.blue / b.h.blue - 1) * 100, del = (s.delivery / b.delivery - 1) * 100, sup = (s.supply / b.supply - 1) * 100;
  const cells = [["Last rains, Sudan", p(rain), c(rain, 10, 25)], ["Blue Nile below Roseires", p(q), c(-Math.abs(q), 20, 50)], ["Water delivered", p(del), c(del, 5, 25)], ["Cereal harvest", p(x.crop), c(x.crop, 5, 20)], ["Cereal supply", p(sup), c(sup, 4, 15)], ["Real food price", p(x.price), c(-x.price, 5, 25)], ["Household income", p(-(s.income - b.income) * 100), c(-(s.income - b.income) * 100, 3, 12)], ["Food insecure", sign(x.dIpc3) + mil(x.dIpc3) + "M", c(-x.dIpc3, .5, 3)]];
  return `<div class="chain">${cells.map(([n, v, k]) => `<div class="${k}"><b>${v}</b>${n}</div>`).join("")}</div>`;
}
const ICON = {
  overview: "M3 12l9-8 9 8M6 10v10h12V10", intel: "M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18", dams: "M4 4v16h16L12 4zM4 9h10M4 14h13", simulator: "M4 6h9m4 0h3M4 12h3m4 0h9M4 18h11m4 0h1M15 4v4M9 10v4M17 16v4", people: "M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM3 20c0-4 3-6 6-6s6 2 6 6M16 4.5a3.5 3.5 0 010 6.5M18 14c2 .8 3 3 3 6", food: "M12 21V8M12 8c0-3 2-5 5-5 0 3-2 5-5 5zM12 13c0-3-2-5-5-5 0 3 2 5 5 5zM12 18c0-3 2-5 5-5 0 3-2 5-5 5z", map: "M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14", timeline: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l4 2", compare: "M5 20V10M10 20V4M15 20v-8M20 20V7", methods: "M6 3h9l4 4v14H6zM9 11h7M9 15h7M9 7h3",
  A: "M3 12l4-4 5 4 5-4 4 4M7 16l3 3 2-2 2 2 3-3", B: "M4 6h7v6H7l-3 3zM20 10h-6v6h3l3 3z", C: "M4 4v16h16L12 4z", D: "M12 4v2M5 7l1.5 1.5M19 7l-1.5 1.5M12 9a4 4 0 100 8 4 4 0 000-8M3 20h18", E: "M7 13a4 4 0 010-8 5 5 0 019-1 4 4 0 011 9M8 17l-1 3M12 17l-1 3M16 17l-1 3", F: "M4 4v16h7l-2-5 3-3-2-4 1-4zM16 8l4 12h-5", G: "M13 3L5 13h6l-1 8 8-11h-6z", H: "M4 20V9h4v11M8 13h12M12 13v7M16 13v7M4 6l3-3 3 3", I: "M12 3l9 17H3zM12 10v4M12 17v.5", J: "M12 20s-8-5-8-11a4.500 4.500 0 018-2.500A4.500 4.500 0 0120 9c0 6-8 11-8 11zM9 12h6M12 9v6",
};
const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
const kindTag = k => `<span class="tag ${{ Hypothetical: "hyp", "Worst plausible": "hyp", Proposed: "prop", Response: "res" }[k] ?? ""}">${k}</span>`;
const scCards = () => `<div class="sc">${Object.entries(SCENARIOS).map(([k, s]) => `<button data-act="sc" data-k="${k}" aria-pressed="${S.st.keys.includes(k)}"><span class="top">${icon(k)}${kindTag(s.kind)}</span><b>${s.name}</b><span class="d">${s.text}</span></button>`).join("")}</div>`;
const intelCard = x => `<article><div class="meta"><span class="tag k-${x.k}">${KINDS[x.k]}</span><span>${esc(x.on)}</span><span>${esc(x.side)}</span></div><h3>${esc(x.t)}</h3><p>${esc(x.b)}</p><small>${cite(x.s)}</small></article>`;
const mapSlot = '<div class="slot" style="height:100%"></div>';
const slotMap = () => { const s = $(".slot"); if (s && map.parentNode !== s) { s.append(map); M.W = 0; } drawMap(); };

// Views
const LAYERBTN = () => `<div class="btns">${Object.entries(LAYERS).map(([k, l]) => `<button data-act="layer" data-k="${k}" aria-pressed="${S.layer === k}">${l.name}</button>`).join("")}</div>`;
const VIEWS = {
  overview: { name: "Executive overview", html: () => `<div class="hero"><div>${mapSlot}</div><div><div id="o1"></div></div></div>
    <section><h2>How the shock reaches people</h2><div id="chain"></div></section>
    <section><h2>What is happening now</h2><p class="lede">Ethiopia and Egypt are in open dispute over money and new dams. Sudan is caught between them, at war, and coming out of one of its driest seasons on record.</p><div class="intel">${INTEL.filter(x => x.key).map(intelCard).join("")}</div><div class="btns"><button data-act="go" data-k="intel">See all intelligence</button></div></section>
    <div class="g2"><section><h2>Every scenario on one scale</h2><p class="mute" id="o3t"></p><div id="o3"></div></section><section><h2>What would help most</h2><p class="mute" id="o4t"></p><div id="o4"></div></section></div>
    <section class="g3"><div><h3>Which dams matter most to Sudan?</h3><p>GERD sets the timing of the Blue Nile. Roseires and Sennar lift it into the Gezira canals. Merowe supplies the most power.</p><div class="btns"><button data-act="go" data-k="dams">Open the dam database</button></div></div><div><h3>What if Ethiopia builds more?</h3><p>Three more dams would mostly change when water arrives. In this model they matter to Sudan if they fill during a drought without coordination.</p><div class="btns"><button data-act="keys" data-k="B+C+D">Try that combination</button></div></div><div><h3>Who is most exposed?</h3><p>River failures hit Al Jazirah, Sennar, Khartoum and the north. Drought and war hit Darfur and Kordofan, which hardly use the Nile.</p><div class="btns"><button data-act="go" data-k="map">Open the map</button></div></div></section>`,
    update() {
      const x = R.path[S.t - 1], [kn, kc] = kindOf(S.st);
      $("#o1").innerHTML = `<span class="tag ${kc}">${kn}</span><h1 style="margin-top:12px">${esc(headline())}</h1><div style="margin-top:22px"><div class="big">${val("affected", x.affected)}</div><p>people affected beyond the usual path, each counted once<br><small>Range ${range("affected")}. Illustrative estimate, not a forecast.</small></p></div><div class="kpis">${["ipc3", "ipc5", "cattle", "crop", "price", "idp", "delivery", "econ"].map(kpi).join("")}</div>`;
      $("#chain").innerHTML = chain();
      $("#o3t").textContent = `Extra people in acute food insecurity, ${spanOf(S.t)}. Select one to load it.`;
      $("#o3").innerHTML = bars(Object.keys(SCENARIOS).map(k => { const r = preset(k), i = S.t - 1, v = r.path[i].dIpc3; return { k, name: SCENARIOS[k].name, v, lo: r.lo.dIpc3[i], hi: r.hi.dIpc3[i], c: v > 0 ? "var(--red)" : "var(--green)", tip: "Range " + range("dIpc3", i, r) }; }), { fmt: v => val("dIpc3", v, 1), act: "load" });
      $("#o4t").textContent = `Change in extra food insecurity if one action is added to the current scenario, ${spanOf(S.t)}. The actions differ in cost and difficulty.`;
      $("#o4").innerHTML = helps();
    } },
  intel: { name: "Geopolitical intelligence", html: () => `<section><h1>A dispute over money, dams and law, with Sudan in the middle</h1><p class="lede">Each item says who claims it and how well it is supported. An allegation stays labelled as one. Research was read on ${RESEARCHED}.</p>
    <div class="btns"><button class="go" id="live">Check for newer developments</button><small id="lmsg">Asks Claude to search the web when you open this page inside Claude. Results are unreviewed.</small></div><div id="liveout"></div></section>
    <section class="pos"><div><h2>Egypt</h2><ul><li>Wants a binding agreement on filling, operation and dry years.</li><li>Calls GERD a threat to downstream water security.</li><li>Rejects Ethiopia's accusation of obstruction, Al Jazeera reports.</li><li>Signed a memorandum with Sudan in November 2026 on water projects and repairs.</li></ul></div><div><h2>Ethiopia</h2><ul><li>Says GERD is a sovereign project that harms no one downstream.</li><li>Rejects the 1959 treaty, which it never signed.</li><li>Claims more than $22.5 billion for blocked projects.</li><li>Plans three further Blue Nile dams.</li></ul></div><div><h2>Sudan</h2><ul><li>Stands with Egypt on a binding deal.</li><li>Could gain steadier flow, power and fewer floods from coordination.</li><li>Is split between the army and the Rapid Support Forces.</li><li>Has limited capacity to manage its own dams during the war.</li></ul></div></section>
    <section><h2>Developments</h2><div class="btns" id="i1"></div><div class="btns" id="i2"></div><div class="intel" id="i3"></div></section>`,
    update() {
      const sides = ["All", ...new Set(INTEL.map(x => x.side))];
      $("#i1").innerHTML = sides.map(s => `<button data-act="side" data-k="${s}" aria-pressed="${S.side === s}">${s}</button>`).join("");
      $("#i2").innerHTML = ["All", ...Object.keys(KINDS)].map(s => `<button data-act="kind" data-k="${s}" aria-pressed="${S.kind === s}">${KINDS[s] ?? "Any support level"}</button>`).join("");
      const a = INTEL.filter(x => (S.side === "All" || x.side === S.side) && (S.kind === "All" || x.k === S.kind)); $("#i3").innerHTML = a.map(intelCard).join("") || "<p>No item matches both filters.</p>"; liveShow();
    } },
  dams: { name: "Dams & water infrastructure", html: () => `<section><h1>Sixteen named structures, and what depends on them</h1><p class="lede">Proposed dams are drawn hollow. Figures marked (ref) are general reference values that were not rechecked for this briefing.</p><div class="btns" id="d0"></div></section><div class="hero"><div>${mapSlot}</div><div id="d1"></div></div><section><h2>Storage compared</h2><p class="mute">Billion cubic metres, total or gross. The Blue Nile carries about 50 a year.</p><div id="d2"></div></section><section><h2>Blue Nile water balance in this scenario</h2><p class="mute">Flow below Roseires, and GERD storage. Select a month to move the whole dashboard.</p><div class="g2"><div class="chart" id="d3"></div><div class="chart" id="d4"></div></div></section><section><h2>Database</h2><div id="d5"></div></section>`,
    enter() { S.box = "blue"; M.W = 0; },
    update() {
      const F = { all: "All", Ethiopia: "Ethiopia", Sudan: "Sudan", Egypt: "Egypt", Proposed: "Proposed only" }, list = DAMS.filter(d => S.dmode === "all" || d.country === S.dmode || (S.dmode === "Proposed" && d.status.startsWith("Proposed")));
      $("#d0").innerHTML = Object.entries(F).map(([k, n]) => `<button data-act="dmode" data-k="${k}" aria-pressed="${S.dmode === k}">${n}</button>`).join("");
      $("#d1").innerHTML = damCard(DAMS.find(d => d.id === S.dam));
      $("#d2").innerHTML = bars(DAMS.filter(d => d.gcap && list.includes(d)).sort((a, b) => b.gcap - a.gcap).map(d => ({ k: d.id, name: esc(d.name), v: d.gcap, c: d.status.startsWith("Proposed") ? "var(--amber)" : "var(--blue)" })), { fmt: v => f1(v, 1), act: "dam", l: 250 }) + '<div class="keys"><span><i style="background:var(--blue)"></i>Built</span><span><i style="background:var(--amber)"></i>Proposed</span></div>';
      lineChart($("#d3"), { label: "Blue Nile flow", fmt: v => f1(v), series: [{ name: "Without any dam", v: R.sim.map(s => s.h.natural), c: "#8b9bb2", dash: 1 }, { name: "Below Roseires, billion m³ a month", v: R.sim.map(s => s.h.blue), c: COL[0] }] });
      lineChart($("#d4"), { label: "GERD storage", fmt: v => f1(v, 0), base: 74, series: [{ name: "GERD storage, billion m³ (full at 74)", v: R.sim.map(s => s.h.storage), c: COL[0] }, ...(S.st.f.cascade ? [{ name: "Held in new upstream dams", v: R.sim.map(s => s.h.cascade), c: COL[1] }] : [{ name: "GERD storage, usual path", v: R.bau.map(s => s.h.storage), c: "#8b9bb2", dash: 1 }])] });
      $("#d5").innerHTML = `<div class="scroll"><table><thead><tr><th>Name</th><th>Country</th><th>River</th><th>Status</th><th>Purpose</th><th>Storage</th><th>Power</th></tr></thead><tbody>${list.map(d => `<tr data-act="dam" data-k="${d.id}"><td><button class="lk">${esc(d.name)}</button></td><td>${d.country}</td><td>${esc(d.river)}</td><td>${esc(d.status)}</td><td>${esc(d.purpose)}</td><td>${esc(d.cap)}</td><td>${esc(d.mw)}</td></tr>`).join("")}</tbody></table></div>`;
    } },
  simulator: { name: "Scenario simulator", html: () => `<section><h1>Combine scenarios, then change the assumptions</h1><p class="lede">Select one or several. Each selection sets the sliders below, and every slider changes every figure on the page.</p><div id="s0">${scCards()}</div></section>
    <div class="simg"><section class="panel"><h2>Controls</h2><div class="ctl" id="s1"></div></section><section><div id="s2"></div>
    <div class="btns"><button class="go" data-act="run">Run simulation</button><button data-act="reset">Reset</button><button data-act="compare">Compare</button><button data-act="save">Save</button><button data-act="csv">Export table</button><button data-act="json">Export settings</button><button data-act="go" data-k="methods">Assumptions and method</button></div><div class="btns" id="saves"></div>
    <div id="s3"></div><h2 style="margin-top:30px">Food insecurity over five years</h2><div class="chart" id="s4"></div></section></div>
    <section><h2>Cause and effect this month</h2><div id="chain"></div></section>
    <div class="g2"><section><h2>What drives this result</h2><p class="mute">People added or removed by each setting, when returned to its baseline alone.</p><div id="s5"></div></section><section><h2>Which slider matters most from here</h2><p class="mute">Change in extra food insecurity when a slider moves by a fifth of its range.</p><div id="s6"></div></section></div>
    <section><h2>All horizons</h2><p class="mute">Range across assumptions beneath each figure.</p><div id="s7"></div></section>`,
    enter() { this.sync(); }, sync() { $("#s1").innerHTML = controls(); },
    update() {
      $("#s0").innerHTML = scCards(); const n = nameOf(S.st.keys, touched()), [kn, kc] = kindOf(S.st), i = S.t - 1;
      $("#s2").innerHTML = `<span class="tag ${kc}">${kn}</span><h2 style="margin:10px 0 0;font-size:26px">${esc(headline())}</h2><p class="mute" id="ens">Ranges from ${R.n} assumption draws.${S.st.f.fail ? " This is a hypothetical event, not a prediction." : ""}</p>`;
      $("#s3").innerHTML = table(["affected", "ipc3", "ipc5", "cattle", "shoats", "crop", "land", "price", "idp", "water", "delivery", "power", "econ", "relief"]);
      lineChart($("#s4"), { label: "People in acute food insecurity", min: null, fmt: v => mil(v) + "M", series: [{ name: n, v: R.path.map(p => p.ipc3), lo: R.lo.ipc3, hi: R.hi.ipc3, c: COL[2] }, { name: "Usual path", v: R.bauPath.map(p => p.ipc3), c: "#8b9bb2", dash: 1 }] });
      $("#chain").innerHTML = chain(); const d = drivers(S.st, S.t); d.parts = d.parts.filter(p => Math.abs(p.v) >= .05);
      $("#s5").innerHTML = d.parts.length ? bars(d.parts.map(p => ({ name: p.name, v: p.v, c: p.v > 0 ? "var(--red)" : "var(--green)" })), { fmt: v => val("dIpc3", v, 1) }) + '<p class="s" style="margin-top:8px">Parts do not add up to the total, because pressures compound.</p>' : "<p>All settings are at their baseline.</p>";
      const q = sensitivity(S.st, S.t).slice(0, 8), mx = Math.max(.05, ...q.flatMap(x => [Math.abs(x.lo), Math.abs(x.hi)]));
      $("#s6").innerHTML = `<div class="rows">${q.map(x => `<div class="row"><span>${x.name}</span><span class="t">${[["lo", "var(--blue)"], ["hi", "var(--amber)"]].map(([k, c]) => { const v = x[k], w = Math.abs(v) / mx * 50; return `<i style="left:${v < 0 ? 50 - w : 50}%;width:${w}%;background:${c};${v < 0 ? "border-radius:4px 0 0 4px" : ""};${Math.sign(x.lo) === Math.sign(x.hi) && x.lo ? (k === "lo" ? "bottom:9px" : "top:9px") : ""}"></i>`; }).join("")}<em style="left:50%"></em></span><span>±${f1(Math.max(Math.abs(x.lo), Math.abs(x.hi)), 1)}M</span></div>`).join("")}</div><div class="keys"><span><i style="background:var(--blue)"></i>Slider lower</span><span><i style="background:var(--amber)"></i>Slider higher</span></div>`;
      $("#s7").innerHTML = matrix(["affected", "ipc3", "ipc5", "cattle", "shoats", "camels", "crop", "land", "price", "idp", "water", "delivery", "power", "econ", "relief", "sam"]);
      $("#saves").innerHTML = store.get("saves", []).map(s => `<button data-act="open" data-k="${esc(s.name)}">${esc(s.name)}</button><button data-act="drop" data-k="${esc(s.name)}" aria-label="Delete ${esc(s.name)}">✕</button>`).join("");
    } },
  people: { name: "Sudan humanitarian impact", html: () => `<section><h1 id="h0"></h1><p class="lede" id="h00"></p></section>
    <section><h2>Hunger by severity</h2><div id="h1"></div><div class="g2" style="margin-top:22px"><div><div class="chart" id="h2"></div></div><div><h3>Reading the IPC scale</h3><ul class="pl"><li><b>Phase 3, Crisis.</b> Families skip meals or sell what they need to live.</li><li><b>Phase 4, Emergency.</b> Large food gaps, with very high acute malnutrition and excess deaths.</li><li><b>Phase 5, Catastrophe.</b> Households have almost no food. People can be in Phase 5 where no Famine is declared.</li><li><b>Famine</b> is an area classification. It needs 20% of households in extreme lack, 30% of children acutely malnourished and two hunger deaths per 10,000 people a day. This model cannot declare it.</li></ul></div></div></section>
    <section><h2>Livestock and cattle</h2><p class="mute" id="l0"></p><div class="g2"><div id="l1"></div><div class="chart" id="l2"></div></div><div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))" id="l3"></div><h3 style="margin-top:20px">Losses by region</h3><div id="l4"></div></section>
    <section class="g2"><div><h2>Health</h2><div id="p1"></div></div><div><h2>Displacement</h2><div id="p2"></div></div></section>
    <section><h2>Economy</h2><div id="p3"></div></section>`,
    update() {
      const i = S.t - 1, x = R.path[i], s = R.sim[i], b = R.bau[i], per = spanOf(S.t);
      $("#h0").textContent = `${mil(x.ipc3)} million people food insecure, ${f1(x.ipc5, 0) >= "1" ? val("ipc5", x.ipc5) : "few"} of them in catastrophe`; $("#h00").textContent = `${nameOf(S.st.keys, touched())}, ${dateOf(S.t)}. Direct effects come from water, flood and power. Indirect effects come through harvests, prices, herds and income.`;
      const p = [["Phase 3, Crisis", s.ipc3 - s.ipc4 - s.ipc5, "#c9922e", "#17120a"], ["Phase 4, Emergency", s.ipc4, "#d9534a", "#fff"], ["Phase 5, Catastrophe", s.ipc5, "#7d1f2b", "#fff"], ["Phase 1 to 2", POP - s.ipc3, "#2b3e5a", "#eaf0f7"]];
      $("#h1").innerHTML = `<div class="phase">${p.map(([n, v, c, t]) => `<i style="flex:${v};background:${c};color:${t}" data-tip="${n}: ${f1(v, 2)} million">${v > 3 ? f1(v) + "M" : ""}</i>`).join("")}</div><div class="keys">${p.map(([n, , c]) => `<span><i style="background:${c};height:10px;width:10px"></i>${n}</span>`).join("")}</div>`;
      lineChart($("#h2"), { label: "People in catastrophe", fmt: v => v >= 1000 ? f1(v / 1000, 1) + "M" : f1(v, 0) + "K", series: [{ name: "People in Phase 5", v: R.path.map(q => q.ipc5), lo: R.lo.ipc5, hi: R.hi.ipc5, c: COL[2] }, { name: "Usual path", v: R.bauPath.map(q => q.ipc5), c: "#8b9bb2", dash: 1 }] });
      $("#l0").textContent = `Deaths beyond the usual path since January 2027, up to ${dateOf(S.t)}. Depends on pasture, water, heat, disease and herd size.`;
      $("#l1").innerHTML = bars([["cattle", "Cattle"], ["sheep", "Sheep"], ["goats", "Goats"], ["camels", "Camels"]].map(([k, n]) => { const q = k === "camels" ? 1000 : 1; return { name: n, v: x[k] / q, lo: R.lo[k][i] / q, hi: R.hi[k][i] / q, c: x[k] < 0 ? "var(--green)" : "var(--amber)", tip: `${n}: range ${f1(R.lo[k][i] / q, 2)} to ${f1(R.hi[k][i] / q, 2)} million` }; }), { fmt: v => sign(+v.toFixed(2)) + f1(v, 2) + "M", l: 80 }) + '<p class="s" style="margin-top:8px">A negative figure means deaths avoided. Poultry losses are unavailable: no reliable flock count was found.</p>';
      lineChart($("#l2"), { label: "Extra cattle deaths", fmt: v => f1(v, 1) + "M", series: [{ name: "Extra cattle deaths, million", v: R.path.map(q => q.cattle), lo: R.lo.cattle, hi: R.hi.cattle, c: COL[1] }], h: 200 });
      const st = REGIONS.reduce((a, r) => a + s.reg[r.id].stress * r.cat, 0) / ANCHOR.cattle, st0 = REGIONS.reduce((a, r) => a + b.reg[r.id].stress * r.cat, 0) / ANCHOR.cattle, pct = (a, c) => sign(Math.round((a / c - 1) * 100)) + f1((a / c - 1) * 100, 0) + "%", tile = (n, v, d) => `<div class="kpi" style="cursor:default"><span>${n}</span><b>${v}</b><small>${d}</small></div>`;
      $("#l3").innerHTML = tile("Milk output", pct(s.milk, b.milk), "against usual path") + tile("Meat output", pct(s.meat, b.meat), "against usual path") + tile("Herds on the move", f1(Math.min(1, .15 + 1.1 * st) * 100, 0) + "%", `${f1(Math.min(1, .15 + 1.1 * st0) * 100, 0)}% on usual path`) + tile("Stress on herds", f1(st * 100, 0) + " of 100", `${f1(st0 * 100, 0)} on usual path`) + tile("Value of extra losses", "$" + f1(Math.max(0, x.cattle * .45 + x.sheep * .07 + x.goats * .045 + x.camels / 1000 * .8), 1) + " billion", "lost household assets");
      let hi = 0; HORIZONS.forEach((h, j) => { if (h[0] <= S.t) hi = j; }); const ht = HORIZONS[hi][0], y = R.path[ht - 1].by, k = v => sign(Math.round(v * 1000)) + f1(v * 1000, 0) + "K";
      $("#l4").innerHTML = `<div class="scroll"><table><thead><tr><th>Region, at ${HORIZONS[hi][1]}</th><th class="n">Extra cattle deaths</th><th class="n">Range</th><th class="n">Share of herd</th><th class="n">Sheep</th><th class="n">Goats</th><th class="n">Camels</th><th class="n">Stress</th></tr></thead><tbody>${[...REGIONS].sort((a, c) => y[c.id].dead[0] - y[a.id].dead[0]).map(r => { const d = y[r.id].dead, q = R.regDead[r.id][hi]; return `<tr data-act="region" data-k="${r.id}"><td><button class="lk">${esc(r.name)}</button></td><td class="n"><b>${k(d[0])}</b></td><td class="n">${k(q[0])} to ${k(q[1])}</td><td class="n">${f1(d[0] / r.cat * 100, 1)}%</td><td class="n">${k(d[1])}</td><td class="n">${k(d[2])}</td><td class="n">${k(d[3])}</td><td class="n">${f1(y[r.id].stress * 100, 0)}</td></tr>`; }).join("")}</tbody></table></div>`;
      const line = (n, v, d) => `<tr><td>${n}</td><td class="n"><b>${v}</b></td><td class="mute">${d}</td></tr>`, tb = r => `<div class="scroll"><table><tbody>${r.join("")}</tbody></table></div>`;
      const mal = s.sam / b.sam;
      $("#p1").innerHTML = tb([line("Children with severe acute malnutrition", val("sam", x.sam, 1), `a year. Range ${range("sam")}`), line("Acute malnutrition, children", pct(s.sam ** .8, b.sam ** .8), "index against usual path"), line("Maternal malnutrition", pct(1 + (mal - 1) * .7, 1), "index. No reliable baseline count"), line("Without safe water", mil(s.water) + "M", `people, ${val("water", x.water, 1)} against usual path`), line("Waterborne disease risk", f1(s.disease, 0) + " of 100", `${f1(b.disease, 0)} on usual path. Index, not cases`), line("Health facilities not working", f1(s.health * 100, 0) + "%", "about 40% in May 2026")]);
      $("#p2").innerHTML = tb([line("Displaced in total", mil(s.idp) + "M", "8.59 million on 16 Nov 2026"), line("Beyond the usual path", val("idp", x.idp, 1), `range ${range("idp")}`), line("Moved by flooding", f1(s.idpBy.flood, 2) + "M", "currently displaced"), line("Moved by drought", f1(s.idpBy.drought, 2) + "M", "currently displaced"), line("Moved by hunger", f1(s.idpBy.food, 2) + "M", "currently displaced"), line("Living with flood damage", f1(s.flood, 1) + "M", "people")]) + '<p class="s" style="margin-top:8px">Causes overlap, so they add up to more than the total.</p>';
      const gdp = ANCHOR.agVA / ANCHOR.agShare, c = s.cost, c0 = b.cost, jobs = Math.max(0, 1 - s.cropI / b.cropI) * .55 + Math.max(0, 1 - s.milk / b.milk) * .35;
      $("#p3").innerHTML = tb([line("Crop income lost", "$" + f1(c.crop - c0.crop, 1) + "bn", "cumulative since January 2027"), line("Livestock income and assets lost", "$" + f1(c.herd - c0.herd, 1) + "bn", "cumulative"), line("Output lost to power cuts", "$" + f1(c.power - c0.power, 1) + "bn", "cumulative"), line("Flood damage and rebuilding", "$" + f1(c.flood - c0.flood, 1) + "bn", "cumulative. Excludes dam repair, which has no reliable cost"), line("Total damage", val("econ", x.econ, 1), `range ${range("econ")}. National output is about $${f1(gdp, 0)} billion a year`), line("Household income", pct(1 - s.income, 1 - b.income), "average real change against usual path"), line("Farm and herd work lost", f1(jobs * 100, 0) + "%", "of agricultural work, about 40% of all jobs"), line("Government revenue lost", "$" + f1(x.econ * .07, 2) + "bn", "cumulative, assuming revenue is 7% of output"), line("Extra relief needed", val("relief", x.relief, 1), "cumulative"), line("Agricultural exports", "Unavailable", "no reliable current value was found")]);
    } },
  food: { name: "Agriculture & food security", html: () => `<section><h1 id="a0"></h1><p class="lede">Sudan plants sorghum and millet with the June rains and harvests from November. Wheat grows on river water in winter and is cut in March.</p></section><section><h2>Harvests</h2><div id="a1"></div></section><div class="g2"><section><h2>Where the grain comes from</h2><div id="a2"></div></section><section><h2>Real food price</h2><p class="mute">Index, 100 is a normal supply year.</p><div class="chart" id="a3"></div></section></div><div class="g2"><section><h2>Irrigation reaching fields</h2><p class="mute">Percent of today's delivery.</p><div class="chart" id="a4"></div></section><section><h2>Output by region</h2><p class="mute">Cereal output against the usual path.</p><div id="a5"></div></section></div><section><h2>The farming year</h2><p class="mute">A river outage from January ruins wheat. The same outage in June threatens sorghum.</p><div id="a6"></div></section>`,
    update() {
      const i = S.t - 1, s = R.sim[i], b = R.bau[i], x = R.path[i]; $("#a0").textContent = Math.abs(x.crop) < 1 ? "The harvest in use matches the usual path" : `The harvest in use is ${f1(x.crop, 0)}% ${x.crop < 0 ? "below" : "above"} the usual path`;
      const rows = [["Sorghum", s.crop.sorghum, b.crop.sorghum, ANCHOR.sorghum, "Mt", "Harvest Nov to Dec"], ["Millet", s.crop.millet, b.crop.millet, ANCHOR.millet, "Mt", "Harvest Nov"], ["Wheat", s.crop.wheat, b.crop.wheat, ANCHOR.wheat, "Mt", "Harvest Mar"], ["Maize", s.crop.maize * 100, b.crop.maize * 100, 100, "index", "No verified tonnage"], ["Vegetables", s.crop.veg * 100, b.crop.veg * 100, 100, "index", "No verified tonnage"]];
      $("#a1").innerHTML = `<div class="scroll"><table><thead><tr><th>Crop</th><th class="n">2025 harvest</th><th class="n">Usual path</th><th class="n">Scenario</th><th class="n">Change</th><th>Season</th></tr></thead><tbody>${rows.map(([n, v, w, o, u, d]) => `<tr><td>${n}</td><td class="n">${f1(o, u === "Mt" ? 2 : 0)}</td><td class="n">${f1(w, u === "Mt" ? 2 : 0)}</td><td class="n"><b>${f1(v, u === "Mt" ? 2 : 0)}</b></td><td class="n">${sign(Math.round((v / w - 1) * 100))}${f1((v / w - 1) * 100, 0)}%</td><td class="mute">${u === "Mt" ? "million tonnes" : "index"}. ${d}</td></tr>`).join("")}</tbody></table></div><p class="s" style="margin-top:8px">Cereal change range: ${range("crop")}. The 2026 harvest is assumed 25% below 2025.</p>`;
      const gap = Math.max(0, s.need - s.supply), seg = [["Home harvest", s.local, "#2f9e74", "#fff"], ["Commercial imports", s.imp, "#3b8fe0", "#fff"], ["Food aid", s.foodAid, "#d3b068", "#17120a"], ["Unmet need", gap, "#d9534a", "#fff"]];
      $("#a2").innerHTML = `<div class="phase">${seg.map(([n, v, c, t]) => v > .01 ? `<i style="flex:${v};background:${c};color:${t}" data-tip="${n}: ${f1(v, 2)} million tonnes">${v > .7 ? f1(v) : ""}</i>` : "").join("")}</div><div class="keys">${seg.map(([n, , c]) => `<span><i style="background:${c};height:10px;width:10px"></i>${n}</span>`).join("")}</div><p style="margin-top:14px">Million tonnes a year. Need is about ${f1(s.need)}. Imports and aid cover ${f1((s.imp + s.foodAid) / s.need * 100, 0)}% of it, against ${f1((b.imp + b.foodAid) / b.need * 100, 0)}% on the usual path.</p>`;
      lineChart($("#a3"), { label: "Food price index", fmt: v => f1(v, 0), base: 100, min: null, series: [{ name: "Scenario", v: R.sim.map(q => q.price * 100), c: COL[1] }, { name: "Usual path", v: R.bau.map(q => q.price * 100), c: "#8b9bb2", dash: 1 }] });
      lineChart($("#a4"), { label: "Irrigation delivery", fmt: v => f1(v, 0) + "%", base: 100, series: [["blue", "Blue Nile"], ["white", "White Nile"], ["main", "Main Nile"], ["atbara", "Atbara"]].map(([k, n], j) => ({ name: n, v: R.sim.map(q => q.sys[k] * 100), c: COL[j] })) });
      $("#a5").innerHTML = bars([...REGIONS].filter(r => r.id !== "RS").map(r => ({ k: r.id, name: esc(r.name), v: x.by[r.id].crop * 100, c: x.by[r.id].crop < 0 ? "var(--red)" : "var(--green)" })).sort((p, q) => p.v - q.v).slice(0, 10), { fmt: v => sign(Math.round(v)) + f1(v, 0) + "%", l: 150, act: "region" });
      const m = (S.t - 1) % 12, C = { "Sorghum, millet": [5, 6, 7, 8, 9, 10, 11], "Wheat": [10, 11, 0, 1, 2], "Vegetables": [0, 1, 2, 9, 10, 11], "Rains": [5, 6, 7, 8], "Peak river": [6, 7, 8, 9], "Lean season": [5, 6, 7, 8] }, K = { "Rains": "#3b8fe0", "Peak river": "#3b8fe0", "Lean season": "#d9534a" };
      $("#a6").innerHTML = `<div class="cal"><b></b>${MON.map((q, j) => `<span ${j === m ? 'style="color:#fff;font-weight:600"' : ""}>${q}</span>`).join("")}${Object.entries(C).map(([n, a]) => `<b>${n}</b>` + MON.map((q, j) => `<i style="${a.includes(j) ? "background:" + (K[n] ?? "#2f9e74") : ""}${j === m ? ";outline:1.5px solid #fff" : ""}"></i>`).join("")).join("")}</div>`;
    } },
  map: { name: "Map & geographical impact", html: () => `<section><h1>Exposure is uneven, and so is the evidence</h1><div id="m0"></div><div class="btns" id="m1"></div></section><div class="hero"><div style="min-height:640px">${mapSlot}</div><div id="m2"></div></div><section><h2>All regions</h2><div id="m3"></div></section>`,
    update() {
      const L = LAYERS[S.layer], by = R.path[S.t - 1].by, id = S.region; $("#m0").innerHTML = LAYERBTN();
      $("#m1").innerHTML = [["rivers", "Rivers"], ["dams", "Dams"], ["cities", "Cities"], ["farm", "Main cereal regions"], ["unsure", "Weak data"]].map(([k, n]) => `<button data-act="over" data-k="${k}" aria-pressed="${S.over[k]}">${n}</button>`).join("");
      const rank = [...REGIONS].sort((a, b) => L.f(by[b.id]) - L.f(by[a.id]));
      $("#m2").innerHTML = (id ? regionCard(id) : `<h2>${L.name}, most exposed first</h2><p class="mute">${L.t}. Select a region for detail.</p>`) + (id ? "" : bars(rank.slice(0, 12).map(r => ({ k: r.id, name: esc(r.name), v: Math.max(0, L.f(by[r.id])), c: L.c })), { fmt: L.fmt, l: 160, act: "region" })) + (S.over.unsure ? '<p class="s" style="margin-top:12px">Hatched regions have active conflict and few surveys. Treat their figures as the least certain.</p>' : "");
      $("#m3").innerHTML = `<div class="scroll"><table><thead><tr><th>Region</th><th class="n">People</th><th class="n">Newly affected</th><th class="n">Food insecure</th><th class="n">Cereal output</th><th class="n">Water delivered</th><th class="n">Newly displaced</th><th class="n">Cattle deaths</th></tr></thead><tbody>${rank.map(r => { const q = by[r.id]; return `<tr data-act="region" data-k="${r.id}"><td><button class="lk">${esc(r.name)}</button></td><td class="n">${f1(r.pop, 1)}M</td><td class="n">${f1(q.affected * 100, 0)}%</td><td class="n">${f1(q.ipc3 * 100, 0)}%</td><td class="n">${sign(Math.round(q.crop * 100))}${f1(q.crop * 100, 0)}%</td><td class="n">${r.sys === "none" ? "n/a" : f1(q.w * 100, 0) + "%"}</td><td class="n">${f1(q.move * 100, 1)}%</td><td class="n">${f1(q.dead[0] * 1000, 0)}K</td></tr>`; }).join("")}</tbody></table></div><p class="s" style="margin-top:8px">Region populations are approximate model weights. South and West Kordofan are combined.</p>`;
    } },
  timeline: { name: "Timeline", html: () => `<section><h1 id="t0"></h1><p class="lede">Events appear only when the simulation crosses a threshold, so each scenario has its own sequence. Select a marker to jump to it.</p></section><section class="panel" id="t1"></section><section class="evs" id="t2"></section><div class="hero"><div>${mapSlot}</div><div><h2>Selected outcomes</h2><div class="chart" id="t3"></div><div class="chart" id="t4"></div></div></div>`,
    update() {
      const ev = events(R), lanes = ["Water", "Power", "Farming", "Herds", "Markets", "People", "Economy"], col = { red: "var(--red)", amber: "var(--amber)", green: "var(--green)", gold: "var(--gold)" }, x = t => (t - .5) / 60 * 96 + 2;
      $("#t0").textContent = ev.length ? `${nameOf(S.st.keys, touched())}: ${ev.length} turning points in five years` : `${nameOf(S.st.keys, touched())}: no threshold is crossed in five years`;
      $("#t1").innerHTML = lanes.map(l => `<div class="lane"><span>${l}</span><div class="tr"><span class="ph" style="left:${x(S.t)}%"></span>${ev.filter(e => e.phase === l).map((e, j, a) => { const same = a.slice(0, j).filter(q => Math.abs(q.t - e.t) < 2).length; return `<button data-act="t" data-k="${e.t}" class="${e.t === S.t ? "on" : ""}" style="left:${x(e.t)}%;background:${col[e.tone]};margin-top:${same ? (same % 2 ? 13 : -13) : 0}px" data-tip="${dateOf(e.t)}: ${esc(e.text)}" aria-label="${dateOf(e.t)}: ${esc(e.text)}"></button>`; }).join("")}</div></div>`).join("") + `<div class="lane" style="min-height:34px"><span class="mute">Year</span><div class="tr" style="min-height:34px">${[1, 13, 25, 37, 49].map(t => `<span class="s" style="position:absolute;left:${x(t)}%;top:7px">${2026 + Math.ceil(t / 12)}</span>`).join("")}</div></div><div class="lane" style="border:0"><label class="s" for="scrub">${dateOf(S.t)}</label><input type="range" id="scrub" min="1" max="60" value="${S.t}" style="margin:0 calc(2.8% - 10px);width:calc(94.4% + 20px);--f:${(S.t - 1) / 59 * 100}%"></div>`;
      $("#t2").innerHTML = [["Immediate", 0, 1], ["Short term", 1, 6], ["Medium term", 6, 18], ["Long term", 18, 60]].map(([n, a, b]) => { const q = ev.filter(e => e.t > a && e.t <= b); return `<div><h2>${n}</h2><small>${b === 1 ? "First 30 days" : a + " to " + b + " months"}</small><ol>${q.map(e => `<li class="${e.t > S.t ? "off" : ""}"><b><i class="dot" style="background:${col[e.tone]}"></i>${dateOf(e.t)}, ${e.phase.toLowerCase()}</b>${esc(e.text)}</li>`).join("") || '<li class="mute">No threshold crossed.</li>'}</ol></div>`; }).join("");
      lineChart($("#t3"), { label: "Extra food insecurity", h: 200, fmt: v => f1(v, 1) + "M", series: [{ name: "Extra people in acute food insecurity", v: R.path.map(q => q.dIpc3), lo: R.lo.dIpc3, hi: R.hi.dIpc3, c: COL[2] }] }); $("#t3").insertAdjacentHTML("afterbegin", "<h3>Extra people in acute food insecurity</h3>");
      lineChart($("#t4"), { label: "Water delivered", h: 200, fmt: v => f1(v, 0) + "%", base: 100, series: [{ name: "Nile water delivered, % of today", v: R.path.map(q => q.delivery), c: COL[0] }] }); $("#t4").insertAdjacentHTML("afterbegin", "<h3>Nile water delivered to users</h3>");
    } },
  compare: { name: "Scenario comparison", html: () => `<section><h1>Compare four futures</h1><p class="lede">The worst plausible case is a stress test. It is not the most likely outcome, and this model assigns no probabilities.</p><div class="btns"><button data-act="cset" data-k="BAU,D,H,I">Standard four</button><button data-act="cset" data-k="BEST,BAU,D,I">Best, central, worst plausible</button><button data-act="cset" data-k="I,I+J,D,D+J">With and without intervention</button><button data-act="cset" data-k="BAU,C,B+C+D,A+C+D">Extra dams under pressure</button></div><div class="g2" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin-top:16px" id="c0"></div></section>
    <section><div class="btns" style="margin:0"><h2 style="margin-right:12px">Over five years</h2><select id="ckey" aria-label="Measure">${["dIpc3", "ipc5", "cattle", "shoats", "crop", "idp", "water", "delivery", "price", "econ", "relief"].map(k => `<option value="${k}">${METRICS[k].name}</option>`).join("")}</select></div><div class="chart" id="c1"></div></section>
    <section><h2 id="c2t"></h2><div class="g3" id="c2"></div></section><section><h2>Side by side</h2><div id="c3"></div></section><section><h2>Which assumptions drive the differences</h2><p class="mute">Extra food insecurity removed when that setting alone returns to its baseline.</p><div class="g2" id="c4"></div></section>`,
    enter() { $("#ckey").value = S.cmpKey; },
    update() {
      const saves = store.get("saves", []), opts = ["BAU", "NOW", "BEST", ...Object.keys(SCENARIOS), "B+C+D", "A+C+D", "D+J", "I+J", "F+J", "E+G", ...saves.map(s => "S:" + s.name)], rs = S.cmp.map(preset), i = S.t - 1;
      $("#c0").innerHTML = S.cmp.map((id, j) => `<label><span class="s"><i class="dot" style="background:${CMP[j]}"></i>Slot ${j + 1}</span><select data-slot="${j}" id="slot${j}" style="width:100%;margin-top:4px">${opts.map(o => `<option value="${esc(o)}" ${o === id ? "selected" : ""}>${esc(cmpName(o))}</option>`).join("")}</select></label>`).join("");
      lineChart($("#c1"), { label: METRICS[S.cmpKey].name, h: 290, fmt: v => val(S.cmpKey, v, 1), series: rs.map((r, j) => ({ name: cmpName(S.cmp[j]), v: r.path.map(p => p[S.cmpKey]), c: CMP[j] })) });
      $("#c2t").textContent = `At ${spanOf(S.t)}, ${dateOf(S.t)}`;
      $("#c2").innerHTML = ["dIpc3", "cattle", "crop", "idp", "delivery", "econ"].map(k => `<div><h3>${METRICS[k].name}</h3>${bars(rs.map((r, j) => ({ name: esc(cmpName(S.cmp[j])), v: r.path[i][k], lo: r.lo[k][i], hi: r.hi[k][i], c: CMP[j], tip: "Range " + range(k, i, r) })), { fmt: v => val(k, v, 1), l: 128 })}</div>`).join("");
      $("#c3").innerHTML = `<div class="scroll"><table><thead><tr><th>Indicator</th>${S.cmp.map((id, j) => `<th class="n"><i class="dot" style="background:${CMP[j]}"></i>${esc(cmpName(id))}</th>`).join("")}</tr></thead><tbody>${["affected", "ipc3", "ipc5", "cattle", "shoats", "crop", "price", "idp", "water", "delivery", "power", "econ", "relief", "sam"].map(k => `<tr data-act="why" data-k="${k}"><td><button class="lk">${METRICS[k].name}</button></td>${rs.map(r => `<td class="n"><b>${val(k, r.path[i][k], 1)}</b><br><small>${range(k, i, r)}</small></td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
      $("#c4").innerHTML = S.cmp.map((id, j) => { const d = drivers(cmpState(id), S.t); d.parts = d.parts.filter(p => Math.abs(p.v) >= .05); return `<div><h3><i class="dot" style="background:${CMP[j]}"></i>${esc(cmpName(id))}</h3>${d.parts.length ? bars(d.parts.slice(0, 6).map(p => ({ name: p.name, v: p.v, c: CMP[j] })), { fmt: v => val("dIpc3", v, 1), l: 180 }) : '<p class="mute" style="margin-top:8px">All settings at baseline. This is the reference path.</p>'}</div>`; }).join("");
    } },
  methods: { name: "Methodology & sources", html: () => `<section><h1>How this works, and where it is weak</h1><p class="lede">Observed figures and simulated figures are kept apart. Everything in the baseline table was published by the named source. Everything labelled scenario, extra or range was calculated here.</p></section>
    <section><h2>Steps of the model</h2><ol class="pl" style="max-width:86ch"><li><b>Climate.</b> Drought, rain and inflow settings change whole rainy seasons, June to September.</li><li><b>River.</b> A monthly water balance runs the Blue Nile through any new dams, GERD, Roseires and the main Nile. The White Nile and Atbara are separate inflows.</li><li><b>Delivery.</b> Volume, structures, canals, pumps and power decide how much water reaches users in each river system.</li><li><b>Harvest.</b> Each region's crops respond to rain, delivery, access and flooding. Sorghum and millet are cut in November, wheat in March.</li><li><b>Market.</b> Harvest, imports and aid set supply. Supply, conflict and incomes set the real price.</li><li><b>People and herds.</b> Prices, income, water and floods move food insecurity, disease risk, displacement and animal deaths in 17 regions.</li><li><b>Difference.</b> Each result is the scenario minus a usual path that already includes war and the failed 2026 rains.</li><li><b>Range.</b> The model runs 40 times with varied assumptions, or 400 when you select Run simulation. The range covers the middle 80%.</li></ol></section>
    <section><h2>Observed baselines</h2><div class="scroll"><table><thead><tr><th>Measure</th><th>Published figure</th><th>Period</th><th>Scope</th><th>Source</th></tr></thead><tbody>${BASELINES.map(b => `<tr><td>${esc(b[0])}</td><td>${esc(b[1])}</td><td>${esc(b[2])}</td><td>${esc(b[3])}</td><td>${cite([b[4]])}</td></tr>`).join("")}</tbody></table></div></section>
    <section><h2>Assumptions made by the author</h2><div class="scroll"><table><thead><tr><th>Topic</th><th>Assumption</th><th>Basis</th></tr></thead><tbody>${ASSUME.map(a => `<tr>${a.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>
    <div class="g2"><section><h2>Limits</h2><ul class="pl">${LIMITS.map(l => `<li>${esc(l)}</li>`).join("")}</ul></section><section><h2>Sensitivity at the current settings</h2><p class="mute">Largest change in extra food insecurity when each slider moves by a fifth of its range.</p><div id="z1"></div></section></div>
    <section><h2>Dam failure and outage scenarios</h2><p style="max-width:80ch">These begin with an abstract loss. The model does not represent causes, weak points or breach mechanics. Published studies agree that failure of GERD would be catastrophic for the Blue Nile valley and Khartoum, but no population count was found, so exposure here is a wide assumption. ${cite(["jfr"])}</p></section>
    <section><h2>Sources</h2><input type="search" id="q" placeholder="Search sources" aria-label="Search sources"><div id="z2"></div></section>`,
    update() { const q = sensitivity(S.st, S.t); $("#z1").innerHTML = bars(q.map(x => ({ name: x.name, v: Math.max(Math.abs(x.lo), Math.abs(x.hi)) })), { fmt: v => v < .05 ? "under 0.05M" : "±" + f1(v, 1) + "M" }); srcList(); } },
};
function srcList() { const q = ($("#q")?.value ?? "").toLowerCase(); $("#z2").innerHTML = `<div class="scroll"><table><thead><tr><th>Publisher</th><th>Title</th><th>Date</th></tr></thead><tbody>${Object.values(SOURCES).filter(s => s.join(" ").toLowerCase().includes(q)).map(s => `<tr><td>${esc(s[0])}</td><td><a href="${esc(s[3])}" target="_blank" rel="noopener">${esc(s[1])}</a></td><td>${esc(s[2])}</td></tr>`).join("") || '<tr><td colspan="3">No source matches.</td></tr>'}</tbody></table></div>`; }
function helps() {
  const i = S.t - 1, b0 = R.bau[i], at = p => measure(simulate(p)[i], b0).dIpc3, now = R.path[i].dIpc3, c = JSON.parse(JSON.stringify(S.st)), P = o => ({ ...c, p: { ...c.p, ...o } });
  const acts = [["Fund relief in full", P({ aid: 100 })], ["Open import routes", P({ imports: 130 })], ["Reduce conflict damage", P({ conflict: Math.max(0, c.p.conflict - 30) })], ["Joint dam operation", P({ ops: 95 })], ["Protect household incomes", P({ econ: Math.min(100, c.p.econ + 25) })], ["Water for herds", P({ livWater: 120 })], ["Repair networks and support herds", { ...c, f: { ...c.f, aidPlan: true } }]];
  return bars(acts.map(([name, s]) => ({ name, v: at(s) - now, c: "var(--green)" })).sort((a, b) => a.v - b.v), { fmt: v => val("dIpc3", v, 1), l: 230 });
}
function damCard(d) { return `<h2 style="font-size:28px">${esc(d.name)}</h2><div class="meta" style="margin-top:8px"><span class="tag ${d.status.startsWith("Proposed") ? "prop" : d.status === "Operational" ? "res" : "hyp"}">${esc(d.status)}</span><span>${d.country}</span></div><dl style="display:grid;grid-template-columns:118px minmax(0,1fr);gap:9px 14px;font-size:14.5px;margin:18px 0">${[["River", d.river], ["Location", `${d.near}. ${d.lat.toFixed(2)}° N, ${d.lon.toFixed(2)}° E${d.approx ? ", approximate" : ""}`], ["Purpose", d.purpose], ["Storage", d.cap], ["Power", d.mw], ["Downstream", d.down], ["People", d.people], ["What it means", d.risk], ["Sources", d.s.length ? cite(d.s) : "General reference. Not rechecked for this briefing."]].map(([a, b]) => `<dt class="mute">${a}</dt><dd style="margin:0">${a === "Sources" ? b : esc(b)}</dd>`).join("")}</dl>${DAM_FAIL[d.id] ? `<div class="btns"><button data-act="lose" data-k="${d.id}">Simulate an outage</button><button data-act="failsim" data-k="${d.id}">Simulate a hypothetical failure</button></div>` : d.id === "aswan" ? '<p class="s">It lies downstream of Sudan, so its loss would strike Egypt. It is not offered as a Sudan scenario.</p>' : d.status.startsWith("Proposed") && d.country === "Ethiopia" ? '<div class="btns"><button data-act="keys" data-k="C">Simulate the extra dams</button></div>' : ""}`; }
function regionCard(id) {
  const r = REG[id], q = R.path[S.t - 1].by[id], b = R.bauPath[S.t - 1].by[id], share = v => f1(v * 100, 0) + "%", row = (n, v, d) => `<tr><td>${n}</td><td class="n"><b>${v}</b></td><td class="n mute">${d}</td></tr>`, dep = { blue: "Blue Nile", white: "White Nile", main: "Main Nile", atbara: "Atbara and Setit", none: "None. Rain, wells and seasonal streams" }[r.sys];
  return `<h2 style="font-size:28px">${esc(r.name)}</h2><p class="mute">About ${f1(r.pop)} million people. River system: ${dep}.</p><table><thead><tr><th></th><th class="n">Scenario</th><th class="n">Usual path</th></tr></thead><tbody>${row("Food insecure", share(q.ipc3), share(b.ipc3))}${row("Newly affected", share(q.affected), "0%")}${row("Cereal output", sign(Math.round(q.crop * 100)) + share(Math.abs(q.crop)), "0%")}${r.sys === "none" ? "" : row("Water delivered", share(q.w), share(b.w))}${row("Without safe water", share(q.water), share(b.water))}${row("Living with flood damage", share(q.flood), share(b.flood))}${row("Newly displaced", share(q.move), share(b.move))}${row("Herd stress index", f1(q.stress * 100, 0), f1(b.stress * 100, 0))}${row("Extra cattle deaths", f1(q.dead[0] * 1000, 0) + "K", "0")}</tbody></table>${WEAK.has(id) ? '<p class="s" style="margin-top:10px">Data here is weak because of active conflict.</p>' : ""}<div class="btns"><button data-act="region" data-k="">Show all regions</button></div>`;
}
function controls() {
  const p = S.st.p, f = S.st.f, opt = (sel, none) => `<option value="">${none}</option>` + Object.entries(DAM_FAIL).map(([k, d]) => `<option value="${k}" ${sel === k ? "selected" : ""}>${d.name}</option>`).join("");
  return Object.entries(CONTROLS).map(([k, c]) => `<label for="c-${k}"><span class="l"><span>${c.name}</span><output id="o-${k}" class="${p[k] !== c.base ? "ch" : ""}">${ctlVal(k, p[k])}</output></span><input type="range" id="c-${k}" data-c="${k}" min="${c.min}" max="${c.max}" step="${c.step}" value="${p[k]}" style="--f:${(p[k] - c.min) / (c.max - c.min) * 100}%"><small>${c.note}</small></label>`).join("")
    + `<label for="f-outage">Dam out of service, hypothetical<select id="f-outage" data-f="outage">${opt(f.outage, "None")}</select></label><label for="f-fail">Dam failure, hypothetical<select id="f-fail" data-f="fail">${opt(f.fail, "None")}</select></label>`
    + [["cascade", "Add the three proposed Ethiopian dams"], ["infra", "Disrupt Sudan's canals, pumps and power lines"], ["aidPlan", "Add a recovery and rehabilitation plan"]].map(([k, n]) => `<label for="f-${k}" style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="f-${k}" data-f="${k}" ${f[k] ? "checked" : ""} style="width:20px;height:20px;accent-color:#3b8fe0;flex:none">${n}</label>`).join("");
}
const ctlVal = (k, v) => k === "start" ? "Year " + v : (CONTROLS[k].signed ? sign(v) + Math.abs(v) : v) + CONTROLS[k].unit;

// Painting
function bar() {
  const [kn, kc] = kindOf(S.st); $("#now").innerHTML = `<b>${esc(nameOf(S.st.keys, touched()))}</b><small><span class="tag ${kc}">${kn}</span> ${dateOf(S.t)}, month ${S.t} of 60</small>`;
  $("#hz").innerHTML = HORIZONS.map(([t, n]) => `<button data-act="t" data-k="${t}" aria-pressed="${S.t === t}">${n}</button>`).join("");
}
function paint() { bar(); VIEWS[S.view].update(); if ($(".slot")) slotMap(); }
function show(v) {
  if (!VIEWS[v]) v = "overview"; const same = S.view === v && $("#main").childElementCount; S.view = v; hideTip();
  $("#nav").innerHTML = Object.entries(VIEWS).map(([k, x]) => `<a href="#${k}" ${k === v ? 'aria-current="page"' : ""}>${icon(k)}<span>${x.name.replace("&", "&amp;")}</span></a>`).join("");
  if (!same) { if (v !== "dams" && S.box === "blue") { S.box = "sudan"; M.W = 0; } map.remove(); $("#main").innerHTML = `<div class="view">${VIEWS[v].html()}</div>`; VIEWS[v].enter?.(); scrollTo(0, 0); $(`#nav a[aria-current]`)?.scrollIntoView?.({ block: "nearest", inline: "center" }); }
  paint();
}
function drawer(html) { const d = $("#drawer"); d.innerHTML = `<button data-act="shut" style="float:right" aria-label="Close">✕</button>` + html; d.classList.add("on"); d.setAttribute("aria-hidden", "false"); $("button", d).focus(); }
const shut = () => { const d = $("#drawer"); d.classList.remove("on"); d.setAttribute("aria-hidden", "true"); };
function why(k) {
  const m = METRICS[k], e = EXPLAIN[k] ?? EXPLAIN.cattle, x = R.path[S.t - 1][k], b = R.bauPath[S.t - 1][k];
  drawer(`<h2 style="font-size:26px">${m.name}</h2><div class="big" style="font-size:52px;margin-top:14px">${val(k, x)}</div><p class="mute">${esc(nameOf(S.st.keys, touched()))}, ${dateOf(S.t)}</p><dl><dt>Type</dt><dd>Simulated, illustrative</dd><dt>Unit</dt><dd>${m.unit}</dd><dt>Period</dt><dd>${["econ", "relief", "cattle", "shoats", "camels", "sheep", "goats"].includes(k) ? "Total from January 2027 to " + dateOf(S.t) : "Situation in " + dateOf(S.t)}</dd><dt>Scope</dt><dd>${e[0]}</dd><dt>Usual path</dt><dd>${m.level ? val(k, b) : "Zero by definition"}</dd><dt>Range</dt><dd>${range(k)}, middle 80% of ${R.n} runs with varied assumptions</dd><dt>How it works</dt><dd>${e[1]}</dd><dt>Observed anchor</dt><dd>${e[2]}</dd><dt>Sources</dt><dd>${cite(e[3])}</dd></dl><h3>Over five years</h3><div class="chart" id="wy"></div>`);
  lineChart($("#wy"), { label: m.name, h: 200, fmt: v => val(k, v, 1), series: [{ name: m.name, v: R.path.map(p => p[k]), lo: R.lo[k], hi: R.hi[k], c: COL[0] }] });
}

// Export, saves and live search
let caps = {}; (async () => { for (const n of ["downloads", "sample"]) try { caps[n] = await globalThis.claude?.use?.(n); } catch { caps[n] = null; } })();
async function give(name, text, type) {
  if (caps.downloads) { try { await caps.downloads.save({ filename: name, data: text }); flash("Saved " + name); return; } catch { /* declined or unavailable: offer the text */ } }
  if (!globalThis.claude) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); flash("Saved " + name); return; }
  drawer(`<h2>${esc(name)}</h2><p class="mute">Copy this text and save it as a file.</p><div class="btns"><button class="go" data-act="copy">Copy</button></div><textarea id="exp" readonly aria-label="Export text" style="width:100%;height:60vh;margin-top:14px;background:var(--bg);color:var(--ink);border:1px solid var(--line);font:13px/1.5 monospace">${esc(text)}</textarea>`);
}
function csv() {
  const q = v => `"${String(v).replace(/"/g, '""')}"`, rows = [["Illustrative scenario estimates, not forecasts"], ["Scenario", nameOf(S.st.keys, touched())], ["Settings", JSON.stringify(S.st)], [], ["Indicator", "Unit", "Scope", "Horizon", "Usual path", "Scenario", "Low (10th)", "High (90th)", "Model runs"]];
  for (const k of Object.keys(EXPLAIN)) for (const [t, n] of HORIZONS) rows.push([METRICS[k].name, METRICS[k].unit, EXPLAIN[k][0], n, ...[R.bauPath[t - 1][k], R.path[t - 1][k], R.lo[k][t - 1], R.hi[k][t - 1]].map(v => v.toFixed(3)), R.n]);
  return rows.map(r => r.map(q).join(",")).join("\r\n");
}
async function live() {
  const b = $("#live"), msg = t => { const m = $("#lmsg"); if (m) m.textContent = t; };
  if (!caps.sample) return msg("Live search needs this page to be open inside Claude. The briefing below is dated " + RESEARCHED + ".");
  b.disabled = true; msg("Searching. This can take a minute.");
  try {
    const lim = await caps.sample.limits(); if (!lim.webSearch) { b.disabled = false; return msg("Web search is not available in this view, so nothing was changed."); }
    const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    const out = await caps.sample.json(`Today is ${today}. Search the web for developments since ${RESEARCHED} on: Egypt and Ethiopia over GERD and Nile water; Ethiopia's $22.5 billion claim; new Blue Nile dams; Sudan's war where it affects dams, water or food; Sudan IPC, WFP, FAO, IOM or OCHA updates. Prefer Reuters, AP, UN agencies and official statements. Return only a JSON array of at most 8 objects: {"date":"","side":"Egypt|Ethiopia|Sudan|Region","support":"confirmed|official|reported|expert|alleged|unverified","title":"","summary":"at most 40 words","publisher":"","url":"https://..."}. Never state an allegation as fact. If nothing new is found, return [].`, { webSearch: true });
    const list = (Array.isArray(out) ? out : []).slice(0, 8).filter(x => x && x.title && /^https:\/\//.test(x.url)); S.live = { at: today, list }; store.set("live", S.live); msg(list.length ? "Search finished." : "The search found nothing newer."); liveShow();
  } catch (e) { msg(e?.code === "not_granted" ? "Permission was not given, so no search ran." : "The search did not finish. Try again in a minute."); }
  const c = $("#live"); if (c) c.disabled = false;
}
function liveShow() { const o = $("#liveout"); if (!o || !S.live?.list?.length) return; o.innerHTML = `<h2 style="margin-top:24px">Found on ${esc(S.live.at)}</h2><p class="mute">Retrieved by Claude and not reviewed. These items do not change the model.</p><div class="intel">${S.live.list.map(x => { const k = KINDS[x.support] ? x.support : "unverified"; return `<article><div class="meta"><span class="tag k-${k}">${KINDS[k]}</span><span>${esc(x.date ?? "")}</span><span>${esc(x.side ?? "")}</span></div><h3>${esc(x.title)}</h3><p>${esc(x.summary ?? "")}</p><small>${/^https:\/\//.test(x.url) ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.publisher || "Source")}</a>` : ""}</small></article>`; }).join("")}</div>`; }

const ACT = {
  sc: toggle, load: k => { setKeys([k]); flash(SCENARIOS[k].name + " loaded"); }, keys: k => { setKeys(k.split("+")); if (S.view === "overview" || S.view === "dams") location.hash = "simulator"; },
  t: k => { play(false); setT(+k); }, go: k => { location.hash = k; }, why, shut, layer: k => { S.layer = k; paint(); }, over: k => { S.over[k] = !S.over[k]; paint(); },
  box: k => { S.box = k; fit(BOX[k]); drawMap(); }, zoom: k => zoomAt(+k), region: k => { S.region = k || null; if (k && S.view !== "map") location.hash = "map"; else paint(); },
  dam: k => { S.dam = k; if (S.view === "dams") { paint(); if (innerWidth < 1120) $("#d1").scrollIntoView({ behavior: "smooth", block: "start" }); } else drawer(damCard(DAMS.find(d => d.id === k))); }, dmode: k => { S.dmode = k; paint(); }, side: k => { S.side = k; paint(); }, kind: k => { S.kind = k; paint(); },
  lose: k => { shut(); const s = compose(["G"]); s.f.outage = k; S.st = s; changed(); location.hash = "simulator"; }, failsim: k => { shut(); const s = compose(["F"]); s.f.fail = k; S.st = s; changed(); location.hash = "simulator"; },
  run: () => { const e = $("#ens"); if (e) e.textContent = "Running 400 assumption sets…"; setTimeout(() => { S.runs = 400; solve(400); paint(); flash("400 runs finished. Ranges updated."); }, 40); },
  reset: () => { setKeys([]); flash("Reset to business as usual"); }, compare: () => { S.cmp = ["BAU", "NOW", ...S.cmp.filter(x => x !== "BAU" && x !== "NOW")].slice(0, 4); location.hash = "compare"; },
  cset: k => { S.cmp = k.split(","); paint(); keep(); },
  save: () => drawer(`<h2>Save this configuration</h2><p class="mute">Kept in this browser only.</p><label for="sname" style="display:grid;gap:6px;margin-top:16px">Name<input type="text" id="sname" maxlength="60" value="${esc(nameOf(S.st.keys, touched()))}"></label><div class="btns"><button class="go" data-act="dosave">Save</button></div>`),
  dosave: () => { const n = $("#sname").value.trim() || "Untitled"; const ok = store.set("saves", [...store.get("saves", []).filter(s => s.name !== n), { name: n, st: S.st }].slice(-12)); shut(); flash(ok ? `Saved “${n}”` : "This browser blocks local storage. Use Export settings instead."); paint(); },
  open: k => { const s = store.get("saves", []).find(x => x.name === k); if (s) { S.st = { p: { ...BASE, ...s.st.p }, f: { ...FLAGS, ...s.st.f }, keys: s.st.keys }; changed(); VIEWS[S.view].sync?.(); } }, drop: k => { store.set("saves", store.get("saves", []).filter(x => x.name !== k)); paint(); },
  csv: () => give("nile-crisis-results.csv", csv(), "text/csv"), json: () => give("nile-crisis-settings.json", JSON.stringify({ note: "Illustrative scenario settings", scenario: nameOf(S.st.keys, touched()), ...S.st }, null, 2), "application/json"),
  copy: () => navigator.clipboard.writeText($("#exp").value).then(() => flash("Copied"), () => { $("#exp").select(); flash("Press Ctrl or Cmd and C to copy"); }),
};
document.addEventListener("click", e => {
  if (map.dataset.dragged) return; const a = e.target.closest("[data-act]"); if (a) { if (e.target.closest("a")) return; ACT[a.dataset.act](a.dataset.k); return; }
  const r = e.target.closest(".reg"); if (r) { S.region = S.region === r.dataset.r ? null : r.dataset.r; if (S.view === "map") paint(); else { drawMap(); if (S.region) drawer(regionCard(S.region)); } return; }
  if (e.target.id === "play") play(); else if (e.target.id === "live") live(); else if (!e.target.closest(".drawer")) shut();
});
document.addEventListener("keydown", e => { if (e.key === "Escape") shut(); if ((e.key === "Enter" || e.key === " ") && e.target.closest?.(".dam")) { e.preventDefault(); ACT.dam(e.target.closest(".dam").dataset.k); } });
document.addEventListener("pointermove", e => { const g = e.target.closest?.("[data-tip]"); if (g) showTip(e, esc(g.dataset.tip)); else if (!e.target.closest?.("svg")) hideTip(); });
document.addEventListener("input", e => {
  const d = e.target.dataset;
  if (d.c) { const c = CONTROLS[d.c], v = +e.target.value; S.st.p[d.c] = v; e.target.style.setProperty("--f", (v - c.min) / (c.max - c.min) * 100 + "%"); const o = $("#o-" + d.c); o.textContent = ctlVal(d.c, v); o.className = v !== c.base ? "ch" : ""; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => changed(false)); }
  else if (e.target.id === "scrub") { S.t = +e.target.value; e.target.style.setProperty("--f", (S.t - 1) / 59 * 100 + "%"); play(false); bar(); drawMap(); }
  else if (e.target.id === "q") srcList();
});
document.addEventListener("change", e => {
  const t = e.target, d = t.dataset;
  if (d.f) { S.st.f[d.f] = t.type === "checkbox" ? t.checked : t.value; changed(); } else if (d.slot) { S.cmp[+d.slot] = t.value; paint(); keep(); } else if (t.id === "ckey") { S.cmpKey = t.value; paint(); } else if (t.id === "scrub") setT(+t.value);
});
let rz = 0; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(paint, 150); });
addEventListener("hashchange", () => show(location.hash.slice(1)));
function boot(d) {
  const s = d?.st ? d : store.get("last", null); // a reload or new version returns to the same experiment
  if (s?.st?.p) { S.st = { p: { ...BASE, ...s.st.p }, f: { ...FLAGS, ...s.st.f }, keys: s.st.keys ?? [] }; S.t = s.t ?? 12; if (Array.isArray(s.cmp)) S.cmp = s.cmp; }
  solve(); show(location.hash.slice(1));
}
globalThis.claude?.hot?.snapshot?.(() => ({ st: S.st, t: S.t, cmp: S.cmp }));
if (globalThis.claude?.hot?.ready) globalThis.claude.hot.ready(boot); else boot(globalThis.claude?.hot?.data);
globalThis.__nile = { S, get R() { return R; } };
