// Werkstatt – Formteile: Rohre, Staebe, Platten mit runden Kanten, Rahmen und Querschnittskoerper fuer Motorraeder, Boote und Nutzfahrzeuge. Aufbauend auf
// kern/karosserie.js.
"use strict";

// ---- Bauen in Stuecken ----
// Ein Bauplan als Generator (function* ...T, yield = hier darf eine Pause sein) laeuft auf zwei Arten: mbLauf baut ihn in einem Zug fertig (Werkstatt, Vorschaubilder), das Spiel baut ihn ueber
// viele Bilder verteilt (fahrzeuge/nahfern.js), damit nichts stockt. mbStuecke macht aus dem Generator die gewohnte Baufunktion; der Generator bleibt als .T daran
const mbLauf = G => {
  let r = G.next();
  while (!r.done) r = G.next();
  return r.value;
};
// ---- Teile ----
const mbE = new THREE.Euler();
const mbQ = new THREE.Quaternion();
const mbM = new THREE.Matrix4();
const mbP = new THREE.Vector3();
const mbS = new THREE.Vector3(1, 1, 1);
// Sammler: put(material, geometrie, x, y, z, rx, ry, rz) legt ein Teil ab, fertig(gruppe) macht je Material ein Netz.
// material.userData.tarn = { k, y0 }: Tarnmuster ueber alle Teile gelegt (k = Kachel in m, Flaechen je nach Richtung) und unten Staub (y0 = Hoehe der Gruppe ueber dem Boden)
function mbSammler() {
  const T = new Map();
  const put = (m, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const o = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!o.attributes.normal) o.computeVertexNormals();
    mbNormalenHeil(o);
    for (const k of Object.keys(o.attributes)) if (!["position", "normal", "uv"].includes(k)) o.deleteAttribute(k);
    if (!o.attributes.uv) o.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(o.attributes.position.count * 2), 2));
    o.clearGroups();
    o.applyMatrix4(mbM.compose(mbP.set(x, y, z), mbQ.setFromEuler(mbE.set(rx, ry, rz)), mbS));
    if (!T.has(m)) T.set(m, []);
    T.get(m).push(o);
    return o;
  };
  // dasselbe Teil auch links (x gespiegelt)
  const beide = (m, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const o = put(m, geo, x, y, z, rx, ry, rz).clone(), P = o.attributes.position, N = o.attributes.normal, U = o.attributes.uv;
    for (let i = 0; i < P.count; i++) {
      P.setX(i, -P.getX(i));
      N.setX(i, -N.getX(i));
    }
    for (let i = 0; i < P.count; i += 3) for (const A of [P, N, U]) for (let c = 0; c < A.itemSize; c++) {
      const a = A.array, p = (i + 1) * A.itemSize + c, q = (i + 2) * A.itemSize + c, v = a[p];
      a[p] = a[q];
      a[q] = v;
    }
    T.get(m).push(o);
  };
  const fertig = (par, schatten = () => true) => {
    const out = [];
    for (const [m, L] of T) {
      const geo = mergeGeometries(L, false);
      if (m.userData.tarn) mbTarnUV(geo, m.userData.tarn);
      const o = new THREE.Mesh(geo, m);
      o.castShadow = !m.transparent && schatten(m);
      o.receiveShadow = !m.transparent && !m.isMeshBasicMaterial;
      par.add(o);
      out.push(o);
    }
    T.clear();
    return out;
  };
  return { put, beide, fertig };
}
// Platte in (x, vorne) zwischen y0 und y1, mit Fase
function mbPlatte(pts, y0, y1, b = 0.01) {
  const sh = new THREE.Shape();
  pts.forEach(([x, f], i) => i ? sh.lineTo(x, f) : sh.moveTo(x, f));
  return new THREE.ExtrudeGeometry(sh, { depth: y1 - y0 - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b,
    bevelSegments: 1 }).rotateX(-Math.PI / 2).translate(0, y0 + b, 0);
}
// Rundstab von p nach q; Rohr durch Punkte
function mbStab(p, q, r, seg = 8) {
  const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length();
  return new THREE.CylinderGeometry(r, r, l, seg).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(mbY, d.normalize())).translate((p[0] + q[0]) / 2,
    (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
}
function mbRohr(P, r, n = 24, seg = 8) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p))), n, r, seg, false); }
// Rechteck mit runden Ecken als Form (w x d, Radius r), wahlweise mit Loch; Rahmen und Schalen daraus: mbRahmen(aussen, innen, hoehe) steht auf y 0
function mbRundeck(w, d, r, S = new THREE.Shape()) {
  const x = w / 2, y = d / 2;
  S.moveTo(-x + r, -y);
  S.lineTo(x - r, -y);
  S.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  S.lineTo(x, y - r);
  S.absarc(x - r, y - r, r, 0, Math.PI / 2);
  S.lineTo(-x + r, y);
  S.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  S.lineTo(-x, -y + r);
  S.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return S;
}
function mbRahmen([w, d, r], innen, h, b = 0, seg = 6) {
  const S = mbRundeck(w, d, r);
  if (innen) S.holes.push(mbRundeck(...innen, new THREE.Path()));
  return new THREE.ExtrudeGeometry(S, { depth: h - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2,
    curveSegments: seg }).rotateX(-Math.PI / 2).translate(0, b, 0);
}
// Runder Koerper aus Stationen [f, Mitte, Hoehe, Breite] (weich verbunden, Querschnitt Superellipse mit Exponent k): Schaefte, Griffe. Laengs nach vorne (f = -z, Mitte = y);
// hoch = true: f nach unten (y = -f), Mitte und Hoehe entlang z (z. B. Pistolengriff). UV in Metern (laengs, rundum)
function mbLoft(T, { n = 24, m = 28, k = 2.6, hoch = false } = {}) {
  const K = [1, 2, 3].map(i => mbSanft(T.map(q => [q[0], q[i]]))), f0 = T[0][0], f1 = T[T.length - 1][0], e = 2 / k, pot = v => Math.sign(v) * Math.abs(v) ** e;
  const p = (f, a, r = 1) => {
    const x = K[2](f) / 2 * pot(Math.cos(a)) * r, v = K[0](f) + K[1](f) / 2 * pot(Math.sin(a)) * r;
    return hoch ? [x, -f, v] : [x, v, -f];
  }, w = j => j / m * Math.PI * 2;
  return mergeGeometries([mbGitter(n, m, (i, j) => {
    const f = lerp(f0, f1, i / n);
    return [...p(f, w(j)), f, j / m * 0.28];
  }, !hoch), mbGitter(1, m, (i, j) => [...p(f0, w(j), 1 - i), 0, 0], hoch), mbGitter(1, m, (i, j) => [...p(f1, w(j), 1 - i), 0, 0], !hoch)].map(g => g.toNonIndexed()));
}
const GB = { env: null, m: new Map(), g: new Map(), n: -1 };
// Quader mit rundum gerundeten Kanten (Radius r, n Stufen je Rundung), gemerkt je Groesse
function gbRund(w, h, d, r = 0.01, n = r < 0.0085 ? 1 : 2) {
  const key = [w, h, d, r, n].map(v => (+v).toFixed(4)).join();
  let g = GB.g.get(key);
  if (g) return g;
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  const S = 2 * n + 1, hs = 0.5 / S, bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r;
  g = new THREE.BoxGeometry(1, 1, 1, S, S, S).toNonIndexed();
  const P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    let nx = x - Math.sign(x) * hs, ny = y - Math.sign(y) * hs, nz = z - Math.sign(z) * hs;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    P.setXYZ(i, bx * Math.sign(x) + nx * r, by * Math.sign(y) + ny * r, bz * Math.sign(z) + nz * r);
    N.setXYZ(i, nx, ny, nz);
  }
  g.clearGroups();
  GB.g.set(key, g);
  return g;
}
