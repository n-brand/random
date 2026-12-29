// Werkstatt – Grundlage: kleine Helfer, Renderer, Szene, Kamera, Licht, Materialien, Meldungen.
// Klassische Skripte: alle Dateien teilen sich den globalen Bereich. Die Reihenfolge steht in index.html (Kern) und liste.js (Objekte).
// Einheiten: 1 = 1 Meter, x rechts, y hoch, vorne = -z.
"use strict";

// ---------- Helfer ----------
const $ = id => document.getElementById(id);
const clamp01 = v => Math.max(0, Math.min(1, v));
const grenze = (v, m) => Math.max(-m, Math.min(m, v));
const lerp = (a, b, t) => a + (b - a) * t;
// Weicher Uebergang von 0 bei a auf 1 bei b
const sst = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// Zufall mit festem Startwert: jedes Mal dasselbe Bild
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// Winkel auf -pi .. pi
const winkel = a => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- Renderer, Szene, Kamera ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
// Grafikkarte kurz weg (Treiber, Ruhezustand): danach fehlen die Spiegelungen, darum neu laden. Das Objekt steht in der Adresse
renderer.domElement.addEventListener("webglcontextrestored", () => location.reload());

const HIMMEL = 0x8fc4e8;
const scene = new THREE.Scene();
scene.background = new THREE.Color(HIMMEL);
scene.fog = new THREE.Fog(HIMMEL, 250, 900);
const camera = new THREE.PerspectiveCamera(45, 1, 0.15, 1500);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.minDistance = 1;
controls.maxDistance = 400;
controls.maxPolarAngle = Math.PI * 0.495;
controls.autoRotateSpeed = 4.8;

// ---------- Licht ----------
scene.add(new THREE.HemisphereLight(0xdff1ff, 0x5a7a3a, 1));
const sun = new THREE.DirectionalLight(0xfff2d6, 2.4);
const SONNE = { dir: new THREE.Vector3(-0.4, 0.8, 0.5).normalize(), r: new THREE.Vector3(), u: new THREE.Vector3(), p: new THREE.Vector3() };
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun, sun.target);
// Schatten auf die Groesse des Objekts stellen (r = halbe Kante des Ausschnitts in m): je enger, desto schaerfer
function schattenWeite(r) {
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 40 + 2 * r });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.012;
}
// Die Sonne folgt dem Objekt, aber nur in ganzen Schattenpunkten: sonst flimmern die Kanten beim Fahren
function sonneFolgt(x, z) {
  const S = SONNE, c = sun.shadow.camera, punkt = (c.right - c.left) / sun.shadow.mapSize.x, raster = v => Math.round(v / punkt) * punkt;
  S.r.set(0, 1, 0).cross(S.dir).normalize(); S.u.copy(S.dir).cross(S.r).normalize(); S.p.set(x, 0, z);
  const a = raster(S.p.dot(S.r)), b = raster(S.p.dot(S.u)), h = S.p.dot(S.dir);
  S.p.copy(S.r).multiplyScalar(a).addScaledVector(S.u, b).addScaledVector(S.dir, h);
  sun.target.position.copy(S.p); sun.target.updateMatrixWorld();
  sun.position.copy(S.p).addScaledVector(S.dir, 20 + c.right);
}

// ---------- Materialien ----------
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
// Gezeichnetes Bild als Textur, rx / ry = Wiederholungen
function canvasTex(w, h, malen, rx = 1, ry = 1) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  malen(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.repeat.set(rx, ry);
  return t;
}

// ---------- Meldungen ----------
function toast(text) {
  const el = $("toast");
  el.textContent = text; el.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 2600);
}
