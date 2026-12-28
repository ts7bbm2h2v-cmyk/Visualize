// Single source of truth for "lg-washcombo". Drives animation, telemetry and the challenge.
// Embedded verbatim into the standalone HTML by build.mjs.
//
// Published (WM6998H*A): 27 x 39 x 33 1/8 in, 1300 RPM max spin, dryer CEF 6.3 lb/kWh, 380 kWh/yr.
// Assumed: drum radius 0.28 m, the spin curve, the compressor-speed curve, DOE test-load moisture.

export const PHASES = { wash: 0, spin: 1, dry: 2 };
export const BASE_VARIANT = "dry";

const LB = 0.45359237;
const DRUM_RADIUS_M = 0.28;
// Water that remains in a load the cycle calls dry, as a fraction of bone-dry weight.
const DRY_ENOUGH = 0.025;
// CEF 6.3 lb/kWh on an 8.45 lb load dried from 57.5% to 2.5% moisture → 0.636 kWh per kg of water.
const KWH_PER_KG = 8.45 / 6.3 / (8.45 * LB * (0.575 - DRY_ENOUGH));
// Latent heat of water at 40 °C, 2405 J/g.
const LATENT_KWH_PER_KG = 2405 / 3600;
const FULL_COMPRESSOR_W = 1286;

function clamp(v, lo, hi, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

export function simModel(params = {}, variant = BASE_VARIANT) {
  const phase = variant in PHASES ? variant : BASE_VARIANT;
  const loadLb = Math.round(clamp(params.loadLb, 4, 16, 10));
  const spinRpm = Math.round(clamp(params.spinRpm, 600, 1300, 1300));
  const compressorPct = Math.round(clamp(params.compressorPct, 40, 100, 70));

  // Spin: centripetal acceleration, then an assumed retention curve in % of bone-dry weight.
  const omega = (spinRpm * 2 * Math.PI) / 60;
  const gForce = (omega * omega * DRUM_RADIUS_M) / 9.81;
  const moisture = 0.42 + 45 / gForce;

  // Dry: remove everything above "dry enough".
  const waterKg = loadLb * LB * (moisture - DRY_ENOUGH);
  const speed = compressorPct / 100;
  const kwhPerKg = KWH_PER_KG * (1 + 0.5 * (speed - 0.7));
  const dryKWh = waterKg * kwhPerKg;
  const dryWatts = FULL_COMPRESSOR_W * speed;
  const evapKWh = waterKg * LATENT_KWH_PER_KG;

  return {
    phase,
    loadLb,
    spinRpm,
    compressorPct,
    gForce: Math.round(gForce),
    moisturePct: Math.round(moisture * 100),
    waterLb: Number((waterKg / LB).toFixed(1)),
    dryKWh: Number(dryKWh.toFixed(2)),
    evapKWh: Number(evapKWh.toFixed(2)),
    dryMin: Math.round((dryKWh / dryWatts) * 60000),
    dryWatts: Math.round(dryWatts),
  };
}
