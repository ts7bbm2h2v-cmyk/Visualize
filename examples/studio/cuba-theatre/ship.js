// Illustrative model of an Expeditionary Sea Base (ESB). Published size: 239 m long, about 50 m beam. Built in metres, bow towards +x.
import * as THREE from 'three';
export function buildShip() {
  const g = new THREE.Group(), mat = (c, r = .75, m = .1) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const pc = document.createElement('canvas'); pc.width = pc.height = 512; { const x = pc.getContext('2d'); x.fillStyle = '#e9ecee'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${Math.random() < .55 ? '40,46,50' : '255,255,255'},${Math.random() * .05})`; x.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 60, 1 + Math.random() * 22); } x.strokeStyle = 'rgba(30,36,40,.20)'; for (let y = 0; y < 512; y += 64) { x.beginPath(); x.moveTo(0, y); x.lineTo(512, y); x.stroke(); for (let k = 0; k < 6; k++) { const a = (k + (y / 64 % 2) / 2) * 85; x.beginPath(); x.moveTo(a, y); x.lineTo(a, y + 64); x.stroke(); } } for (let i = 0; i < 70; i++) { const a = Math.random() * 512, y = Math.random() * 400, h = 20 + Math.random() * 90, g2 = x.createLinearGradient(0, y, 0, y + h); g2.addColorStop(0, 'rgba(96,66,48,.22)'); g2.addColorStop(1, 'rgba(96,66,48,0)'); x.fillStyle = g2; x.fillRect(a, y, 1.5, h); } }
  const plate = new THREE.CanvasTexture(pc); plate.colorSpace = THREE.SRGBColorSpace; plate.wrapS = plate.wrapT = THREE.RepeatWrapping; plate.anisotropy = 8;
  const grey = mat(0x7d868c), grey2 = mat(0x6a7379), dark = mat(0x2b3034, .9), boot = mat(0x4a201d, .9), glass = mat(0x0d1820, .25, .5), white = mat(0xb9c0c4), hullM = grey.clone(); for (const m of [grey, grey2]) m.map = plate; hullM.map = plate.clone(); hullM.map.repeat.set(.012, .06); const spare = mat(0x59646a), deck = mat(0x3a4146, .95);
  const add = (geo, m, x = 0, y = 0, z = 0, p = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); p.add(o); return o; };
  const box = (l, h, w, m, x, y, z = 0, p) => add(new THREE.BoxGeometry(l, h, w), m, x, y + h / 2, z, p);
  const hull = (scale, y0, h, m) => { const s = new THREE.Shape(), b = 25 * scale; s.moveTo(-119, -b * .86); s.lineTo(-104, -b); s.lineTo(70, -b); s.bezierCurveTo(98, -b, 114, -b * .42, 119.5, 0); s.bezierCurveTo(114, b * .42, 98, b, 70, b); s.lineTo(-104, b); s.lineTo(-119, b * .86); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 20 }); e.rotateX(-Math.PI / 2); return add(e, m, 0, y0, 0); };
  hull(.97, -3, 4.2, boot); hull(.985, 1.1, 8.4, hullM); hull(1, 9.5, 1.5, grey2);
  // bow: raised forecastle and forward house with hangar face aft
  { const s = new THREE.Shape(); s.moveTo(58, -25); s.lineTo(70, -25); s.bezierCurveTo(98, -25, 114, -10, 119.5, 0); s.bezierCurveTo(114, 10, 98, 25, 70, 25); s.lineTo(58, 25); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: 5, bevelEnabled: false, curveSegments: 20 }); e.rotateX(-Math.PI / 2); add(e, hullM, 0, 11, 0); }
  box(34, 15, 44, grey, 66, 16); box(24, 7, 40, grey, 66, 31); box(16, 4, 30, grey2, 67, 38); box(33, 1.4, 44.2, glass, 66.4, 25.6); box(23.6, 1.3, 40.3, glass, 66.2, 34);
  box(.6, 11, 17, dark, 48.8, 27, -10.5); box(.6, 11, 17, dark, 48.8, 27, 10.5);
  // flight deck on pillars over the open mission deck
  box(101, 2.2, 48, deck, -1.5, 24.8); box(101.6, .9, 48.8, white, -1.5, 25.0);
  for (let x = -48; x <= 45; x += 15.5) for (const z of [-22, 22]) box(2.2, 14, 2.2, grey2, x, 11, z);
  for (let x = -40; x <= 40; x += 16) box(1.2, 1.2, 46, grey2, x, 23.4);
  box(20, 4.6, 7, white, -28, 11, -9); box(20, 4.6, 7, grey2, -5, 11, 8); box(9, 3, 5, dark, 18, 11, -8); box(13, 2.4, 3.6, dark, 20, 11, 11);
  // aft house, bridge, funnel, masts
  box(29, 20, 40, grey, -88, 11); box(24, 9, 36, grey, -88, 31); box(15, 5, 48, grey, -80, 40); box(15.4, 1.7, 48.4, glass, -79.9, 42.2); box(11, 14, 12, grey2, -103, 31, 6); box(7, 3, 8, dark, -103, 45, 6);
  for (let y = 15; y < 38; y += 4.6) box(.4, 1, 34, glass, -73.3, y);
  const mast = (x, y, h) => { add(new THREE.CylinderGeometry(.5, 1.2, h, 8), grey2, x, y + h / 2, 0); box(1, .6, 13, grey2, x, y + h * .62); box(4, .8, .8, white, x, y + h * .82); }; mast(-84, 45, 22); mast(66, 42, 17);
  add(new THREE.SphereGeometry(3.2, 20, 14), white, -92, 47.5, -10); add(new THREE.SphereGeometry(2.4, 20, 14), white, 60, 44, 9);
  // crane on the mission deck
  box(4, 17, 4, grey2, -61, 11, 19); { const b = box(34, 1.6, 1.8, grey2, -46, 28.5, 19); b.rotation.z = .12; }
  // boats, containers, rails, vents
  for (const z of [-20.5, 20.5]) { for (const x of [-70, -58]) { const b = add(new THREE.CapsuleGeometry(1.3, 7, 4, 10), spare, x + 3, 21, z); b.rotation.z = Math.PI / 2; } for (let x = -98; x < 100; x += 3.2) if (x < -50 || x > 84) box(.14, 1.2, .14, white, x, 11 + (x > 58 ? 5 : 0), Math.sign(z) * (x > 84 ? Math.max(2, 24 - (x - 80) * .95) : 24.4)); }
  for (let i = 0; i < 7; i++) box(6.1, 2.6, 2.45, i % 3 ? spare : white, -36 + i * 9.4, 11, 17.5); box(5, 2.4, 5, dark, 58, 38, -12); box(3.4, 2, 3.4, grey2, 74, 38, 11); box(6, 2, 4, grey2, -74, 45, 13); box(8, 2.2, 3, spare, 88, 16, 0); for (const z of [-7, 7]) { add(new THREE.CylinderGeometry(1, 1, 2, 12), dark, 98, 17, z * .8); }
  for (let y = 18; y < 31; y += 4.3) for (let z = -17; z <= 17; z += 3.4) box(.3, .9, .9, glass, -102.6, y, z);
  // deck markings
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const x = cv.getContext('2d'); x.fillStyle = '#363d42'; x.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},.035)`; x.fillRect(Math.random() * 1024, Math.random() * 512, 6, 3); }
  x.strokeStyle = '#d6dadb'; x.lineWidth = 4; x.strokeRect(14, 14, 996, 484); x.lineWidth = 3; x.setLineDash([22, 14]); x.beginPath(); x.moveTo(14, 256); x.lineTo(1010, 256); x.stroke(); x.setLineDash([]);
  const spots = [[250, 132], [250, 380], [690, 132], [690, 380]]; for (const [a, b] of spots) { x.beginPath(); x.arc(a, b, 82, 0, 7); x.stroke(); x.beginPath(); x.moveTo(a - 104, b); x.lineTo(a + 104, b); x.stroke(); }
  x.save(); x.translate(940, 256); x.rotate(Math.PI / 2); x.fillStyle = '#d6dadb'; x.font = '700 86px Arial'; x.textAlign = 'center'; x.fillText('4', 0, 30); x.restore();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const top = add(new THREE.PlaneGeometry(101, 48), new THREE.MeshStandardMaterial({ map: t, roughness: .95 }), -1.5, 27.06); top.rotation.x = -Math.PI / 2;
  // four generic medium helicopters, rotors folded aft
  const heli = (px, pz, yaw) => { const h = new THREE.Group(), m = mat(0x262b2c, .85); const f = add(new THREE.CapsuleGeometry(1.25, 6.4, 6, 14), m, 1.5, 1.9, 0, h); f.rotation.z = Math.PI / 2; f.scale.set(1.05, 1, 1); add(new THREE.SphereGeometry(1.12, 14, 10), glass, 5.2, 2.15, 0, h).scale.set(1.15, .85, .98); const b = add(new THREE.CylinderGeometry(.75, .32, 8.6, 10), m, -5.4, 2.4, 0, h); b.rotation.z = Math.PI / 2 + .05; box(1.6, 3.2, .3, m, -9.5, 2.2, 0, h).rotation.z = -.35; box(1.1, .16, 4.2, m, -9, 2.4, 0, h); box(4.4, .95, 1.8, m, .6, 3, 0, h); add(new THREE.CylinderGeometry(.22, .3, .9, 8), m, .9, 4.3, 0, h); for (const a of [-.16, -.055, .055, .16]) { const r = box(8, .09, .46, m, 0, 0, 0, h); r.position.set(.9 - Math.cos(a) * 4, 4.65, Math.sin(a) * 4); r.rotation.y = a; } for (const z of [-1.3, 1.3]) add(new THREE.CylinderGeometry(.42, .42, .3, 12), dark, 3.4, .42, z, h).rotation.x = Math.PI / 2; h.position.set(px, 27.1, pz); h.rotation.y = yaw; g.add(h); };
  for (const [a, b] of spots) heli((a / 1024 - .5) * 101 - 1.5 + 2, (b / 512 - .5) * 48, .12);
  g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  // wake
  const W = new THREE.Mesh(new THREE.PlaneGeometry(1500, 330, 1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u; uniform float uT; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ float x=1.-u.x, y=(u.y-.5)*330., X=x*1500.; vec2 p=vec2(X-uT*7.,y); float f=n(p*.09)*.45+n(p*.28)*.33+n(p*.8)*.22; float w=22.+X*.05; float core=smoothstep(w,w*.35,abs(y))*smoothstep(226.,270.,X)*exp(-(X-240.)/520.); float arm=smoothstep(9.+X*.008,0.,abs(abs(y)-25.-max(X-30.,0.)*.085))*exp(-X/600.)*smoothstep(0.,26.,X); float side=smoothstep(7.,0.,abs(abs(y)-26.))*smoothstep(262.,205.,X)*smoothstep(0.,30.,X)*.7; float a=(core*.85+arm*.55+side)*smoothstep(.28,.72,f)*smoothstep(1.,.8,x); gl_FragColor=vec4(vec3(.78,.86,.90),a*.85); }` }));
  W.rotation.x = -Math.PI / 2; W.position.set(119.5 - 750 + 4, .6, 0); W.renderOrder = 2; g.add(W); g.userData.wake = W;
  return g;
}
