// Gotham Towing, Fassung 1: Abschleppwagen aus einfachen Koerpern mit Kranarm und Unterfahrlift. buildTowTruck() -> { g, wheels, beacon, lift }. Koordinaten: x rechts,
// y hoch, vorne = -z.
// Aus dem Batverse hierher umgezogen (Nicolas 2026-12-31).
"use strict";

// Quader (Mitte x, Breite w) mit runden Radausschnitten von unten: W = [[z der Achse, Radius] ...] (Review 2026-12-24: bei Loeschfahrzeug, Ruestwagen und Abschleppwagen steckten die Raeder oben in der Seitenwand)
const kastenRad = (g, x, w, y0, y1, z0, z1, m, W, luft = 0.09) => {
  const a = polArch(W.map(([z, r]) => [-z, r]), y0, luft), P = [[-z0, y1], [-z1, y1]], n = Math.ceil((z1 - z0) / 0.05);
  for (let k = 0; k <= n; k++) {
    const f = -z1 + (z1 - z0) * k / n;
    P.push([f, Math.min(y1 - 0.015, a(f))]);
  }
  return prismIn(g, P, w, m, x);
};
// Abschleppwagen: Haubenkabine, Heckausleger mit Seil und Haken, Unterfahrlift, orange Warnlichter, gelb mit schwarzer Schuerze
function buildTowTruck() {
  const g = new THREE.Group(), HW = 1.2, zF = -3.7, zR = 3.9;
  const paint = M(0xf2b705, { metalness: 0.3, roughness: 0.35 }), black = M(0x141516, { roughness: 0.7 }), chrome = M(0xc8ccd0, { metalness: 0.9, roughness: 0.22 }),
    steel = M(0x4a4e54, { metalness: 0.6, roughness: 0.4 });
  const glass = Glas(0x0b1016, { metalness: 0.7, roughness: 0.06 }), tireM = M(0x121212, { roughness: 0.92 }), rimM = M(0xc8ccd0, { metalness: 0.8, roughness: 0.3 });
  boxIn(g, -0.5, 0.5, 0.5, 0.78, zF + 0.3, zR - 0.2, black);                                                                   // Rahmen
  const RAD = [[-2.2, 0.48], [2.0, 0.48]];   // Radausschnitte (Review 2026-12-24)
  kastenRad(g, 0, 2 * HW - 0.2, 0.78, 1.25, zF, zF + 1.6, paint, RAD);
  boxIn(g, -HW + 0.1, HW - 0.1, 1.25, 1.55, zF, zF + 1.6, paint);
  boxIn(g, -HW + 0.12, HW - 0.12, 1.55, 1.62, zF + 0.1, zF + 1.6, paint);   // Haube
  for (let y = 0.95; y < 1.45; y += 0.1) boxIn(g, -0.62, 0.62, y, y + 0.05, zF - 0.03, zF, chrome);                            // Grill
  boxIn(g, -HW, HW, 0.55, 0.82, zF - 0.18, zF + 0.1, chrome);                                                                   // Stossstange
  kastenRad(g, 0, 2 * HW, 0.78, 1.25, zF + 1.6, zF + 3.4, paint, RAD);
  boxIn(g, -HW, HW, 1.25, 2.75, zF + 1.6, zF + 3.4, paint);
  boxIn(g, -HW + 0.08, HW - 0.08, 1.75, 2.6, zF + 1.58, zF + 1.62, glass);   // Kabine, Frontscheibe
  for (const sd of [-1, 1]) {
    sideBox(g, sd * (HW - 0.02), sd * (HW + 0.02), 1.75, 2.55, zF + 1.75, zF + 3.2, glass);
    boxIn(g, sd * 0.8 - 0.18, sd * 0.8 + 0.18, 1.2, 1.38, zF - 0.03, zF, mat.glow);
    sideBox(g, sd * (HW + 0.02), sd * (HW + 0.3), 2.0, 2.45, zF + 1.7, zF + 1.78, black);
    kastenRad(g, sd * (HW + 0.004), 0.016, 0.78, 1.08, zF + 1.6, zR, black, RAD);
    kastenRad(g, sd * (HW - 0.096), 0.016, 0.78, 1.08, zF + 0.1, zF + 1.6, black, RAD);   // schwarze Schuerze, an der schmaleren Haube entsprechend weiter innen
    fireSign(g, fireLabel("Gotham Towing · 24h", 70), 1.55, 0.26, sd * (HW + 0.012), 1.5, zF + 2.5, sd);
    boxIn(g, sd * (HW - 0.3) - 0.15, sd * (HW - 0.3) + 0.15, 1.0, 1.2, zR, zR + 0.02, mat.glowRed);
  }
  const tow = lightBar(g, 2.75, zF + 2.5, 1.7, 0xff9a10, 0xff9a10);
  // Heck: Pritsche mit Kasten, A-Ausleger mit Seil und Haken, Unterfahrlift
  kastenRad(g, 0, 2 * HW, 0.78, 1.15, zF + 3.45, zR, steel, RAD);
  for (const sd of [-1, 1]) boxIn(g, sd * (HW - 0.05) - 0.05, sd * (HW - 0.05) + 0.05, 1.15, 1.6, zF + 3.45, zR - 1.2, steel);
  const arm = (x0, y0, z0, x1, y1, z1, w, m) => {
    const d = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0), o = new THREE.Mesh(new THREE.BoxGeometry(w, w, d.length()), m);
    o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    o.lookAt(x1, y1, z1);
    g.add(o);
  };
  for (const sd of [-1, 1]) arm(sd * 0.7, 1.15, zR - 2.2, sd * 0.15, 3.2, zR - 0.3, 0.16, paint);                                // A-Rahmen
  arm(0, 3.2, zR - 0.3, 0, 2.6, zR + 0.6, 0.18, paint);
  meshIn(g, new THREE.CylinderGeometry(0.012, 0.012, 1.4, 4), black, 0, 1.9, zR + 0.6);
  meshIn(g, new THREE.TorusGeometry(0.1, 0.03, 6, 12, Math.PI * 1.4), chrome, 0, 1.15, zR + 0.6);
  for (const z of [-2.2, 2.0]) boxIn(g, -0.95, 0.95, 0.5, 1.2, z - 0.6, z + 0.6, black);                                        // Radhaeuser
  mergeStatic(g);
  // Unterfahrlift (beweglich, hebt beim Abschleppen an): Ausleger, Querholm, zwei Radgabeln (Abstand Spur eines Autos)
  const lift = new THREE.Group();
  g.add(lift);
  boxIn(lift, -0.12, 0.12, 0.45, 0.6, zR - 0.4, zR + 1.0, steel);
  boxIn(lift, -1.1, 1.1, 0.42, 0.56, zR + 0.85, zR + 1.06, steel);
  for (const sd of [-1, 1]) {
    boxIn(lift, sd * 0.8 - 0.04, sd * 0.8 + 0.04, 0.42, 0.52, zR + 1.05, zR + 1.95, steel);
    boxIn(lift, sd * 1.05 - 0.04, sd * 1.05 + 0.04, 0.42, 0.52, zR + 1.05, zR + 1.95, steel);
  }
  boxIn(lift, -0.12, 0.12, 0.45, 0.6, zR + 1.0, zR + 1.5, steel);                                                            // Ausleger ausgefahren
  const wheels = [];
  for (const sd of [-1, 1]) wheels.push(addWheel(g, sd * 0.98, -2.2, 0.48, 0.3, true, tireM, rimM, 0, 24));
  for (const sd of [-1, 1]) for (const x of [0.82, 1.12]) wheels.push(addWheel(g, sd * x, 2.0, 0.48, 0.28, false, tireM, rimM, 0, 24));
  for (const w of wheels) sedanCap(w, 0.28, 0xc8ccd0, 0xe2e5e8, 8);
  return { g, wheels, beacon: tow, lift };
}

// Fahrwerte und Klang
const SPEC_TOW = {
  wheels: [[-0.98, -2.2], [0.98, -2.2], [-0.98, 2], [0.98, 2]], wb: 4.2, track: 1.96, pts: [-2.6, -0.8, 1, 2.8], R: 1.15, bodyH: 2.8, maxF: 33.3,
  acc: 7, steer: 0.6, camD: 13, camH: 2.2, seat: [-0.55, 2.2, -1.2],
  ton: { idle: 32, max: 110, gears: [0, 8, 15, 23, 31], wave: "sawtooth", sub: 0.55, cut0: 220, cut1: 1000, vol: 0.18, noise: 0.09 }
};
