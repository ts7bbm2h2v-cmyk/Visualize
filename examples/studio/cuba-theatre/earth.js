// Geography -> scene. Units are kilometres; origin is a point on the sea surface near Cuba (x east, y up, z south).
import * as THREE from 'three';
export const R = 6371.0088, O = [-78.5, 22], RAD = Math.PI / 180;
const s0 = Math.sin(O[1] * RAD), c0 = Math.cos(O[1] * RAD);
export const CENTER = new THREE.Vector3(0, -R, 0), POLE = new THREE.Vector3(0, s0, -c0);
export function upAt(lon, lat, o = new THREE.Vector3()) {
  const l = (lon - O[0]) * RAD, p = lat * RAD, cp = Math.cos(p), a = cp * Math.cos(l), b = Math.sin(p);
  return o.set(cp * Math.sin(l), a * c0 + b * s0, -(b * c0 - a * s0));
}
export function ll(lon, lat, h = 0, o = new THREE.Vector3()) {
  upAt(lon, lat, o); const x = o.x, y = o.y, z = o.z, r = R + h;
  // y - 1 written to keep precision near the origin
  return o.set(r * x, R * (y - 1) + h * y, r * z);
}
export function toLL(v) {
  const x = v.x, y = v.y + R, z = v.z, r = Math.hypot(x, y, z), X = x / r, Y = y / r, N = -z / r;
  const sp = Y * s0 + N * c0, a = Y * c0 - N * s0;
  return [O[0] + Math.atan2(X, a) / RAD, Math.asin(Math.max(-1, Math.min(1, sp))) / RAD, r - R];
}
export function frame(lon, lat) { const up = upAt(lon, lat), east = new THREE.Vector3().crossVectors(POLE, up).normalize(), north = new THREE.Vector3().crossVectors(up, east); return { up, east, north }; }
export function dist(a, b) { const [x, y, u, v] = [a[0] * RAD, a[1] * RAD, b[0] * RAD, b[1] * RAD]; return 2 * R * Math.asin(Math.sqrt(Math.sin((v - y) / 2) ** 2 + Math.cos(y) * Math.cos(v) * Math.sin((u - x) / 2) ** 2)); }
export function dest(p, brg, km) { const d = km / R, b = brg * RAD, y = p[1] * RAD, la = Math.asin(Math.sin(y) * Math.cos(d) + Math.cos(y) * Math.sin(d) * Math.cos(b)); return [p[0] + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(y), Math.cos(d) - Math.sin(y) * Math.sin(la)) / RAD, la / RAD]; }
export function greatCircle(a, b, n = 64) { const A = upAt(...a), B = upAt(...b), w = A.angleTo(B), o = []; for (let i = 0; i <= n; i++) { const t = i / n, v = A.clone().multiplyScalar(Math.sin((1 - t) * w) / Math.sin(w)).addScaledVector(B, Math.sin(t * w) / Math.sin(w)); o.push({ v, t, w }); } return o; }

export const BOX = [-89, 16, -70, 31];           // region sheet
export const DETAIL = { inc: [-77.85, 20.75, -75.85, 22], hav: [-83.2, 22.5, -81.2, 23.5], gtm: [-76.4, 19.7, -74.4, 20.7], key: [-82.4, 24.3, -80.001, 26] };
export const NEAR = [-77, 21.2, -76.5, 21.5];
export const SUN = (() => { const a = 322 * RAD, e = 38 * RAD; return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); })();

export const U = {
  uT: { value: 0 }, uSun: { value: SUN }, uPole: { value: POLE }, uExag: { value: 5 }, uDrain: { value: 0 }, uGlobal: { value: 0 }, uGrid: { value: 0 }, uZone: { value: 1 }, uDist: { value: 2000 },
  tCol: { value: null }, tAux: { value: null }, tH: { value: null }, tZone: { value: null }, tN: { value: null },
  tA: { value: null }, tAx: { value: null }, tAh: { value: null }, uAbox: { value: new THREE.Vector4(0, 0, 1, 1) }, uA: { value: 0 },
  tB: { value: null }, uBbox: { value: new THREE.Vector4(...NEAR) }, uB: { value: 0 },
  tG: { value: null }, tGl: { value: null },
};
const LIGHT = /* glsl */`
uniform vec3 uSun,uPole; uniform float uT,uGlobal,uDist; uniform sampler2D tN;
const float R=6371.0088;
vec3 haze(vec3 c, vec3 wp, vec3 up, vec3 v, float d){
  float mu=max(dot(up,v),0.); float path=min(9./(mu+.035),d); float a=(1.-exp(-path/150.))*mix(1.,.55,uGlobal);
  float s=pow(max(dot(-v,uSun),0.),3.); vec3 air=mix(vec3(.20,.33,.50),vec3(.46,.50,.52),s*.6);
  return mix(c,air,a*.92);
}
vec3 water(vec3 c, vec3 wp, vec3 up, vec3 e, vec3 n, vec3 v, float d){
  vec2 p=wp.xz; vec3 a=texture2D(tN,p/1.9+uT*vec2(.0045,.0027)).xyz-.5, b=texture2D(tN,p/7.3-uT*vec2(.0011,.0016)).xyz-.5, k=texture2D(tN,mat2(.8,-.6,.6,.8)*p/.37+uT*vec2(.02,-.013)).xyz-.5, m=texture2D(tN,mat2(.28,.96,-.96,.28)*p/.083+uT*vec2(-.045,.06)).xyz-.5, g=texture2D(tN,p/190.).xyz-.5;
  float near=1.-smoothstep(2.,60.,d);
  vec2 w=(a.xy*.5+b.xy*.35)*mix(.10,.17,near)+k.xy*.26*(1.-smoothstep(.4,9.,d))+m.xy*.34*(1.-smoothstep(.15,2.2,d))+g.xy*.035;
  vec3 N=normalize(up+e*w.x+n*w.y); vec3 h=normalize(uSun+v); float nh=max(dot(N,h),0.), nv=max(dot(N,v),0.);
  float F=.02+.98*pow(1.-nv,5.);
  vec3 sky=mix(vec3(.20,.33,.47),vec3(.05,.10,.18),smoothstep(0.,.6,dot(reflect(-v,N),up)));
  float lit=.80+.35*max(dot(N,uSun),0.);
  c=c*lit*(1.+(a.z+b.z)*.12*near); c=mix(c,sky,F*.62);
  c+=vec3(1.,.93,.80)*(pow(nh,520.)*.9*near+pow(nh,90.)*.16+pow(nh,16.)*.055*(1.+g.x*1.6));
  return c;
}
vec3 finish(vec3 c){ c=max(c,0.); c=c*(1.+c*.12); return pow(c,vec3(1.03)); }
`;
const regionVS = /* glsl */`
attribute vec3 aUp; attribute float aSkirt;
uniform sampler2D tH,tAh; uniform vec4 uAbox; uniform float uA,uExag,uDrain;
varying vec2 vUv; varying vec3 vUp,vW; varying float vH;
void main(){ vUv=uv; vUp=aUp; vec2 ll=vec2(-89.+uv.x*19.,16.+uv.y*15.);
  float h=texture2D(tH,uv).r; vec2 q=(ll-uAbox.xy)/(uAbox.zw-uAbox.xy); vec2 f=smoothstep(vec2(0.),vec2(.05),q)*smoothstep(vec2(0.),vec2(.05),1.-q);
  if(uA>0.) h=mix(h,texture2D(tAh,q).r,f.x*f.y*uA);
  vH=h; vec2 b=smoothstep(vec2(0.),vec2(.06),uv)*smoothstep(vec2(0.),vec2(.06),1.-uv);
  float y=(max(h,0.)+min(h,0.)*uDrain*b.x*b.y*.72)*uExag*.001;
  vec3 p=position+aUp*(y-aSkirt*(2.+30.*uDrain)); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const regionFS = /* glsl */`
precision highp float; varying vec2 vUv; varying vec3 vUp,vW; varying float vH;
uniform sampler2D tCol,tAux,tZone,tA,tAx,tB; uniform vec4 uAbox,uBbox; uniform float uA,uB,uDrain,uGrid,uZone,uExag;
${LIGHT}
vec2 dec(vec2 r){ vec2 s=(r-.5)*2.; return sign(s)*s*s; }
float line(float x,float w){ float f=abs(fract(x-.5)-.5)/fwidth(x); return 1.-smoothstep(w-.5,w+.7,f); }
vec3 sea(float d){ float t=sqrt(clamp(d,0.,7000.)/7000.); vec3 a=mix(vec3(.13,.35,.40),vec3(.06,.23,.35),smoothstep(0.,.22,t)); a=mix(a,vec3(.035,.14,.27),smoothstep(.18,.55,t)); return mix(a,vec3(.012,.045,.12),smoothstep(.5,1.,t)); }
void main(){
  vec2 ll=vec2(-89.+vUv.x*19.,16.+vUv.y*15.); vec3 c=texture2D(tCol,vUv).rgb, x=texture2D(tAux,vUv).rgb;
  if(uA>0.){ vec2 q=(ll-uAbox.xy)/(uAbox.zw-uAbox.xy); vec2 f=smoothstep(vec2(0.),vec2(.06),q)*smoothstep(vec2(0.),vec2(.06),1.-q); float k=f.x*f.y*uA; if(k>0.){ c=mix(c,texture2D(tA,q).rgb,k); x=mix(x,texture2D(tAx,q).rgb,k);} }
  if(uB>0.){ vec2 q=(ll-uBbox.xy)/(uBbox.zw-uBbox.xy); vec2 f=smoothstep(vec2(0.),vec2(.07),q)*smoothstep(vec2(0.),vec2(.07),1.-q); float k=f.x*f.y*uB; if(k>0.) c=mix(c,texture2D(tB,q).rgb,k); }
  vec3 up=normalize(vUp), e=normalize(cross(uPole,up)), n=cross(up,e), v=cameraPosition-vW; float d=length(v); v/=d;
  vec2 g=dec(x.rg); float land=smoothstep(.35,.65,x.b);
  vec3 N=normalize(up-(e*g.x+n*g.y)*2.6); float dl=max(dot(N,uSun),0.)/max(dot(up,uSun),.25);
  dl=mix(dl,1.,uGlobal*.8);
  vec3 L=c*(.30*vec3(.86,.95,1.12)+.74*dl*vec3(1.05,1.,.93));
  vec3 W=water(c,vW,up,e,n,v,d);
  vec2 eb=smoothstep(vec2(.004),vec2(.07),vUv)*smoothstep(vec2(.004),vec2(.07),1.-vUv); if(uDrain>0.){ vec3 M=normalize(up-(e*g.x+n*g.y)*7.); float s=max(dot(M,uSun),0.)/max(dot(up,uSun),.25); vec3 b=sea(-vH)*(.32+.78*s); float iso=line(vH/500.,.35)*smoothstep(60.,200.,-vH); b+=vec3(.10,.28,.34)*iso*.38; W=mix(W,b,uDrain*eb.x*eb.y); }
  vec3 o=mix(W,L,land);
  float z=texture2D(tZone,vUv).r*(1.-land)*uZone; o=mix(o,o*.86+vec3(.035,.17,.20),z*.62);
  o=haze(o,vW,up,v,d);
  if(uGrid>0.){ float gl=max(line(ll.x,.35),line(ll.y,.35)); o+=vec3(.22,.55,.62)*gl*.34*uGrid; }
  gl_FragColor=vec4(finish(o),1.);
}`;
const globeVS = `attribute vec3 aUp; varying vec2 vUv; varying vec3 vUp,vW; void main(){ vUv=uv; vUp=aUp; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const globeFS = /* glsl */`
precision highp float; varying vec2 vUv; varying vec3 vUp,vW; uniform sampler2D tG,tGl; ${LIGHT}
void main(){ vec2 ll=vec2(vUv.x*360.-180.,vUv.y*180.-90.); if(ll.x>-88.8&&ll.x<-70.2&&ll.y>16.2&&ll.y<30.8) discard;
  vec3 c=texture2D(tG,vUv).rgb; float land=texture2D(tGl,vUv).r; vec3 up=normalize(vUp),e=normalize(cross(uPole,up)+1e-5),n=cross(up,e),v=cameraPosition-vW; float d=length(v); v/=d;
  float dl=clamp(dot(up,uSun)/.55,0.,1.15); dl=mix(dl,.95,uGlobal*.86); vec3 L=c*(.30*vec3(.86,.95,1.12)+.74*dl*vec3(1.05,1.,.93));
  vec3 o=mix(water(c,vW,up,e,n,v,d)*mix(.35+.65*min(dl,1.),1.,.4),L,smoothstep(.3,.7,land)); gl_FragColor=vec4(finish(haze(o,vW,up,v,d)),1.); }`;

function noiseTex() { // tileable wave normals, mipmapped so distance flattens them
  const n = 256, h = new Float32Array(n * n), w = []; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) { const kx = Math.round((rnd() - .5) * 26), ky = Math.round((rnd() - .5) * 26), k = Math.hypot(kx, ky); if (k < 2) continue; w.push([kx, ky, rnd() * 6.28, 1 / Math.pow(k, 1.1)]); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0; for (const [a, b, p, m] of w) v += m * Math.sin((a * x + b * y) / n * 6.28318 + p); h[y * n + x] = v; }
  const d = new Uint8Array(n * n * 4), at = (x, y) => h[((y + n) % n) * n + (x + n) % n];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d[i] = 127.5 + 190 * (at(x + 1, y) - at(x - 1, y)); d[i + 1] = 127.5 + 190 * (at(x, y + 1) - at(x, y - 1)); d[i + 2] = 127.5 + 40 * at(x, y); d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
function chunk(w, s, n, mat) {
  const V = n + 3, P = new Float32Array(V * V * 3), UP = new Float32Array(V * V * 3), UV = new Float32Array(V * V * 2), SK = new Float32Array(V * V), a = new THREE.Vector3(), I = new Uint32Array((V - 1) * (V - 1) * 6); let k = 0;
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { const u = Math.min(Math.max(i - 1, 0), n) / n, v = Math.min(Math.max(j - 1, 0), n) / n, q = j * V + i, lon = w + u, lat = s + v; ll(lon, lat, 0, a); a.toArray(P, q * 3); upAt(lon, lat, a).toArray(UP, q * 3); UV[q * 2] = (lon - BOX[0]) / 19; UV[q * 2 + 1] = (lat - BOX[1]) / 15; SK[q] = +(i === 0 || j === 0 || i === V - 1 || j === V - 1); }
  for (let j = 0; j < V - 1; j++) for (let i = 0; i < V - 1; i++) { const q = j * V + i; I[k++] = q; I[k++] = q + 1; I[k++] = q + V; I[k++] = q + 1; I[k++] = q + V + 1; I[k++] = q + V; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aUp', new THREE.BufferAttribute(UP, 3)); g.setAttribute('uv', new THREE.BufferAttribute(UV, 2)); g.setAttribute('aSkirt', new THREE.BufferAttribute(SK, 1)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.boundingSphere.radius += 45;
  return new THREE.Mesh(g, mat);
}
export function buildEarth(hasLand, lite) {
  U.tN.value = noiseTex(); const g = new THREE.Group(), mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: regionVS, fragmentShader: regionFS });
  const hit = (lon, lat) => Object.values(DETAIL).some(b => lon + 1 > b[0] && lon < b[2] && lat + 1 > b[1] && lat < b[3]);
  for (let lat = 16; lat < 31; lat++) for (let lon = -89; lon < -70; lon++) { const l = hasLand(lon, lat); g.add(chunk(lon, lat, (l ? (hit(lon, lat) ? 128 : 56) : 24) >> +lite, mat)); }
  const S = new THREE.BufferGeometry(), nx = 288, ny = 144, P = [], UP = [], UV = [], I = [], a = new THREE.Vector3();
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const lon = -180 + i / nx * 360, lat = -90 + j / ny * 180; ll(lon, lat, 0, a); P.push(a.x, a.y, a.z); upAt(lon, lat, a); UP.push(a.x, a.y, a.z); UV.push(i / nx, j / ny); if (i < nx && j < ny) { const q = j * (nx + 1) + i; I.push(q, q + 1, q + nx + 1, q + 1, q + nx + 2, q + nx + 1); } }
  S.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); S.setAttribute('aUp', new THREE.Float32BufferAttribute(UP, 3)); S.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); S.setIndex(I);
  const globe = new THREE.Mesh(S, new THREE.ShaderMaterial({ uniforms: U, vertexShader: globeVS, fragmentShader: globeFS })); globe.frustumCulled = false; g.add(globe);
  // sky: limb glow from space, dome when low
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { uSun: U.uSun, uC: { value: CENTER } },
    vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
    fragmentShader: `precision highp float; varying vec3 vD; uniform vec3 uSun,uC; const float R=6371.0088;
      void main(){ vec3 d=normalize(vD), oc=cameraPosition-uC; float r=length(oc), a=r-R; vec3 u=oc/r; float t=-dot(oc,d); float s=pow(max(dot(d,uSun),0.),6.);
        float h=t>0.?length(oc+d*t)-R:a; h=max(h,0.); float k=mix(.5,1.,smoothstep(-.10,.10,-dot(d,u))); float g=exp(-h/11.)*.95+exp(-h/46.)*.30; float in0=exp(-a/16.);
        float el=dot(d,u); vec3 lim=mix(vec3(.26,.47,.72),vec3(.72,.70,.62),s*.6)*g*k; vec3 dome=mix(vec3(.24,.36,.50),vec3(.035,.075,.15),smoothstep(-.02,.42,el))+vec3(.5,.42,.30)*s*.35;
        vec3 c=mix(lim,dome,in0*step(0.,el+.4)); c+=vec3(.012,.018,.028); gl_FragColor=vec4(c,1.); }` }));
  sky.frustumCulled = false; sky.renderOrder = -10; g.add(sky); return g;
}
