import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { OPENING, BEATS, MARKERS, SOURCES, KIND, LAYERS, VIEWS } from './data.js';
const geo = JSON.parse(readFileSync(new URL('./geometry.json', import.meta.url)));
const R = 6371.0088, rad = Math.PI / 180, gc = ([a, b], [c, d]) => 2 * R * Math.asin(Math.sqrt(Math.sin((d - b) * rad / 2) ** 2 + Math.cos(b * rad) * Math.cos(d * rad) * Math.sin((c - a) * rad / 2) ** 2));
const claims = [...OPENING.claims, ...BEATS.flatMap(b => b.claims), ...MARKERS.map(m => m.claim).filter(Boolean)];
test('every claim has a kind and known sources', () => { for (const c of claims) { assert.ok(KIND[c.kind], c.text); assert.ok(c.src.length, c.text); for (const s of c.src) assert.ok(SOURCES[s], s); } });
test('a disputed distance cites more than one source', () => { for (const c of BEATS.flatMap(b => b.claims).filter(c => c.kind === 'disputed' && /km/.test(c.text))) assert.ok(c.src.length > 1); });
test('beats use real layers and views', () => { const L = new Set(LAYERS.map(l => l[0])); for (const b of BEATS) { b.on.forEach(l => assert.ok(L.has(l), l)); assert.ok(typeof b.view === 'object' || VIEWS[b.view]); } });
test('every point of the 12 km arc is inside 12 nautical miles of Cuban land', () => { for (const [lon, lat, , shore] of geo.arc) { assert.ok(Math.abs(gc([lon, lat], geo.d.coast_beach) - 12) < .08); assert.ok(shore <= 12.01 && shore < 22.224); } });
test('13 nautical miles is outside a 12 nautical mile limit drawn from the coast', () => assert.ok(13 * 1.852 > 22.224));
test('quoted distances match the measured geometry', () => {
  assert.equal(Math.round(geo.d.fl_cuba[2]), 144); assert.equal(Math.round(geo.d.windward[2]), 85); assert.equal(Math.round(geo.d.yucatan[2]), 199);
  const by = Object.fromEntries(MARKERS.map(m => [m.id, m]));
  for (const [id, k] of [['washington', 'washington_havana'], ['moscow', 'moscow_havana'], ['beijing', 'beijing_havana']]) assert.equal(by[id].sub, Math.round(geo.d[k]).toLocaleString('en-GB') + ' km');
  assert.ok(Math.abs(gc([by.salao.lon, by.salao.lat], [by.gtmo.lon, by.gtmo.lat]) - 64) < 3);
});
