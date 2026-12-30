// Boot, Fassung 1: schwarzes Motorboot mit spitzem Bug, kleiner Kabine und Frontscheibe. Wasserlinie auf y 0, vorne = -z, x rechts.
// Aus dem Batverse hierher umgezogen (Nicolas 2026-12-31).
"use strict";

// ---------- Boot (Bootsbox in der Batcave): Rumpf mit Spitze, Kabine, Frontscheibe, Lichter ----------
function bauBoot() {
  const g = new THREE.Group(), q = (x0, x1, y0, y1, z0, z1, m, wirft = true) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
    o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    o.castShadow = wirft;
    o.receiveShadow = true;
    g.add(o);
    return o;
  };
  const hull = new THREE.Shape();
  hull.moveTo(-1.1, 3.0);
  hull.lineTo(1.1, 3.0);
  hull.lineTo(1.15, -1.6);
  hull.lineTo(0, -3.6);
  hull.lineTo(-1.15, -1.6);
  hull.closePath();
  const hm = new THREE.Mesh(new THREE.ExtrudeGeometry(hull, { depth: 0.9, bevelEnabled: false }).rotateX(Math.PI / 2), mat.bat);
  hm.position.y = 0.5;
  hm.castShadow = true;
  g.add(hm);
  q(-0.95, 0.95, 0.5, 0.56, -1.4, 2.8, mat.dark, false);
  q(-0.8, 0.8, 0.56, 1.35, -0.4, 1.0, mat.bat);                                             // Deck, Kabine
  const ws = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.6, 0.06), mat.glass);
  ws.position.set(0, 1.0, -0.62);
  ws.rotation.x = -0.5;
  g.add(ws);
  q(-0.5, 0.5, 0.56, 0.95, 1.4, 2.0, mat.dark);
  for (const sx of [-0.7, 0.7]) q(sx - 0.12, sx + 0.12, 0.62, 0.72, -2.55, -2.45, mat.glow, false);
  q(-0.25, 0.25, 0.75, 0.85, 2.98, 3.02, mat.glowRed, false);   // Sitz, Lichter vorne und hinten
  return g;
}
