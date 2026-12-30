// Werkstatt – einfache Kastenwagen: Seitenwand mit Radlauf, Kabinenhaube, Leuchtbalken, Tuerschilder. Fuer die ersten Fassungen von Transporter und Abschlepper.
"use strict";

// Feste Teile eines Fahrzeugs je Material zu einem Netz zusammenfassen (Fahrzeuge sind "dynamisch" und werden sonst nicht zusammengefasst). Gleich aussehende Materialien
// (nicht leuchtend, nicht durchsichtig) zaehlen als eines, weil viele Teile ihr Material selbst anlegen (Review 2026-12-24: 19 Fahrzeuge brauchten 1893 Zeichenaufrufe)
const matArt = m => !m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.transparent || m.emissive.getHex() ? m.uuid : [m.color.getHex(), m.roughness, m.metalness,
  m.flatShading, m.side, m.map ? m.map.uuid : 0, m.normalMap ? m.normalMap.uuid : 0, m.userData.glas || 0, m.polygonOffset ? m.polygonOffsetFactor : 0, m.vertexColors,
    m.alphaTest].join();
// Netze einer drehenden Gruppe (Rad mit Kappe, Muttern, Speichen) je Material zusammenfassen: 2 bis 5 statt bis zu 13 Netze je Rad
function radBuendeln(spin) {
  spin.updateMatrixWorld(true);
  const inv = spin.matrixWorld.clone().invert(), by = new Map(), P = [];
  spin.traverse(o => { if (o.isMesh) P.push(o); });
  for (const o of P) {
    const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    q.applyMatrix4(inv.clone().multiply(o.matrixWorld));
    for (const k of Object.keys(q.attributes)) if (!["position", "normal", "uv"].includes(k)) q.deleteAttribute(k);
    if (!q.attributes.uv) q.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
    q.clearGroups();
    const a = matArt(o.material), e = by.get(a) || by.set(a, { m: o.material, L: [], s: false }).get(a);
    e.L.push(q);
    e.s = e.s || o.castShadow;
  }
  spin.clear();
  for (const { m, L, s } of by.values()) {
    const o = new THREE.Mesh(mergeGeometries(L, false), m);
    o.castShadow = s;
    spin.add(o);
  }
}
// Quader quer zur Fahrtrichtung zwischen zwei x-Werten in beliebiger Reihenfolge (fuer Teile mit sd * ..., sonst negative Breite = unsichtbar)
const sideBox = (g, xa, xb, y0, y1, z0, z1, m) => boxIn(g, Math.min(xa, xb), Math.max(xa, xb), y0, y1, z0, z1, m);
// Rad mit Radkappe/Felgenblende aussen (dreht mit): Scheibe, Loecher bzw. Rippen, Nabe
function sedanCap(w, tw, rimC, capC, holes, seite = 0) {   // seite: -1 links, 1 rechts, wenn das Rad in einer Klapp-Gruppe steckt (DeLorean: x 0, die Kappe sass mitten im Rad; Review 2026-12-24)
  const F = new THREE.Group(), sx = seite || Math.sign(w.piv.position.x), r = w.r;
  F.position.x = sx * (tw / 2 + 0.012);
  w.spin.add(F);
  const rim = M(rimC, { metalness: 0.8, roughness: 0.3 }), cap = M(capC, { metalness: 0.9, roughness: 0.2 }), dk = M(0x16171a, { roughness: 0.7 });
  F.add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.66, r * 0.66, 0.012, 28).rotateZ(Math.PI / 2), rim));
  for (let k = 0; k < holes; k++) {
    const a = k / holes * Math.PI * 2, h = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.09, r * 0.09, 0.014, 10).rotateZ(Math.PI / 2), dk);
    h.position.set(sx * 0.002, Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42);
    F.add(h);
  }
  const c = new THREE.Mesh(new THREE.SphereGeometry(r * 0.24, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-sx * Math.PI / 2), cap);
  c.position.x = sx * 0.004;
  F.add(c);
  radBuendeln(w.spin);
}
// Schild auf einer Seite (sd -1 links, 1 rechts) oder vorne/hinten (sd 0, fz -1 vorne / 1 hinten)
const fireSign = (g, m, w, h, x, y, z, sd, fz = 0) => {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  o.position.set(x, y, z);
  o.rotation.y = sd ? sd * Math.PI / 2 : fz < 0 ? Math.PI : 0;
  g.add(o);
  return o;
};
// Dezente Beschriftung (Nicolas 2026-11-12: "nicht zu werbemaessig"): weisse Schrift ohne Rand, schlicht
const fireLabel = (str, px = 80) => {
  const t = canvasTex(1024, 160, (c, W, H) => {
    c.clearRect(0, 0, W, H);
    c.textAlign = "left";
    c.textBaseline = "middle";
    let p = px;
    c.font = "600 " + p + "px Arial, sans-serif";
    while (c.measureText(str).width > W - 20) {
      p -= 2;
      c.font = "600 " + p + "px Arial, sans-serif";
    }
    c.fillStyle = "#f4f4f2";
    c.fillText(str, 10, H / 2 + 2);
  });
  t.repeat.set(1, 1);
  return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
};
// ---- Stadt- und Baufahrzeuge (Nicolas 2026-11-12, eigene Entwuerfe ohne Marken): Abschleppwagen "Gotham Towing", Stadtbus "Gotham Transit",
// Baustellen-Lader mit Schaufel vorne und offener Mulde voller Steine hinten (schiebt mit der Schaufel andere Fahrzeuge, spec.push). Vorne = -z.
const lightBar = (g, y, z, w, cA, cB) => {
  boxIn(g, -w / 2, w / 2, y, y + 0.06, z - 0.12, z + 0.12, M(0x111214, { roughness: 0.7 }));
  const a = new THREE.MeshStandardMaterial({ color: cA, emissive: cA, emissiveIntensity: 0.2, transparent: true, opacity: 0.92 }),
    b = new THREE.MeshStandardMaterial({ color: cB, emissive: cB, emissiveIntensity: 0.2, transparent: true, opacity: 0.92 });
  for (const sd of [-1, 1]) meshIn(g, new THREE.CapsuleGeometry(0.065, w * 0.32, 4, 10).rotateZ(Math.PI / 2), sd < 0 ? a : b, sd * w * 0.25, y + 0.13, z);
  return [a, b];
};
// Glatter Koerper aus Querschnitten (wie beim Aventador): Stationen [f, Halbschnitt von unten-Mitte ueber die Seite bis oben-Mitte], gespiegelt, Enden zu
function loftIn(g, st, m) {
  const pos = [], ring = ([f, h]) => [...h, ...h.slice().reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x, y, -f]);
  const R = st.map(ring), n = R[0].length, tri = (a, b, c) => pos.push(...a, ...c, ...b);
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < n; j++) {
    const a = R[i][j], b = R[i][(j + 1) % n], c = R[i + 1][(j + 1) % n], d = R[i + 1][j];
    tri(a, d, c);
    tri(a, c, b);
  }
  for (const [k, s] of [[0, 1], [R.length - 1, -1]]) {
    const r = R[k], c = r.reduce((q, p) => [q[0] + p[0] / n, q[1] + p[1] / n, q[2] + p[2] / n], [0, 0, 0]);
    for (let j = 0; j < n; j++) s > 0 ? tri(c, r[j], r[(j + 1) % n]) : tri(c, r[(j + 1) % n], r[j]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const o = new THREE.Mesh(geo, m);
  o.castShadow = !(m && m.transparent);
  g.add(o);
  return o;   // Lofts werfen Schatten (2026-11-19: Kampfheli-Rumpf fehlte im Schatten)
}
// Gemeinsam fuer Polizei-Van und -Pickup (2026-11-19, Nicolas: "bei den Polizeifahrzeugen auch" – detaillierter wie der Panzer): Karosserie als Loft mit ausgeschnittenen
// Radlaeufen, Kotfluegelverbreiterungen, Scheinwerfer im Gehaeuse, Rammschutz aus Rohren, Spiegel am Arm, Tuerfugen und Griffe
const polArch = (W, base, luft = 0.12) => f => {
  let y = base;
  for (const [c, r] of W) {
    const d = Math.abs(f - c), R = r + luft;
    if (d < R) y = Math.max(y, r + Math.sqrt(R * R - d * d));
  }
  return y;
};
