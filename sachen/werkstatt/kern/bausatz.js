// Werkstatt – einfacher Bausatz: Modelle aus Quadern und Profilen, dazu die Raeder fuer alle Fahrzeuge.
// Koordinaten: x rechts, y hoch, vorne = -z. Profile stehen als [[vorne, hoch], ...].
"use strict";

// Haeufige Werkstoffe; glow... leuchtet immer gleich hell, egal wie das Licht faellt
const mat = {
  glow: new THREE.MeshBasicMaterial({ color: 0xbfe6ff }), glowRed: new THREE.MeshBasicMaterial({ color: 0xff3b30 }), glowOrange: new THREE.MeshBasicMaterial({ color: 0xffa040 }),
  dark: M(0x1b1e24, { metalness: 0.3, roughness: 0.5 }), bat: M(0x14161b, { metalness: 0.55, roughness: 0.3 }), glass: M(0x9fd0e6, { transparent: true, opacity: 0.38, roughness: 0.1 })
};
// Dunkles, deckendes Fensterglas. In der Fahrersicht blendet scheibenAus es aus, sonst saehe man nur Schwarz
const Glas = (color, o = {}) => { const m = M(color, o); m.userData.glas = true; return m; };
function scheibenAus(A, aus) {
  if (!!A.scheibenWeg === aus) return;
  A.scheibenWeg = aus;
  A.g.traverse(o => { if (o.isMesh && o.material.userData.glas) o.visible = !aus; });
}

// ---------- Teile ----------
// Netz an einer Stelle, rx = um die Querachse geneigt
const meshIn = (g, geo, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); return o; };
// Quader aus Groesse und Mitte
const boxAt = (g, sx, sy, sz, m, x, y, z, rx = 0) => meshIn(g, new THREE.BoxGeometry(sx, sy, sz), m, x, y, z, rx);
// Quader aus seinen Grenzen
const boxIn = (g, x0, x1, y0, y1, z0, z1, m) => boxAt(g, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
// Profil quer ueber die Breite w gezogen, Mitte bei x
function prismIn(g, pts, w, m, x = 0) {
  const form = new THREE.Shape(pts.map(([f, y]) => new THREE.Vector2(f, y)));
  return meshIn(g, new THREE.ExtrudeGeometry(form, { depth: w, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x - w / 2, 0, 0), m, 0, 0, 0);
}
const ohneIndex = geo => geo.index ? geo.toNonIndexed() : geo;
// Alle festen Teile je Material zu einem Netz zusammenfassen (weniger Zeichenaufrufe). Vor den Raedern aufrufen, die bleiben beweglich
function mergeStatic(g) {
  const teile = new Map();
  for (const o of [...g.children]) {
    if (!o.isMesh) continue;
    o.updateMatrix(); g.remove(o);
    if (!teile.has(o.material)) teile.set(o.material, []);
    const geo = ohneIndex(o.geometry).applyMatrix4(o.matrix);
    for (const k of Object.keys(geo.attributes)) if (!["position", "normal", "uv"].includes(k)) geo.deleteAttribute(k);
    if (!geo.attributes.uv) geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    geo.clearGroups(); teile.get(o.material).push(geo);
  }
  for (const [m, L] of teile) g.add(new THREE.Mesh(mergeGeometries(L), m));
}

// ---------- Raeder ----------
// Reifen mit runden Schultern: Profil von der Flanke (0,6 r) ueber einen Viertelkreis zur Laufflaeche und zurueck, um die Achse x gedreht
function roundTireGeo(r, w, seg = 24) {
  const sh = Math.min(w * 0.3, r * 0.3), hw = w / 2, P = [new THREE.Vector2(r * 0.6, -hw + 0.01)];
  for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI / 2; P.push(new THREE.Vector2(r - sh + sh * Math.sin(a), -hw + sh - sh * Math.cos(a))); }
  for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI / 2; P.push(new THREE.Vector2(r - sh + sh * Math.cos(a), hw - sh + sh * Math.sin(a))); }
  P.push(new THREE.Vector2(r * 0.6, hw - 0.01));
  return new THREE.LatheGeometry(P, Math.max(16, seg)).rotateZ(Math.PI / 2);
}
// Rad direkt in der Fahrzeuggruppe g: piv lenkt (vorne), spin dreht. r = Halbmesser, w = Breite, lugs = Stollen auf der Laufflaeche, seg = Ecken des Reifens
function addWheel(g, x, z, r, w, front, tireM, rimM, lugs = 0, seg = 16) {
  const piv = new THREE.Group(), spin = new THREE.Group(), teile = [ohneIndex(roundTireGeo(r, w, seg))];
  piv.position.set(x, r, z); piv.add(spin); g.add(piv);
  for (let k = 0; k < lugs; k++) {
    const a = k / lugs * Math.PI * 2;
    teile.push(new THREE.BoxGeometry(w * 0.82, 0.07, r * 0.25).rotateX(-a).translate(0, Math.cos(a) * r * 0.97, Math.sin(a) * r * 0.97).toNonIndexed());
  }
  spin.add(new THREE.Mesh(mergeGeometries(teile), tireM));
  spin.add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.64, r * 0.64, w + 0.02, 24).rotateZ(Math.PI / 2), rimM));
  return { piv, spin, r, front };
}
