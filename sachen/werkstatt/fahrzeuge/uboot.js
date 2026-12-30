// U-Boot, Fassung 1: Druckkoerper, Turm und Ruder aus einfachen Koerpern. bauUBoot() -> { g, prop }. Wasserlinie auf y 0, vorne = -z, x rechts.
// Aus dem Batverse hierher umgezogen (Nicolas 2026-12-31).
"use strict";

// ---------- U-Boot ----------
function bauUBoot() {
  const g = new THREE.Group(), hullM = shipMat(0x15171a, { roughness: 0.55, metalness: 0.35 }), dark = shipMat(0x0b0c0e, { roughness: 0.6 }), glow = mat.glowOrange;
  const P = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, y = 8 - 16 * t;
    let r;
    if (y > 5) r = 1.5 * Math.sqrt(Math.max(0, 1 - ((y - 5) / 3) ** 2)); else if (y > -3.5) r = 1.5; else r = 0.22 + 1.28 * Math.cos((y + 3.5) / 4.5 * Math.PI / 2);
    P.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  P.push(new THREE.Vector2(0.001, -8));   // Heck geschlossen (offenes Loch, man sah hinein; Review 2026-12-24)
  P.reverse();
  const body = new THREE.Mesh(new THREE.LatheGeometry(P, 32), hullM);
  body.rotation.x = -Math.PI / 2;
  g.add(body);   // Spitze nach vorne (-z)
  shipRBox(g, hullM, 0, 1.1, -1.6, 0.9, 2.1, 3.4, 0.4);                   // Turm
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.07, 0.7), hullM);
    f.position.set(s * 1.1, 2.3, -2.2);
    g.add(f);
  }   // Tiefenruder am Turm
  for (const a of [0, 1, 2, 3]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.3, 1.1), hullM);
    f.position.set(0, 0, 6.6);
    f.rotation.z = a * Math.PI / 2;
    f.translateY(0.85);
    g.add(f);
  }   // Kreuzleitwerk
  const prop = new THREE.Group();
  prop.position.set(0, 0, 8.1);
  {
    const nabe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.4, 12).rotateX(Math.PI / 2), dark);
    prop.add(nabe);
  }
  for (let k = 0; k < 5; k++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.75, 0.05), dark);
    b.position.y = 0.35;
    const h = new THREE.Group();
    h.rotation.z = k / 5 * Math.PI * 2;
    b.rotation.y = 0.5;
    h.add(b);
    prop.add(h);
  }
  g.add(prop);
  for (const x of [-0.25, 0.25]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.04), glow);
    l.position.set(x, 2.6, -3.436);
    l.rotation.y = -Math.sign(x) * 0.3;
    g.add(l);
  }   // Lichter vorne am Turm (steckten darin, nie zu sehen; Review 2026-12-24)
  const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 16), dark);
  hatch.position.set(0, 3.25, -1.2);
  g.add(hatch);
  g.traverse(o => { if (o.isMesh) {
    o.castShadow = true;
    o.receiveShadow = true;
  } });
  return { g, prop };
}
