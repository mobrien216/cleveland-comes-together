/* Cleveland Comes Together: a scroll-driven flight over real Cleveland and Cuyahoga County.

   Two map layers share one coordinate frame (meters; origin at Lake Erie level under Public Square;
   +x east, +y up, -z north):
   1. Public base layer, always on: USGS satellite imagery draped over real elevation (Terrain Tiles,
      AWS Open Data). Covers the whole county and beyond, loads fast, costs nothing per visit.
   2. Google Photorealistic 3D Tiles, when a key is set in js/config.js: real building shapes, trees and
      streets, streamed live on top. Google's terms do not allow saving these tiles, so they are never
      cached into video or images; they stream in the browser with Google's attribution on screen.

   The brand animation (gifts, the fund, the growth line, grants) is drawn on top in flat colors. */
import * as THREE from 'three';
import { TilesRenderer, WGS84_ELLIPSOID } from '3d-tiles-renderer';
import { TerrariumMeshPlugin, XYZTilesOverlay, GoogleCloudAuthPlugin, TilesFadePlugin } from '3d-tiles-renderer/plugins';
import { FUND, GIFTS, GRANTS } from './places.js';

const CFG = window.CCT_CONFIG || {};
const $ = s => document.querySelector(s);
const story = $('#story'), stage = $('#stage'), cv = $('#gl'), caps = [...document.querySelectorAll('.cap')];
const tagsEl = $('#tags'), hint = $('#hint'), nav = $('#nav'), chip = $('#loadchip'), credit = $('#credit');
const washDark = $('#washDark'), washLight = $('#washLight');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const seg = (t, a, b) => clamp((t - a) / (b - a));
const D2R = THREE.MathUtils.DEG2RAD;

/* ---------- scroll + captions ---------- */
let target = 0, cur = 0;
const total = () => Math.max(1, story.offsetHeight - innerHeight);
const readScroll = () => { target = clamp(-story.getBoundingClientRect().top / total()); };
addEventListener('scroll', readScroll, { passive: true }); readScroll(); cur = target;
if ('IntersectionObserver' in window) new IntersectionObserver(es => nav.classList.toggle('is-over-hero', es[0].isIntersecting), { rootMargin: '-76px 0px -99% 0px' }).observe(story);

const WIN = [[-1, .17], [.22, .47], [.52, .75], [.8, 2]], AT = [.03, .36, .64, .93];
const NAMES = ['Cleveland comes together', 'Generosity comes together', 'Invested to grow', 'Grants benefit Cleveland'];
caps.forEach((c, i) => {
  c.querySelector('.bars').innerHTML = NAMES.map((n, k) => `<button type="button" class="${k < i ? 'done' : k === i ? 'cur' : ''}" aria-label="Step ${k + 1}: ${n}"${k === i ? ' aria-current="step"' : ''}></button>`).join('');
  c.querySelectorAll('.bars button').forEach((b, k) => b.addEventListener('click', () => scrollTo({ top: story.offsetTop + AT[k] * total(), behavior: reduce ? 'auto' : 'smooth' })));
});
function ui(t) {
  caps.forEach((c, i) => c.classList.toggle('on', t >= WIN[i][0] && t < WIN[i][1]));
  hint.style.opacity = t > .02 ? 0 : 1;
  // Overlays: dark green while the story builds, then light as the grants go out.
  const light = ss(seg(t, .76, .86));
  washDark.style.opacity = (1 - light) * (.88 - .18 * ss(seg(t, .46, .56)) * (1 - ss(seg(t, .72, .78)))).toFixed(3);
  washLight.style.opacity = light.toFixed(3);
  cv.style.filter = `brightness(${(.8 + .28 * light).toFixed(3)}) saturate(${(.78 + .37 * light).toFixed(3)})`;
  return light;
}

/* ---------- renderer, camera, shared geo frame ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
const mobile = matchMedia('(max-width: 700px), (pointer: coarse)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
const scene = new THREE.Scene();
const DARK_SKY = new THREE.Color(0x0f3324), LIGHT_SKY = new THREE.Color(0xdcebe6);
scene.background = DARK_SKY.clone();
const camera = new THREE.PerspectiveCamera(mobile ? 52 : 42, 1, 10, 4e6);

const ORIGIN_H = 140; // ellipsoid height of Lake Erie's surface at Cleveland (174 m above sea level, geoid about -34 m)
const enu = new THREE.Matrix4();
WGS84_ELLIPSOID.getEastNorthUpFrame(FUND.lat * D2R, FUND.lon * D2R, ORIGIN_H, enu);
const FRAME = new THREE.Matrix4().makeRotationX(-Math.PI / 2).multiply(enu.clone().invert()); // ECEF -> local
const toLocal = (lat, lon, aboveLake = 0) => WGS84_ELLIPSOID.getCartographicToPosition(lat * D2R, lon * D2R, ORIGIN_H + aboveLake, new THREE.Vector3()).applyMatrix4(FRAME);
function applyFrame(group, dy = 0) {
  const m = new THREE.Matrix4().makeTranslation(0, dy, 0).multiply(FRAME);
  m.decompose(group.position, group.quaternion, group.scale);
}

/* ---------- layer 1: public satellite imagery on real terrain ---------- */
const base = new TilesRenderer();
base.registerPlugin(new TerrariumMeshPlugin({
  url: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
  maxZoom: 14,
  unlit: true,
  applyOverlayTexture: true,
  overlay: new XYZTilesOverlay({
    url: 'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}',
    levels: 17
  })
}));
base.registerPlugin(new TilesFadePlugin({ fadeDuration: 400 }));
base.errorTarget = mobile ? 3 : 1.5;
// Terrain heights are above sea level; the 3D tiles use the ellipsoid. Drop the base layer to match,
// plus a few meters so the photoreal city always draws on top where both exist.
applyFrame(base.group, -34 - (CFG.googleMapsKey ? 6 : 0));
scene.add(base.group);

/* ---------- layer 2: Google Photorealistic 3D Tiles (optional) ---------- */
let google = null;
if (CFG.googleMapsKey) {
  google = new TilesRenderer();
  google.registerPlugin(new GoogleCloudAuthPlugin({ apiToken: CFG.googleMapsKey, autoRefreshToken: true }));
  google.registerPlugin(new TilesFadePlugin({ fadeDuration: 400 }));
  google.errorTarget = mobile ? 24 : 12;
  google.addEventListener('load-error', e => console.warn('Google 3D tiles failed to load', e));
  applyFrame(google.group, 0);
  scene.add(google.group);
}
/* ---------- Lake Erie surface ----------
   Public imagery has no tiles over open water, so a water surface sits at lake level, following the
   Earth's curve. Nothing in the region lies below the lake, so it only ever shows where the lake is. */
const WATER = new THREE.Color(0x24505f);
{
  const N = 72, lat0 = 40.9, lat1 = 42.9, lon0 = -83.4, lon1 = -80.0, y = google ? -3 : .5;
  const pos = [], idx = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    const p = toLocal(lat0 + (lat1 - lat0) * i / N, lon0 + (lon1 - lon0) * j / N, y); pos.push(p.x, p.y, p.z);
    if (i && j) { const a = i * (N + 1) + j; idx.push(a - N - 2, a - 1, a, a - N - 2, a, a - N - 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const lake = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: WATER, side: THREE.DoubleSide }));
  lake.frustumCulled = false; scene.add(lake);
}
const layers = [base, google].filter(Boolean);
layers.forEach(l => { l.setCamera(camera); l.lruCache.maxSize = mobile ? 2500 : 6000; });

/* ---------- camera path (keyframes along the scroll) ---------- */
const P = toLocal(FUND.lat, FUND.lon, FUND.lift); // the fund, above Public Square
// Growth line runs to screen-right of the camera that watches it (heading 35 deg, looking NE over downtown).
const GROW_HEAD = 35 * D2R, RIGHT = new THREE.Vector3(Math.cos(GROW_HEAD), 0, Math.sin(GROW_HEAD));
const GROW_LEN = 1400, GROW_RISE = 1250;
// Aim a little left of the fund so the fund sits right of center, clear of the caption panel.
const growMid = P.clone().addScaledVector(RIGHT, -320).add(new THREE.Vector3(0, GROW_RISE * .35, 0));
// [scroll t, target, range m, heading deg (direction the camera faces, 0 = north), pitch deg below horizon]
const K = [
  [0.00, toLocal(41.425, -81.690, 0), 52000, 16, 60],
  [0.13, toLocal(41.450, -81.690, 0), 34000, 20, 52],
  [0.25, toLocal(41.455, -81.700, 0), 30000, 22, 46],
  [0.40, toLocal(41.475, -81.695, 150), 17000, 26, 38],
  [0.50, toLocal(41.4993, -81.6937, 380), 4300, 30, 20],
  [0.60, growMid, 4800, 33, 10],
  [0.74, growMid.clone().add(new THREE.Vector3(0, 80, 0)), 4500, 39, 11],
  [0.84, toLocal(41.487, -81.668, 0), 14500, 18, 46],
  [1.00, toLocal(41.487, -81.668, 0), 16500, 8, 52]
];
const cr = (p0, p1, p2, p3, u) => { const u2 = u * u, u3 = u2 * u; return .5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3); };
const camState = { tgt: new THREE.Vector3(), range: 1, head: 0, pitch: 0 };
function samplePath(t) {
  t = clamp(t);
  let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const k0 = K[Math.max(0, i - 1)], k1 = K[i], k2 = K[i + 1], k3 = K[Math.min(K.length - 1, i + 2)];
  const u = clamp((t - k1[0]) / (k2[0] - k1[0]));
  const ax = j => cr(k0[1].getComponent(j), k1[1].getComponent(j), k2[1].getComponent(j), k3[1].getComponent(j), u);
  camState.tgt.set(ax(0), ax(1), ax(2));
  camState.range = Math.exp(cr(Math.log(k0[2]), Math.log(k1[2]), Math.log(k2[2]), Math.log(k3[2]), u));
  camState.head = cr(k0[3], k1[3], k2[3], k3[3], u) * D2R;
  camState.pitch = clamp(cr(k0[4], k1[4], k2[4], k3[4], u), 5, 89) * D2R;
  return camState;
}
const fwd = new THREE.Vector3(), tmpAim = new THREE.Vector3(), fitK = { v: 1 };
function placeCamera(t, time) {
  const s = samplePath(t);
  const sway = reduce ? 0 : .6 * D2R * Math.sin(time * .15); // a slow drift so still frames feel alive
  const h = s.head + sway;
  fwd.set(Math.sin(h) * Math.cos(s.pitch), -Math.sin(s.pitch), -Math.cos(h) * Math.cos(s.pitch));
  const r = s.range * fitK.v;
  // On portrait screens the caption covers the lower half: aim nearer the camera so the action rides higher.
  if (camera.aspect < 1) { tmpAim.set(fwd.x, 0, fwd.z).normalize(); s.tgt.addScaledVector(tmpAim, -r * .22 * Math.cos(s.pitch)); }
  camera.position.copy(s.tgt).addScaledVector(fwd, -r);
  camera.up.set(0, 1, 0);
  camera.lookAt(s.tgt);
  camera.near = Math.max(5, r * .004);
  camera.far = Math.max(2e5, r * 60);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

/* ---------- brand animation: flat circles, squares and lines (no glows) ---------- */
const B = { green: 0x164430, orange: 0xEE7331, aqua: 0x19B9A9, blue: 0x1A8DA9, pink: 0xC0629A, red: 0xCB1E4B, white: 0xFFFFFF };
const PIL = { pink: B.pink, blue: B.blue, orange: B.orange, red: B.red, aqua: B.aqua };
const C = h => new THREE.Color(h);
const canvasTex = draw => { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const disc = canvasTex(g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill(); });
const ringT = canvasTex(g => { g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.stroke(); });
// Screen-sized sprites (stay the same size on screen as the camera flies)
const sprite = (map, col, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: C(col), transparent: true, depthWrite: false, depthTest: false, sizeAttenuation: false })); m.scale.set(s, s, 1); m.renderOrder = 10; return m; };
const flat = (col, extra = {}) => new THREE.MeshBasicMaterial({ color: C(col), transparent: true, depthWrite: false, depthTest: false, opacity: 0, ...extra });
// Lines keep the same width on screen however near or far the camera is: tubes are built with a
// radius of 1 m and the vertex shader re-inflates them to a pixel radius at their distance.
const PX = { value: 1 }; // meters per pixel at 1 m from the camera; set in size()
function lineMat(col, pxRadius) {
  const m = flat(col);
  m.onBeforeCompile = sh => {
    sh.uniforms.uPx = PX; sh.uniforms.uR = { value: pxRadius };
    sh.vertexShader = 'uniform float uPx;\nuniform float uR;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      `vec3 ctr = position - normal;
      float dCam = distance((modelMatrix * vec4(ctr, 1.0)).xyz, cameraPosition);
      vec3 transformed = ctr + normal * (dCam * uPx * uR);`);
  };
  return m;
}

const pool = new THREE.Group(); pool.position.copy(P); scene.add(pool);
const sun = sprite(disc, B.orange, .06); pool.add(sun);
const ring = sprite(ringT, B.white, .09); pool.add(ring);
const coins = []; for (let i = 0; i < 12; i++) { const c = sprite(disc, i % 3 ? B.orange : B.white, .008); pool.add(c); coins.push(c); }

const up = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
function mkFlow(a, b, lift, px, color, dotSize) {
  const mid = a.clone().lerp(b, .5); mid.y += lift;
  const c = new THREE.QuadraticBezierCurve3(a, mid, b);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(c, 64, 1, 6, false), lineMat(color, px));
  tube.geometry.setDrawRange(0, 0); tube.visible = false; tube.renderOrder = 8; scene.add(tube);
  const dot = sprite(disc, B.white, dotSize); dot.visible = false; scene.add(dot);
  return { c, tube, dot };
}
function setFlow(f, p, op, r = 0) {
  const a = Math.floor(r * 64), b = Math.floor(p * 64);
  f.tube.visible = p > 0 && op > 0 && b > a;
  f.tube.geometry.setDrawRange(a * 36, Math.max(0, b - a) * 36);
  f.tube.material.opacity = op;
  const on = p > 0 && p < 1 && op > 0; f.dot.visible = on;
  if (on) { f.c.getPoint(p, tmp); f.dot.position.copy(tmp); f.dot.material.opacity = op; }
}

// Step 2: gifts rise from every community into the fund
let seed = 1914;
const R = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gifts = GIFTS.map(g => {
  const a = toLocal(g.lat, g.lon, g.elev + 60);
  return { st: .22 + R() * .15, f: mkFlow(a, P.clone(), 900 + a.distanceTo(P) * .22, g.big ? 2 : 1.3, B.orange, g.big ? .011 : .008) };
});

// Step 3: the growth line, up and to the right from the fund (Aqua: invest)
const tp = []; for (let j = 0; j <= 90; j++) { const u = j / 90; tp.push(P.clone().addScaledVector(RIGHT, u * GROW_LEN).add(new THREE.Vector3(0, GROW_RISE * Math.pow(u, 1.5) + u * (55 * Math.sin(u * 24) + 18 * Math.sin(u * 61 + 1.3)), 0))); }
const tc = new THREE.CatmullRomCurve3(tp), TS = 420;
const tick = new THREE.Mesh(new THREE.TubeGeometry(tc, TS, 1, 8, false), lineMat(B.aqua, 3.2)); tick.visible = false; tick.renderOrder = 9; scene.add(tick);
const cP = [], cI = [], CN = 240;
for (let k = 0; k <= CN; k++) { const q = tc.getPoint(k / CN); cP.push(q.x, q.y, q.z, q.x, 0, q.z); if (k) { const a = 2 * k; cI.push(a - 2, a - 1, a, a - 1, a + 1, a); } }
const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cP, 3)); cg.setIndex(cI);
const curM = flat(B.aqua, { side: THREE.DoubleSide });
const curtain = new THREE.Mesh(cg, curM); curtain.visible = false; curtain.renderOrder = 7; scene.add(curtain);
const guideM = new THREE.LineBasicMaterial({ color: C(B.white), transparent: true, opacity: 0, depthTest: false });
[300, 600, 900, 1200].forEach(dy => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([P.clone().addScaledVector(RIGHT, -80).setY(P.y + dy - 300), P.clone().addScaledVector(RIGHT, GROW_LEN + 150).setY(P.y + dy - 300)]), guideM); l.renderOrder = 7; scene.add(l); });
const tip = sprite(disc, B.white, .018); tip.material.opacity = 0; scene.add(tip);
const tipR = sprite(ringT, B.aqua, .045); tipR.material.opacity = 0; scene.add(tipR);

// Step 4: grants travel out one by one; each neighborhood lights up in its pillar color
const grants = GRANTS.map((g, i) => {
  const pc = PIL[g.pillar] || B.orange, gr = toLocal(g.lat, g.lon, g.elev), top = toLocal(g.lat, g.lon, g.elev + 320);
  const f = mkFlow(P.clone(), top, 1100 + top.distanceTo(P) * .2, 2.4, B.white, .012);
  const rip = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 64), flat(pc, { side: THREE.DoubleSide })); rip.rotation.x = -Math.PI / 2; rip.position.copy(gr).y += 4; rip.renderOrder = 6; scene.add(rip);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(28, 28, 1, 12, 1, true).translate(0, .5, 0), flat(pc, { side: THREE.DoubleSide })); beam.position.copy(gr); beam.visible = false; beam.renderOrder = 6; scene.add(beam);
  const cap = sprite(disc, pc, .016); cap.position.copy(top); cap.visible = false; scene.add(cap);
  const tag = document.createElement('span'); tag.className = 'tag'; tag.style.setProperty('--c', '#' + pc.toString(16).padStart(6, '0')); tag.innerHTML = '<i></i>'; tag.append(g.name); tagsEl.appendChild(tag);
  return { f, rip, beam, cap, tag, gr, lab: top.clone().setY(top.y + 260), st: .8 + i * (.13 / GRANTS.length) };
});
const ptag = document.createElement('span'); ptag.className = 'tag pool'; ptag.innerHTML = '<i></i>'; ptag.append(FUND.name); tagsEl.appendChild(ptag);

/* ---------- labels on screen ---------- */
const v = new THREE.Vector3(); let VW = 1, VH = 1, box = null;
function place(el, pos, show) {
  if (!show) { el.classList.remove('on'); return; }
  v.copy(pos).project(camera); if (v.z > 1 || v.z < -1) { el.classList.remove('on'); return; }
  const x = (v.x + 1) / 2 * VW, y = (1 - v.y) / 2 * VH, hw = (el.offsetWidth || 120) / 2;
  if (x < hw + 6 || x > VW - hw - 6 || y < 90 || y > VH - 4) { el.classList.remove('on'); return; }
  if (box && x > box.left - hw && x < box.right + hw && y > box.top - 6 && y < box.bottom + 40) { el.classList.remove('on'); return; }
  el.style.left = x.toFixed(1) + 'px'; el.style.top = y.toFixed(1) + 'px'; el.classList.add('on');
}

/* ---------- per-frame story ---------- */
function update(t, time, light) {
  scene.background.copy(DARK_SKY).lerp(LIGHT_SKY, light);
  const on = caps.find(c => c.classList.contains('on'));
  if (on) { const a = on.getBoundingClientRect(), s = stage.getBoundingClientRect(); box = { left: a.left - s.left, right: a.right - s.left, top: a.top - s.top, bottom: a.bottom - s.top }; } else box = null;

  const poolS = ss(seg(t, .22, .32)) * (1 - .45 * ss(seg(t, .5, .58)) * (1 - ss(seg(t, .76, .84))));
  pool.visible = poolS > .003;
  const fillK = ss(seg(t, .26, .46));
  sun.scale.setScalar((.03 + .03 * fillK) * poolS);
  ring.scale.setScalar((.075 + (reduce ? 0 : .004 * Math.sin(time * 2))) * poolS);
  coins.forEach((c, i) => { const a = i / coins.length * Math.PI * 2 + time * .3; c.position.set(Math.cos(a) * 520, Math.sin(a * 2) * 70, Math.sin(a) * 520); c.scale.setScalar(.008 * poolS); });

  const pull = ss(seg(t, .455, .535));
  gifts.forEach(o => setFlow(o.f, ss(seg(t, o.st, o.st + .08)), 1, pull));

  const tk = ss(seg(t, .53, .72)), tv = seg(t, .51, .55) * (1 - seg(t, .75, .8));
  tick.visible = curtain.visible = tv > 0;
  tick.geometry.setDrawRange(0, Math.floor(tk * TS) * 48); tick.material.opacity = tv;
  curtain.geometry.setDrawRange(0, Math.floor(tk * CN) * 6); curM.opacity = .2 * tv; guideM.opacity = .22 * tv;
  tc.getPoint(Math.max(tk, .001), tmp); tip.position.copy(tmp); tipR.position.copy(tmp);
  tip.material.opacity = tipR.material.opacity = tk > 0 ? tv : 0;
  tipR.scale.setScalar(.04 + (reduce ? 0 : .008 * Math.sin(time * 4)));

  grants.forEach(g => {
    const p = ss(seg(t, g.st, g.st + .045)), hit = seg(t, g.st + .045, g.st + .07);
    setFlow(g.f, p, p > 0 ? 1 - .55 * seg(t, g.st + .06, g.st + .11) : 0);
    const rp = seg(t, g.st + .045, g.st + .1); let rs, ro;
    if (hit >= 1 && rp >= 1 && !reduce) { const lp = (time * .4 + g.st * 7) % 1; rs = 20 + lp * 650; ro = (1 - lp) * .75; }
    else { rs = 20 + rp * 800; ro = rp > 0 && rp < 1 ? (1 - rp) : 0; }
    g.rip.scale.setScalar(rs); g.rip.material.opacity = ro;
    g.beam.visible = g.cap.visible = hit > 0;
    const bh = hit * (620 + (reduce ? 0 : 120 * Math.sin(time * 2 + g.st * 50)));
    g.beam.scale.y = Math.max(1, bh); g.beam.material.opacity = hit * .6;
    g.cap.position.copy(g.gr).y += bh; g.cap.material.opacity = hit;
    g.lab.copy(g.cap.position).y += 120;
    place(g.tag, g.lab, hit > .3 && t > .79);
  });
  tmp.copy(P); tmp.y += 420 * poolS; place(ptag, tmp, (t > .36 && t < .49) || t > .8);
}

/* ---------- attribution (Google requires its credits to be visible while its tiles are shown) ---------- */
const PUBLIC_CREDIT = 'Imagery: USGS · Elevation: Terrain Tiles (AWS Open Data)';
let lastCredit = '';
function updateCredit() {
  let html = PUBLIC_CREDIT;
  if (google) {
    const items = google.getAttributions();
    const text = items.filter(a => a.type === 'string').map(a => a.value).join('; ');
    html = `Google${text ? ' · ' + text : ''} · ${PUBLIC_CREDIT}`;
  }
  if (html !== lastCredit) { credit.textContent = html; lastCredit = html; }
}

/* ---------- sizing, loading, loop ---------- */
function size() {
  VW = stage.clientWidth || innerWidth; VH = stage.clientHeight || innerHeight;
  renderer.setSize(VW, VH, false);
  camera.aspect = VW / VH;
  PX.value = 2 * Math.tan(camera.fov * D2R / 2) / VH;
  // narrow (portrait) screens pull back so the same places stay in frame
  fitK.v = camera.aspect < 1 ? clamp(.85 / camera.aspect, 1, 1.9) : 1;
  layers.forEach(l => l.setResolutionFromRenderer(camera, renderer));
  readScroll();
}
addEventListener('resize', size); size();

let revealed = false;
const reveal = () => { if (revealed) return; revealed = true; cv.classList.add('on'); chip.classList.add('done'); };
base.addEventListener('tiles-load-end', reveal);
base.addEventListener('load-model', () => setTimeout(reveal, 1800), { once: true });
setTimeout(reveal, 7000);

let visible = true;
if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(stage);

const clock = new THREE.Clock();
let creditT = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), .05), time = clock.elapsedTime;
  cur += (target - cur) * (reduce ? 1 : 1 - Math.pow(.002, dt));
  const light = ui(cur);
  if (!visible) return;
  placeCamera(cur, time);
  layers.forEach(l => l.update());
  update(cur, time, light);
  renderer.render(scene, camera);
  if ((creditT -= dt) <= 0) { updateCredit(); creditT = 1; }
});

// debug handle for the browser console
window.__cct = { camera, base, google, samplePath, K };
