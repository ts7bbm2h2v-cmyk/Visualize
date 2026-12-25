import test from "node:test";
import assert from "node:assert/strict";
import * as M from "./model.mjs";

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
const at = (keys, t, edit) => { const s = M.compose(keys); edit?.(s); return M.measure(M.simulate(s)[t - 1], M.simulate(M.bauState())[t - 1]); };

test("regional weights reproduce every published national baseline", () => {
  const s = f => M.REGIONS.reduce((a, r) => a + f(r), 0);
  near(s(r => r.pop * r.ipc), 19.5, 1e-9, "IPC 3+");
  near(s(r => r.pop * r.ipc) / s(r => r.pop), .41, 1e-9, "IPC share");
  near(s(r => r.cat + r.she + r.goa + r.cam), 115.3, 1e-9, "herd total");
  near(s(r => r.sor) + s(r => r.mil) + s(r => r.whe), 5.2475, 1e-9, "cereals");
});
test("business as usual stays near the WFP path for August 2027 (19.5 + 1.2 million)", () => {
  const b = M.simulate(M.bauState()); assert.ok(b[7].ipc3 > 19.7 && b[7].ipc3 < 22.2, String(b[7].ipc3));
});
test("Blue Nile water is conserved in every month and scenario", () => {
  for (const k of [[], ["C"], ["D"], ["E"], ["B", "C", "D"], ["I"]]) for (const h of M.hydrology(M.compose(k))) {
    near(h.inflow - h.release - h.evap, h.storage - h.prev, 1e-9, k + " month " + h.t);
    near(h.natural, h.inflow + h.hold, 1e-9, "cascade storage"); assert.ok(h.storage <= 74 + 1e-9 && h.storage >= 14.8 - 1e-9);
  }
});
test("extra dams change timing, and Sudan's annual volume only by what is stored", () => {
  const a = M.hydrology(M.compose([])), c = M.hydrology(M.compose(["C"]));
  const sum = (h, k) => h.reduce((x, y) => x + y[k], 0);
  near(sum(a, "inflow") - sum(c, "inflow"), c.at(-1).cascade, 1e-9, "water missing equals water stored");
  assert.equal(M.compose(["C"]).f.cascade, true); near(c[34].release, a[34].release, 1e-9, "no effect before storage starts");
});
test("impacts wait for their cause", () => {
  const d = at(["D"], 3); near(d.dIpc3, 0, 1e-9, "drought before the rains fail"); near(d.cattle, 0, 1e-9, "herds before the rains fail");
  near(at(["F"], 6, s => { s.p.start = 2; }).affected, 0, 1e-9, "failure set for year 2");
});
test("a dam failure does not become a nationwide famine", () => {
  for (const dam of Object.keys(M.DAM_FAIL)) { const x = at(["F"], 12, s => { s.f.fail = dam; }); assert.ok(x.ipc5 < 1000 && x.by.ND.affected < .15, dam); }
});
test("regions off the river are not exposed to river outages directly", () => {
  const x = at(["G"], 6).by; near(x.ND.w, 1, 1e-9, "North Darfur"); assert.ok(x.GZ.w < .8 && x.GZ.affected > x.ND.affected * 2);
});
test("help builds up over months, not at once", () => {
  assert.ok(at(["J"], 1).dIpc3 > -.8, "first month"); assert.ok(at(["J"], 12).dIpc3 < 4 * at(["J"], 1).dIpc3, "first year");
});
test("people are counted once", () => {
  near(M.union([.5, .5]), .75, 1e-12, "union");
  for (let t = 1; t <= 60; t += 7) { const x = at(["I", "F"], t); assert.ok(x.affected <= M.POP); }
});
test("every control changes the result", () => {
  for (const [k, c] of Object.entries(M.CONTROLS)) {
    const s = M.compose(["D", "G", "B"]), key = t => JSON.stringify(M.measure(M.simulate(s)[t], M.simulate(M.bauState())[t]));
    s.p[k] = c.min; const a = [6, 23, 47].map(key).join(); s.p[k] = c.max; assert.notEqual(a, [6, 23, 47].map(key).join(), k);
  }
});
test("directions are right", () => {
  assert.ok(at(["D"], 24).dIpc3 > 1); assert.ok(at(["A"], 24).dIpc3 < 0); assert.ok(at(["D", "J"], 24).dIpc3 < at(["D"], 24).dIpc3);
  assert.ok(at(["I"], 24).dIpc3 > at(["D"], 24).dIpc3); assert.ok(at(["I", "J"], 24).ipc5 < at(["I"], 24).ipc5);
  assert.ok(at(["D"], 24, s => { s.p.livWater = 40; }).cattle > at(["D"], 24).cattle);
  const flood = f => Math.max(...M.simulate(M.compose(f)).slice(0, 12).map(x => x.h.surge)); assert.ok(flood(["E"]) >= 0);
});
test("ranges contain the central path and repeat exactly", () => {
  const a = M.run(M.compose(["I"]), 24), b = M.run(M.compose(["I"]), 24);
  for (const k of Object.keys(M.METRICS)) for (let i = 0; i < 60; i++) { assert.ok(a.lo[k][i] <= a.path[i][k] && a.path[i][k] <= a.hi[k][i], k); assert.equal(a.lo[k][i], b.lo[k][i]); assert.ok(Number.isFinite(a.path[i][k]), k); }
});
