// Werkstatt – Boden: Platten von 128 x 128 m mit 1-m-Raster, jeder achte Strich kraeftig (so liest man Groessen ab).
// Unter dem Objekt liegt eine. Kommt man naeher als RAND an eine Kante, faehrt die naechste hoch, weiter weg versinken sie wieder. Es sind nie mehr als vier.
"use strict";
const PLATTE = { L: 128, RAND: 46, DICK: 0.6, Y: -0.302, da: new Map(), frei: [], geo: null, mat: null };   // Y = Mitte der Platte, die Oberkante liegt 2 mm unter 0

function platteNeu() {
  const L = PLATTE.L;
  if (!PLATTE.geo) {
    const bild = canvasTex(512, 512, (c, w, h) => {
      const r = rng(5);
      c.fillStyle = "#757a76"; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 5200; i++) { c.fillStyle = r() < 0.5 ? "rgba(40,44,42,.05)" : "rgba(225,230,226,.05)"; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
      c.fillStyle = "rgba(48,52,50,.30)";
      for (let k = 1; k < 8; k++) { c.fillRect(k * 64 - 1, 0, 1.6, h); c.fillRect(0, k * 64 - 1, w, 1.6); }
      c.fillStyle = "rgba(34,38,37,.62)"; c.fillRect(0, 0, w, 3); c.fillRect(0, 0, 3, h);
    }, L / 8, L / 8);
    bild.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const oben = M(0xffffff, { map: bild, roughness: 0.92 }), rand = M(0x3a3f42);
    PLATTE.geo = new THREE.BoxGeometry(L - 0.06, PLATTE.DICK, L - 0.06);
    PLATTE.mat = [rand, rand, oben, rand, rand, rand];
  }
  const o = PLATTE.frei.pop() || new THREE.Mesh(PLATTE.geo, PLATTE.mat);
  o.receiveShadow = true; scene.add(o);
  return o;
}
function platteWeg(name, o) { scene.remove(o); PLATTE.da.delete(name); PLATTE.frei.push(o); }

// Platten um den Punkt (x, z) nachfuehren: die eigene, dazu der Nachbar in x, in z und ueber Eck
function plattenStep(x, z, dt) {
  const L = PLATTE.L, k = 0.5 - PLATTE.RAND / L, soll = new Set();
  const reihe = v => { const i = Math.round(v); return Math.abs(v - i) > k ? [i, i + Math.sign(v - i)] : [i]; };
  for (const i of reihe(x / L)) for (const j of reihe(z / L)) soll.add(i + "," + j);
  for (const name of soll) if (!PLATTE.da.has(name)) {
    const [i, j] = name.split(",").map(Number), o = platteNeu();
    o.position.set(i * L, PLATTE.Y - (PLATTE.da.size ? 7 : 0), j * L);
    PLATTE.da.set(name, o);
  }
  for (const [name, o] of PLATTE.da) {
    const da = soll.has(name);
    o.position.y += ((da ? PLATTE.Y : -9) - o.position.y) * Math.min(1, dt * (da ? 9 : 6));
    if (da && o.position.y > PLATTE.Y - 0.01) o.position.y = PLATTE.Y;
    if (!da && o.position.y < -7.5) platteWeg(name, o);
  }
}
// Von vorne anfangen: nur die Platte in der Mitte
function plattenLegen() { for (const [name, o] of [...PLATTE.da]) platteWeg(name, o); plattenStep(0, 0, 0); }
