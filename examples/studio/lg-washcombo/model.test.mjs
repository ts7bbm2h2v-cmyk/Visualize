import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { simModel } from "./model.mjs";

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

describe("lg-washcombo model", () => {
  it("is deterministic, finite and clamped", () => {
    assert.deepEqual(simModel({ loadLb: 9 }, "dry"), simModel({ loadLb: 9 }, "dry"));
    for (const p of [{}, { loadLb: NaN, spinRpm: Infinity }, { loadLb: -9, spinRpm: 9e9, compressorPct: 0 }]) {
      for (const [k, v] of Object.entries(simModel(p, "nope"))) {
        if (typeof v === "number") assert.ok(Number.isFinite(v) && v > 0, `${k}=${v}`);
      }
    }
    assert.equal(simModel({ spinRpm: 5000 }).spinRpm, 1300);
  });

  it("matches the hand-computed spin acceleration at 1300 RPM", () => {
    // (1300 * 2π/60)² * 0.28 / 9.81 = 136.136² * 0.028542 = 528.97
    assert.equal(simModel({ spinRpm: 1300 }).gForce, 529);
  });

  it("lands near retailer-reported residual moisture at 1200 RPM (52%)", () => {
    near(simModel({ spinRpm: 1200 }).moisturePct, 52, 1, "1200 RPM");
  });

  it("reproduces the ENERGY STAR rating it was calibrated to", () => {
    // 380 kWh/yr * 6.3 lb/kWh / 283 cycles = 8.46 lb, the federal test load.
    near((380 * 6.3) / 283, 8.45, 0.02, "test load");
    // energy per kg of water at the 70% reference speed
    const s = simModel({ loadLb: 16, spinRpm: 1300, compressorPct: 70 });
    near(s.dryKWh / (s.waterLb * 0.45359), 1 / (6.3 * 0.45359 * 0.55), 0.01, "kWh/kg");
  });

  it("moves in the right directions", () => {
    const at = (p) => simModel({ loadLb: 10, spinRpm: 1300, compressorPct: 70, ...p });
    assert.ok(at({ spinRpm: 800 }).dryMin > at({}).dryMin);
    assert.ok(at({ compressorPct: 100 }).dryMin < at({}).dryMin);
    assert.ok(at({ compressorPct: 100 }).dryKWh > at({}).dryKWh);
    assert.ok(at({ loadLb: 16 }).dryKWh > at({}).dryKWh);
    assert.ok(at({ compressorPct: 100 }).dryWatts <= 120 * 12, "stays inside a 120 V, 12 A draw");
    assert.ok(at({}).dryKWh < at({}).evapKWh, "draws less electricity than the heat it moves");
  });

  it("accepts the challenge only near full spin and moderate compressor speed", () => {
    const ok = (p) => { const s = simModel(p); return s.loadLb >= 12 && s.dryMin <= 120 && s.dryKWh <= 1.7; };
    assert.equal(ok({ loadLb: 12, spinRpm: 1300, compressorPct: 70 }), true);
    assert.equal(ok({ loadLb: 12, spinRpm: 1000, compressorPct: 70 }), false);
    assert.equal(ok({ loadLb: 12, spinRpm: 1300, compressorPct: 100 }), false);
    assert.equal(ok({ loadLb: 12, spinRpm: 1300, compressorPct: 50 }), false);
    assert.equal(ok({ loadLb: 10, spinRpm: 1300, compressorPct: 70 }), false);
  });
});
