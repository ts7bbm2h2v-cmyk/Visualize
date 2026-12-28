import * as THREE from "three";
import {
  addArchitecturalEdges,
  baseMount,
  bladeRing,
  boxPlate,
  createStudioStage,
  createSurfaceMaterial,
  cutawayCylinder,
  finArray,
  flowRibbon,
  pipe,
  shaft,
  spring,
  strut,
  strutBatch,
} from "../../../src/studio/engine-a.ts";

/**
 * VERIFIED_ARCHITECTURE — LG WashCombo WM6998H*A, 1 unit = 10 in
 *   Cabinet 27 W x 39 H x 33 1/8 D in  → z 2.70, y 3.90, x 3.31   (LG spec sheet)
 *   Max spin 1300 RPM, 5.0 cu ft drum, ventless heat pump dryer     (LG / ENERGY STAR)
 *   Direct drive motor behind the drum                             (LG)
 *   Lint filter reached from the top, so nothing stacks above it   (owner's manual)
 *   INFERRED: placement of coils, compressor, fan, ducts, pump and suspension.
 *
 * Axes: front door at -X, back at +X. The near (+Z) side panel and top lid are removed.
 */
const AX = -0.35; // drum axis height
const R_DRUM = 1.1;
const COPPER = 0xb87348;
const STEEL = 0x5c6068;

const CAMERA_PRESETS = {
  hero: { position: [-6.6, 3.9, 9.6], target: [0, -0.12, 0], zoom: 1.0 },
  drum: { position: [-4.6, 2.2, 10.2], target: [-0.05, -0.55, 0], zoom: 1.25 },
  spin: { position: [0.9, 2.6, 11.2], target: [0.1, -0.5, 0], zoom: 1.2 },
  loop: { position: [-3.6, 4.6, 9.8], target: [0, 0.1, 0], zoom: 1.08 },
  heatpump: { position: [-2.8, 6.6, 8.6], target: [0.05, 1.0, 0], zoom: 1.75 },
};

const copperMat = () =>
  createSurfaceMaterial("clayDark", { tintHex: COPPER, lockColor: true, metalness: 0.55, roughness: 0.34 });

function mesh(geo, mat, edge) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  if (edge) addArchitecturalEdges(m, edge);
  return m;
}

function tube(points, r, mat, segs = 60) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.35);
  return mesh(new THREE.TubeGeometry(c, segs, r, 12, false), mat);
}

/** Lathe a [radius, x] profile around the X axis. */
function latheX(profile, mat, edge) {
  const geo = new THREE.LatheGeometry(profile.map(([r, x]) => new THREE.Vector2(r, x)), 72);
  geo.rotateZ(-Math.PI / 2); // +Y → +X
  return mesh(geo, mat, edge);
}

function buildCabinet() {
  const g = new THREE.Group();
  const at = (o, x, y, z) => { o.position.set(x, y, z); g.add(o); return o; };

  // Dark steel front with a real door opening
  const s = new THREE.Shape();
  const hw = 1.35, y0 = -1.86, y1 = 1.95, r = 0.07;
  s.moveTo(-hw + r, y0); s.lineTo(hw - r, y0); s.quadraticCurveTo(hw, y0, hw, y0 + r);
  s.lineTo(hw, y1 - r); s.quadraticCurveTo(hw, y1, hw - r, y1);
  s.lineTo(-hw + r, y1); s.quadraticCurveTo(-hw, y1, -hw, y1 - r);
  s.lineTo(-hw, y0 + r); s.quadraticCurveTo(-hw, y0, -hw + r, y0);
  const hole = new THREE.Path();
  hole.absarc(0, AX, 0.86, 0, Math.PI * 2, true);
  s.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 72 });
  geo.rotateY(-Math.PI / 2);
  const front = mesh(geo, createSurfaceMaterial("graphite", { tintHex: STEEL, lockColor: true, finish: "brushed", repeat: [3, 3], metalness: 0.3, roughness: 0.46 }), 30);
  at(front, -1.58, 0, 0);

  at(boxPlate({ w: 3.2, h: 3.76, d: 0.05, tone: "clayLight" }), 0.02, 0.06, -1.325); // far side
  at(boxPlate({ w: 0.05, h: 3.76, d: 2.66, tone: "clayMid" }), 1.63, 0.06, 0); // back
  at(boxPlate({ w: 3.24, h: 0.08, d: 2.7, tone: "clayDark" }), 0.02, -1.86, 0); // base
  g.add(strutBatch({
    r: 0.028, tone: "graphite",
    segments: [
      { from: [-1.58, 1.92, 1.32], to: [1.63, 1.92, 1.32] },
      { from: [1.63, -1.84, 1.32], to: [1.63, 1.92, 1.32] },
      { from: [-1.58, 1.92, -1.32], to: [1.63, 1.92, -1.32] },
      { from: [1.63, 1.92, -1.32], to: [1.63, 1.92, 1.32] },
    ],
  }));
  for (const x of [-1.35, 1.4]) for (const z of [-1.1, 1.1]) {
    at(mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.09, 20), createSurfaceMaterial("graphite")), x, -1.945, z);
  }
  // Mid shelf edge that carries the drying module
  g.add(strutBatch({ r: 0.022, tone: "clayDark", segments: [
    { from: [-1.55, 0.92, 1.3], to: [1.62, 0.92, 1.3] },
    { from: [-1.55, 0.92, 1.3], to: [-1.55, 0.92, -1.3] },
  ] }));
  return g;
}

function buildPanel() {
  const g = new THREE.Group();
  const add = (o, y, z, x = -1.655) => { o.position.set(x, y, z); g.add(o); };
  add(boxPlate({ w: 0.035, h: 0.44, d: 0.92, tone: "graphite", tintHex: 0x4a4e55, lockColor: true, finish: "brushed", roughness: 0.42 }), 1.55, -0.82); // dispenser drawer
  add(boxPlate({ w: 0.03, h: 0.045, d: 0.6, tone: "clayMid" }), 1.42, -0.82, -1.68); // drawer grip
  add(boxPlate({ w: 0.02, h: 0.34, d: 1.42, tone: "graphite", tintHex: 0x14161a, lockColor: true, clearcoat: 0.9, roughness: 0.2 }), 1.55, 0.46); // display glass
  const dial = latheX([[0, -0.1], [0.12, -0.1], [0.135, -0.085], [0.14, 0], [0, 0]], createSurfaceMaterial("clayMid", { metalness: 0.6, roughness: 0.28 }), 30);
  add(dial, 1.55, 0.2, -1.665);
  return g;
}

function buildDoor() {
  const g = new THREE.Group();
  g.add(latheX([[0.62, -0.02], [0.66, -0.13], [0.84, -0.13], [0.93, -0.07], [0.94, 0], [0.62, 0]], createSurfaceMaterial("graphite", { tintHex: 0x24262b, lockColor: true, clearcoat: 0.6, roughness: 0.3, metalness: 0.4 }), 40));
  const glass = latheX([[0, 0.3], [0.28, 0.29], [0.48, 0.23], [0.58, 0.1], [0.64, -0.06]], createSurfaceMaterial("clayLight", { glass: true, tintHex: 0xaebccb, opacity: 0.3, side: THREE.DoubleSide }));
  glass.userData.isGlass = true;
  glass.castShadow = false;
  g.add(glass);
  g.position.set(-1.65, AX, 0);
  return g;
}

const CUT = { openDeg: 128, startDeg: 90 }; // open from -38° to +90° (near side)

function buildTub() {
  const g = new THREE.Group();
  g.add(cutawayCylinder({ x0: -1.18, length: 2.3, rOuter: 1.23, rInner: 1.185, tone: "clayLight", roughness: 0.7, ...CUT }));
  g.add(cutawayCylinder({ x0: -1.22, length: 0.05, rOuter: 1.23, rInner: 0.88, tone: "clayLight", ...CUT }));
  // Full rear wall carries the bearing and motor
  g.add(cutawayCylinder({ x0: 1.1, length: 0.06, rOuter: 1.23, rInner: 0.12, openDeg: 0, tone: "clayMid" }));
  g.add(cutawayCylinder({ x0: 1.14, length: 0.09, rOuter: 0.3, rInner: 0.1, openDeg: 0, tone: "clayDark" }));
  // Door gasket
  const gasket = latheX([[0.84, -1.56], [0.8, -1.5], [0.86, -1.42], [0.8, -1.34], [0.87, -1.27], [0.88, -1.2], [0.92, -1.2], [0.91, -1.3], [0.86, -1.36], [0.92, -1.44], [0.88, -1.56]], createSurfaceMaterial("clayDark", { tintHex: 0x7d7f84, lockColor: true, roughness: 0.85 }));
  g.add(gasket);
  g.position.y = AX;
  return g;
}

function buildDrum() {
  const g = new THREE.Group();
  g.position.y = AX;
  const shell = cutawayCylinder({ x0: -1.1, length: 2.1, rOuter: R_DRUM, rInner: 1.075, tone: "clayMid", metalness: 0.5, roughness: 0.32, ...CUT });
  g.add(shell);
  g.add(cutawayCylinder({ x0: -1.13, length: 0.05, rOuter: R_DRUM, rInner: 0.86, tone: "clayMid", metalness: 0.5, roughness: 0.3, ...CUT }));

  const spin = new THREE.Group();
  g.add(spin);
  // Perforated back plate
  const plate = new THREE.Shape();
  plate.absarc(0, 0, 1.07, 0, Math.PI * 2, false);
  for (const [n, rr] of [[10, 0.45], [16, 0.66], [22, 0.88]]) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const h = new THREE.Path();
      h.absarc(Math.cos(a) * rr, Math.sin(a) * rr, 0.034, 0, Math.PI * 2, true);
      plate.holes.push(h);
    }
  }
  const pg = new THREE.ExtrudeGeometry(plate, { depth: 0.025, bevelEnabled: false, curveSegments: 40 });
  pg.rotateY(Math.PI / 2);
  const back = mesh(pg, createSurfaceMaterial("clayMid", { metalness: 0.5, roughness: 0.32 }), 40);
  back.position.x = 0.98;
  spin.add(back);
  // Three lifters
  const lift = new THREE.Shape();
  lift.moveTo(-0.13, 0); lift.quadraticCurveTo(-0.05, 0.02, -0.035, 0.17);
  lift.quadraticCurveTo(0, 0.215, 0.035, 0.17); lift.quadraticCurveTo(0.05, 0.02, 0.13, 0);
  const lg = new THREE.ExtrudeGeometry(lift, { depth: 1.72, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 10 });
  lg.rotateY(Math.PI / 2);
  lg.translate(-0.95, -1.075, 0);
  const lm = createSurfaceMaterial("clayLight", { roughness: 0.5 });
  for (let i = 0; i < 3; i++) {
    const m = mesh(lg, lm, 40);
    m.rotation.x = (i / 3) * Math.PI * 2;
    spin.add(m);
  }
  spin.add(shaft({ x0: 0.98, length: 0.5, r: 0.085, collars: 1, tone: "graphite" }));

  // Perforations ride the drum but show only where the shell is drawn
  const rows = 11, cols = 40;
  const hg = new THREE.CircleGeometry(0.019, 8);
  const holes = new THREE.InstancedMesh(hg, createSurfaceMaterial("graphite", { tintHex: 0x33363b, lockColor: true, side: THREE.DoubleSide }), rows * cols);
  holes.frustumCulled = false;
  g.add(holes);
  const d = new THREE.Object3D();
  const placeHoles = (rot) => {
    for (let i = 0; i < cols; i++) {
      const a = (i / cols) * Math.PI * 2 - rot;
      const deg = ((((a * 180) / Math.PI) % 360) + 360) % 360;
      const open = deg < 92 || deg > 320;
      for (let j = 0; j < rows; j++) {
        d.position.set(-0.95 + j * 0.175, Math.sin(a) * 1.071, Math.cos(a) * 1.071);
        d.rotation.set(-a, 0, 0);
        d.scale.setScalar(open ? 0 : 1);
        d.updateMatrix();
        holes.setMatrixAt(i * rows + j, d.matrix);
      }
    }
    holes.instanceMatrix.needsUpdate = true;
  };
  placeHoles(0);
  return { group: g, spin, placeHoles };
}

/** Soft fabric bundles. One bundle stands for one pound of dry laundry. */
function buildLaundry() {
  const g = new THREE.Group();
  g.position.y = AX;
  const tints = [0x8fa0b3, 0xe9e4d8, 0xb9a58c, 0x6f7f92, 0xd8cbb8, 0xa88f86, 0xf0ede6, 0x9aa79c];
  const items = [];
  const geos = [1.3, 4.1, 7.7].map((seed) => {
    const geo = new THREE.SphereGeometry(0.29, 56, 36);
    const p = geo.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = v.clone().normalize();
      const fold = 0.15 * Math.sin(n.x * 4 + seed + 2 * Math.sin(n.y * 3 + seed)) + 0.09 * Math.sin(n.z * 7 + n.y * 5 + seed * 2) - 0.07 * Math.pow(Math.abs(Math.sin(n.x * 6 - n.z * 5 + 2 * n.y + seed)), 0.6);
      v.multiplyScalar(1 + fold);
      p.setXYZ(i, v.x * 1.12, v.y * 0.72, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  });
  for (let i = 0; i < 16; i++) {
    const m = mesh(geos[i % 3], createSurfaceMaterial("clayLight", { finish: "felt", repeat: [3, 3], tintHex: tints[i % tints.length], lockColor: true, roughness: 0.94, metalness: 0 }));
    g.add(m);
    items.push({ m, x: -0.78 + ((i * 0.618034) % 1) * 1.5, u: (i * 0.381966 + 0.1) % 1, a: (i / 16) * Math.PI * 2, r: 0.62 + ((i * 7) % 5) * 0.055 });
  }
  return { group: g, items };
}

function buildWater() {
  const root = new THREE.Group();
  const g = new THREE.Group();
  root.add(g);
  const R = 1.18, level = -0.52;
  const half = Math.acos(-level / R);
  const s = new THREE.Shape();
  for (let i = 0; i <= 48; i++) {
    const a = -Math.PI / 2 - half + (i / 48) * 2 * half;
    s[i ? "lineTo" : "moveTo"](Math.cos(a) * R, Math.sin(a) * R);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 2.24, bevelEnabled: false });
  geo.rotateY(Math.PI / 2);
  geo.translate(-1.15, 0, 0);
  const mat = createSurfaceMaterial("clayLight", { glass: true, tintHex: 0x5b9be6, lockColor: true, opacity: 0.58, roughness: 0.1 });
  const body = new THREE.Mesh(geo, mat);
  body.userData.isLiquid = true;
  g.add(body);
  g.position.y = AX;
  // Water flung through the drum holes
  const N = 170;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 8, 6), createSurfaceMaterial("clayLight", { tintHex: 0x3f86e0, lockColor: true, roughness: 0.15 }), N);
  drops.frustumCulled = false;
  const dg = new THREE.Group();
  dg.position.y = AX;
  dg.add(drops);
  root.add(dg);
  return { group: root, pool: g, body, drops, dropGroup: dg, N };
}

function buildMotor() {
  const g = new THREE.Group();
  const rotor = new THREE.Group();
  // Rotor cup, drawn cut, with magnets that turn around fixed copper coils
  g.add(cutawayCylinder({ x0: 1.24, length: 0.2, rOuter: 0.56, rInner: 0.525, tone: "graphite", metalness: 0.4, ...CUT }));
  g.add(cutawayCylinder({ x0: 1.42, length: 0.035, rOuter: 0.56, rInner: 0.1, tone: "graphite", metalness: 0.4, openDeg: 0 }));
  const d = new THREE.Object3D();
  const mags = new THREE.InstancedMesh(new THREE.BoxGeometry(0.15, 0.03, 0.09), createSurfaceMaterial("clayDark"), 24);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    d.position.set(1.33, Math.sin(a) * 0.505, Math.cos(a) * 0.505);
    d.rotation.set(Math.PI / 2 - a, 0, 0);
    d.updateMatrix(); mags.setMatrixAt(i, d.matrix);
  }
  rotor.add(mags);
  g.add(rotor);
  const coils = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.15, 0.062), copperMat(), 24);
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) / 24) * Math.PI * 2;
    d.position.set(1.32, Math.sin(a) * 0.385, Math.cos(a) * 0.385);
    d.rotation.set(Math.PI / 2 - a, 0, 0);
    d.updateMatrix(); coils.setMatrixAt(i, d.matrix);
  }
  coils.castShadow = true;
  g.add(coils);
  g.add(cutawayCylinder({ x0: 1.25, length: 0.13, rOuter: 0.31, rInner: 0.12, openDeg: 0, tone: "clayDark" }));
  g.position.y = AX;
  return { group: g, rotor };
}

function buildCoil(cx, width, tubesX) {
  const g = new THREE.Group();
  const y0 = 1.02, h = 0.6, zc = -0.25, w = 1.16;
  const fins = finArray({ count: 44, spacing: w / 44, w: width, h, d: 0.007, axis: "z", tone: "clayLight" });
  fins.position.set(cx, y0 + h / 2, zc);
  g.add(fins);
  for (const s of [-1, 1]) {
    const e = boxPlate({ w: width + 0.04, h: h + 0.05, d: 0.018, tone: "clayMid", metalness: 0.4 });
    e.position.set(cx, y0 + h / 2, zc + s * (w / 2 + 0.01));
    g.add(e);
  }
  // Copper hairpins on the near end
  const cm = copperMat();
  const zf = zc + w / 2 + 0.02;
  for (let c = 0; c < tubesX; c++) {
    const x = cx + (c - (tubesX - 1) / 2) * (width / tubesX);
    for (let r = 0; r < 3; r++) {
      const y = y0 + 0.1 + r * 0.2 + (c % 2) * 0.05;
      const bend = mesh(new THREE.TorusGeometry(0.05, 0.02, 10, 18, Math.PI), cm);
      bend.position.set(x, y, zf);
      // Half-loop standing out of the end plate: legs one above the other, bulging toward +Z
      bend.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));
      g.add(bend);
    }
  }
  return g;
}

function buildCompressor() {
  const g = new THREE.Group();
  const prof = [[0, 0], [0.2, 0.0], [0.255, 0.05], [0.262, 0.12], [0.262, 0.52], [0.25, 0.6], [0.17, 0.67], [0.06, 0.69], [0, 0.69]];
  g.add(mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 64), createSurfaceMaterial("graphite", { roughness: 0.38, metalness: 0.4, clearcoat: 0.35 }), 34));
  g.add(mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.025, 64).translate(0, 0.36, 0), createSurfaceMaterial("clayDark")));
  const cap = boxPlate({ w: 0.13, h: 0.06, d: 0.13, tone: "clayMid" });
  cap.position.set(0, 0.71, 0);
  g.add(cap);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const f = mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.05, 20), createSurfaceMaterial("clayDark"));
    f.position.set(Math.cos(a) * 0.25, -0.02, Math.sin(a) * 0.25);
    g.add(f);
  }
  // Suction accumulator
  const acc = mesh(new THREE.CapsuleGeometry(0.075, 0.26, 8, 24), createSurfaceMaterial("graphite", { roughness: 0.4, metalness: 0.4 }));
  acc.position.set(-0.36, 0.3, 0.06);
  g.add(acc);
  g.position.set(0.98, 0.97, 0.92);
  return g;
}

export function mount(canvas, ctx = {}) {
  const stage = createStudioStage(canvas, {
    theme: ctx.theme === "dark" ? "dark" : "light",
    frustumSize: 5.9,
    cameraPresets: CAMERA_PRESETS,
    initialCamera: "hero",
    pixelRatioCap: 2,
  });
  stage.root.add(baseMount({ y: -1.99, radius: 3.0 }));

  const cabinet = buildCabinet();
  stage.registerPart("cabinet", cabinet, { anchor: [-1.6, -1.35, 0.9], accent: "cobalt" });
  stage.registerPart("panel", buildPanel(), { anchor: [-1.68, 1.55, -0.6], accent: "teal" });
  stage.registerPart("door", buildDoor(), { anchor: [-0.1, 0.5, 0.6], accent: "cobalt" });
  stage.registerPart("tub", buildTub(), { anchor: [0.2, -1.0, 0.9], accent: "cobalt" });

  const drum = buildDrum();
  stage.registerPart("drum", drum.group, { anchor: [0.3, -0.72, 0.82], accent: "orange" });
  const laundry = buildLaundry();
  stage.registerPart("laundry", laundry.group, { anchor: [0, -0.35, 0.7], accent: "teal" });
  const water = buildWater();
  stage.registerPart("water", water.group, { anchor: [-0.3, -1.15, 0.75], accent: "cobalt" });
  const motor = buildMotor();
  stage.registerPart("motor", motor.group, { anchor: [1.4, 0.1, 0.5], accent: "orange" });

  // Suspension: springs above, dampers below
  const susp = new THREE.Group();
  for (const [x, z] of [[-0.7, -1.12], [1.12, -1.05], [1.12, 1.05]]) {
    const sp = spring({ r: 0.05, length: 0.42, turns: 9, axis: "y", tone: "clayDark" });
    sp.position.set(x, 0.58, z);
    susp.add(sp);
    susp.add(strut({ from: [x, 0.78, z], to: [x, 0.93, z], r: 0.016, tone: "graphite" }));
    susp.add(strut({ from: [x, 0.38, z], to: [x, 0.16, z * 0.96], r: 0.016, tone: "graphite" }));
  }
  for (const [x, z] of [[-0.85, 1], [1.05, 1], [0.1, -1]]) {
    susp.add(strut({ from: [x, -1.82, z * 1.08], to: [x, -1.55, z * 0.93], r: 0.05, tone: "clayDark" }));
    susp.add(strut({ from: [x, -1.6, z * 0.96], to: [x, -1.22, z * 0.76], r: 0.026, tone: "clayLight" }));
  }
  stage.registerPart("suspension", susp, { anchor: [1.12, 0.58, 1.05], accent: "gold" });

  // Drain pump and hose
  const pumpG = new THREE.Group();
  const body = latheX([[0, -0.2], [0.1, -0.2], [0.13, -0.17], [0.13, 0.02], [0.09, 0.05], [0.09, 0.2], [0, 0.2]], createSurfaceMaterial("clayDark"), 34);
  body.position.set(-1.12, -1.66, 0.62);
  pumpG.add(body);
  const hoseMat = createSurfaceMaterial("graphite", { tintHex: 0x5b5f66, lockColor: true, roughness: 0.8 });
  pumpG.add(tube([[-0.35, -1.55, 0.05], [-0.55, -1.68, 0.3], [-0.9, -1.68, 0.55], [-1.05, -1.66, 0.62]], 0.055, hoseMat));
  pumpG.add(tube([[-1.12, -1.6, 0.72], [-0.95, -1.7, 1.05], [0, -1.72, 1.18], [1.1, -1.7, 1.18], [1.45, -1.3, 1.12], [1.62, -0.9, 1.05], [1.78, -0.9, 1.05]], 0.042, hoseMat, 120));
  stage.registerPart("pump", pumpG, { anchor: [-1.12, -1.55, 0.74], accent: "cobalt" });

  /* ---- Drying module above the tub ---- */
  // Lint filter: mesh screen in a pull-out frame, reached from the top
  const filter = new THREE.Group();
  const frame = [[0, 0.62, 0.05, 1.1], [0, 0.0, 0.05, 1.1]];
  for (const [, y, t, w] of frame) { const b = boxPlate({ w: 0.07, h: t, d: w, tone: "clayDark" }); b.position.y = y; filter.add(b); }
  for (const z of [-0.54, 0, 0.54]) { const b = boxPlate({ w: 0.07, h: 0.62, d: 0.035, tone: "clayDark" }); b.position.set(0, 0.31, z); filter.add(b); }
  const screen = boxPlate({ w: 0.012, h: 0.6, d: 1.06, tone: "clayLight", finish: "hexMesh", repeat: [10, 10] });
  screen.position.y = 0.31;
  filter.add(screen);
  const tab = boxPlate({ w: 0.2, h: 0.07, d: 0.5, tone: "graphite" });
  tab.position.y = 0.69;
  filter.add(tab);
  filter.position.set(-1.1, 1.02, -0.25);
  stage.registerPart("filter", filter, { anchor: [0, 0.72, 0.1], accent: "gold" });

  stage.registerPart("evaporator", buildCoil(-0.62, 0.42, 3), { anchor: [-0.62, 1.64, -0.1], accent: "cobalt" });
  stage.registerPart("condenser", buildCoil(0.2, 0.54, 4), { anchor: [0.2, 1.64, -0.1], accent: "ember" });
  stage.registerPart("compressor", buildCompressor(), { anchor: [0, 0.72, 0], accent: "orange" });

  const fanG = new THREE.Group();
  fanG.add(cutawayCylinder({ x0: 0.82, length: 0.24, rOuter: 0.37, rInner: 0.335, openDeg: 110, startDeg: 100, tone: "clayMid" }));
  const rotor = bladeRing({ x: 0, rHub: 0.1, rTip: 0.32, blades: 9, chord: 0.17, thick: 0.02, twistDeg: 18, pitchDeg: 34, hubLength: 0.16, tone: "clayLight", hubTone: "graphite" });
  rotor.position.x = 0.94;
  fanG.add(rotor);
  fanG.position.set(0, 1.32, -0.35);
  stage.registerPart("fan", fanG, { anchor: [0.94, 0.38, 0], accent: "orange" });

  // Ducts and tray: undisclosed, drawn translucent
  const duct = new THREE.Group();
  const tray = boxPlate({ w: 2.2, h: 0.035, d: 1.3, tone: "clayMid" });
  tray.position.set(-0.1, 0.97, -0.25);
  duct.add(tray);
  const wall = boxPlate({ w: 2.2, h: 0.68, d: 0.025, tone: "clayLight" });
  wall.position.set(-0.1, 1.31, -0.92);
  duct.add(wall);
  duct.add(pipe({ points: [[-0.95, 0.72, -0.25], [-1.16, 0.84, -0.25], [-1.28, 1.02, -0.25], [-1.24, 1.24, -0.25]], r: 0.19, tone: "clayLight", flanges: false }));
  duct.add(pipe({ points: [[1.06, 1.32, -0.35], [1.36, 1.2, -0.35], [1.42, 0.85, -0.3], [1.34, 0.55, -0.25], [1.14, 0.42, -0.2]], r: 0.2, tone: "clayLight", flanges: false }));
  stage.registerPart("duct", duct, { anchor: [1.42, 0.85, -0.15], accent: "ember", inferred: true });

  // Refrigerant circuit
  const LINES = {
    hot: [[0.98, 1.62, 0.92], [0.9, 1.82, 0.88], [0.62, 1.8, 0.66], [0.42, 1.62, 0.5], [0.4, 1.5, 0.36]],
    liquid: [[0.02, 1.1, 0.36], [-0.02, 1.08, 0.54], [-0.14, 1.08, 0.6], [-0.3, 1.09, 0.56], [-0.47, 1.12, 0.36]],
    cold: [[-0.77, 1.5, 0.36], [-0.76, 1.52, 0.6], [-0.45, 1.42, 0.86], [0.1, 1.24, 1.0], [0.42, 1.5, 1.0], [0.58, 1.6, 0.98], [0.62, 1.44, 0.98]],
    suction: [[0.62, 1.1, 0.98], [0.66, 1.02, 1.0], [0.76, 1.03, 0.98]],
  };
  const loop = new THREE.Group();
  const cm = copperMat();
  for (const pts of Object.values(LINES)) loop.add(tube(pts, 0.027, cm, 70));
  const valve = mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 24), createSurfaceMaterial("clayDark", { metalness: 0.4 }), 30);
  valve.position.set(-0.14, 1.12, 0.6);
  loop.add(valve);
  const near = (pts) => [pts, pts.map(([x, y, z]) => [x, y + 0.008, z + 0.012])];
  const rf = [
    flowRibbon({ curves: near(LINES.hot), radius: 0.06, color: "ember", particleCount: 14, opacity: 0.55, speed: 0.5 }),
    flowRibbon({ curves: near(LINES.liquid), radius: 0.055, color: "gold", particleCount: 10, opacity: 0.55, speed: 0.6 }),
    flowRibbon({ curves: near(LINES.cold), radius: 0.06, color: "cobalt", particleCount: 18, opacity: 0.55, speed: 0.36 }),
  ];
  for (const r of rf) loop.add(r.group);
  stage.registerPart("refrigerant", loop, { anchor: [-0.14, 1.2, 0.62], accent: "gold" });

  // Closed air loop
  const zs = [-0.62, -0.4, -0.15, 0.1];
  const air = new THREE.Group();
  const ribbons = [
    // Hot dry air enters at the rear, crosses the laundry and leaves humid at the front
    flowRibbon({
      curves: zs.map((z, i) => [
        [1.0, 0.3 - i * 0.06, 0.0 + z * 0.4], [0.62, -0.02 - i * 0.14, 0.62 + z * 0.3], [0.0, -0.28 + i * 0.13, 1.0 + z * 0.1],
        [-0.55, 0.02 + i * 0.09, 0.92 + z * 0.2], [-0.9, 0.46, 0.35 + z * 0.4], [-1.06, 0.8, -0.1 + z * 0.3],
        [-1.32, 1.05, -0.25 + z * 0.3], [-1.24, 1.3, -0.2 + z * 0.8], [-0.86, 1.36 + (i - 1.5) * 0.11, z],
      ]),
      radius: 0.09, color: "gold", colorStops: { start: "ember", mid: "gold", end: "gold", midAt: 0.42 }, particleCount: 44, opacity: 0.5, speed: 0.34,
    }),
    // Chilled in the evaporator
    flowRibbon({ curves: zs.map((z, i) => [[-0.5, 1.4 + (i - 1.5) * 0.11, z], [-0.3, 1.42 + (i - 1.5) * 0.11, z], [-0.05, 1.4 + (i - 1.5) * 0.11, z]]), radius: 0.1, color: "cobalt", particleCount: 14, opacity: 0.6, speed: 0.6 }),
    // Reheated in the condenser and blown back
    flowRibbon({ curves: zs.map((z, i) => [[0.36, 1.4 + (i - 1.5) * 0.1, z], [0.62, 1.37, z * 0.7 - 0.1], [0.94, 1.32, -0.35 + (i - 1.5) * 0.08], [1.34, 1.22, -0.35], [1.43, 0.85, -0.3], [1.32, 0.55, -0.25], [1.0, 0.33, -0.1]]), radius: 0.08, color: "ember", particleCount: 24, opacity: 0.5, speed: 0.44 }),
  ];
  for (const r of ribbons) air.add(r.group);
  stage.registerPart("air", air, { anchor: [-0.2, -0.05, 0.4], accent: "gold" });

  // Condensate: drips off the evaporator, then runs down to the pump
  const cond = new THREE.Group();
  const condTube = [[-0.62, 0.95, 0.38], [-0.68, 0.9, 0.75], [-1.05, 0.8, 1.12], [-1.34, 0.4, 1.2], [-1.36, -0.6, 1.2], [-1.32, -1.4, 1.0], [-1.18, -1.6, 0.74]];
  const clear = createSurfaceMaterial("clayLight", { glass: true, tintHex: 0x9cc3ee, opacity: 0.45 });
  const ct = tube(condTube, 0.034, clear, 110);
  ct.userData.isGlass = true;
  cond.add(ct);
  const condFlow = flowRibbon({ curves: near(condTube), radius: 0.022, color: "cobalt", particleCount: 26, opacity: 0.4, speed: 0.3 });
  cond.add(condFlow.group);
  const NB = 26;
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.021, 10, 8), createSurfaceMaterial("clayLight", { tintHex: 0x3f86e0, lockColor: true, roughness: 0.15 }), NB);
  beads.frustumCulled = false;
  cond.add(beads);
  stage.registerPart("condensate", cond, { anchor: [-1.34, 0.4, 1.2], accent: "cobalt" });

  /* ---- Animation ---- */
  const o = new THREE.Object3D();
  const p = new THREE.Vector3();
  let t = 0, rot = 0;
  // Drum turns so the near wall rises, matching the lifted laundry
  const LIFT_FROM = (-100 * Math.PI) / 180, LIFT_TO = (62 * Math.PI) / 180;

  function tumblePos(it, high) {
    const u = (it.u + t * (high ? 0.42 : 0.26)) % 1;
    const top = high ? LIFT_TO : LIFT_TO * 0.1;
    if (u < 0.62) {
      const a = LIFT_FROM + (u / 0.62) * (top - LIFT_FROM);
      return p.set(it.x, Math.sin(a) * 0.76, Math.cos(a) * 0.76);
    }
    const q = (u - 0.62) / 0.38;
    const y0 = Math.sin(top) * 0.76, z0 = Math.cos(top) * 0.76;
    const y1 = Math.sin(LIFT_FROM) * 0.76, z1 = Math.cos(LIFT_FROM) * 0.76;
    return p.set(it.x, y0 + (y1 - y0) * q * q, z0 + (z1 - z0) * q);
  }

  return {
    engineKind: "A",
    getRegisteredIds: () => stage.getRegisteredIds(),
    getCameraPresets: () => stage.getCameraPresets(),
    setFocus: (ids, accents) => stage.setFocus(ids ?? null, accents || undefined),
    setReveal: (ids) => stage.setReveal(ids ?? null),
    setCamera: (preset, zoom) => stage.goToCamera(preset || "hero", zoom),
    resetCamera: () => stage.resetCamera(),
    setTheme: (theme) => stage.setTheme(theme === "dark" ? "dark" : "light"),
    resize: () => stage.resize(),
    getCalloutPos: (id) => stage.projectAnchor(id),
    getSubjectBounds: () => stage.getSubjectBounds?.() ?? null,
    update(dt, sim = {}) {
      const s = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 0.1)) : 0.016;
      t += s;
      const phase = sim.phase ?? "dry";
      const wash = phase === "wash", spinning = phase === "spin", dry = phase === "dry";
      const rpm = Number(sim.spinRpm ?? 1300), comp = Number(sim.compressorPct ?? 70) / 100;
      const wetness = Number(sim.moisturePct ?? 50) / 100;

      // Visual drum speed. A true 1300 RPM would alias on screen.
      const omega = spinning ? 3.5 + 7.5 * (rpm / 1300) : wash ? 1.5 : 2.5;
      rot += omega * s;
      drum.spin.rotation.x = -rot;
      motor.rotor.rotation.x = -rot;
      drum.placeHoles(rot);

      const ease = s > 0 ? 1 - Math.exp(-s * 6) : 1;
      const load = Number(sim.loadLb ?? 10);
      laundry.items.forEach((it, i) => {
        it.m.visible = i < load;
        if (spinning) {
          // Pinned to the wall and carried around
          const a = it.a * (16 / Math.max(load, 1)) + rot;
          p.set(it.x, Math.sin(a) * 0.9, Math.cos(a) * 0.9);
          it.m.position.copy(p);
          it.m.rotation.set(Math.PI / 2 - a, 0, 0);
          it.m.scale.set(1.2, 0.55, 1.2);
        } else {
          tumblePos(it, dry);
          const jump = it.m.position.distanceToSquared(p) > 0.5;
          if (s === 0 || jump) it.m.position.copy(p);
          else it.m.position.lerp(p, Math.max(ease, 0.35));
          it.m.rotation.set(t * 1.3 + i, i * 1.7, t * 0.5 + i * 0.6);
          it.m.scale.setScalar(dry ? 1.04 : 0.94);
        }
      });

      water.pool.visible = wash;
      water.pool.rotation.x = Math.sin(t * 2.1) * 0.035;
      water.dropGroup.visible = spinning;
      if (spinning) {
        const amount = Math.round(water.N * (0.35 + 0.65 * (Number(sim.gForce ?? 500) / 529)));
        for (let i = 0; i < water.N; i++) {
          const life = (i * 0.618034 + t * (0.9 + (i % 5) * 0.12)) % 1;
          const a0 = i * 2.39996 + Math.floor(i * 0.618034 + t) * 0.7;
          const a = a0 + life * 0.55;
          const r = 0.98 + life * 0.2;
          o.position.set(-1.05 + ((i * 0.7548) % 1) * 2.0, Math.sin(a) * r, Math.cos(a) * r);
          o.rotation.set(-a, 0, 0);
          o.scale.set(0.8, 0.8, 2.4).multiplyScalar(i < amount ? 1 - life * 0.45 : 0);
          o.updateMatrix();
          water.drops.setMatrixAt(i, o.matrix);
        }
        water.drops.instanceMatrix.needsUpdate = true;
      }

      // Drying module runs only while drying
      air.visible = true;
      for (const r of ribbons) { r.group.visible = dry; r.update(s, { speedScale: 0.6 + 0.8 * comp, opacityScale: dry ? 1 : 0 }); }
      for (const r of rf) { r.group.visible = dry; r.update(s, { speedScale: 0.4 + 1.1 * comp, opacityScale: dry ? 1 : 0 }); }
      condFlow.group.visible = dry;
      condFlow.update(s, { speedScale: 0.5 + comp, opacityScale: dry ? 0.6 + wetness * 0.7 : 0 });
      beads.visible = dry;
      if (dry) {
        rotor.rotation.x += s * (4 + 7 * comp);
        for (let i = 0; i < NB; i++) {
          const u = (i * 0.618034 + t * (0.35 + 0.55 * comp)) % 1;
          o.position.set(-0.81 + ((i * 0.7548) % 1) * 0.38, 1.6 - 0.6 * u * u, 0.36 + ((i * 0.5698) % 1) * 0.03);
          o.rotation.set(0, 0, 0);
          o.scale.set(0.8, 1.25, 0.8).multiplyScalar(0.5 + 0.7 * u);
          o.updateMatrix();
          beads.setMatrixAt(i, o.matrix);
        }
        beads.instanceMatrix.needsUpdate = true;
      }
      stage.render(s);
    },
  };
}

globalThis.STUDIO_SCENE = { mount };
