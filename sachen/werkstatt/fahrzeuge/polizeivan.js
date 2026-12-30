// Gotham Police Van, Fassung 1: Einsatztransporter aus einfachen Koerpern, runde Radlaeufe, Blaulichtbalken. buildPolizeiVan() -> { g, wheels, beacon }. Koordinaten: x
// rechts, y hoch, vorne = -z.
// Aus dem Batverse hierher umgezogen (Nicolas 2026-12-31).
"use strict";

const tabF = T => f => {
  if (f >= T[0][0]) return T[0][1];
  for (let i = 1; i < T.length; i++) if (f >= T[i][0]) {
    const [f0, a] = T[i - 1], [f1, b] = T[i];
    return a + (b - a) * (f0 - f) / (f0 - f1);
  }
  return T[T.length - 1][1];
};
function polKit(g, o) {
  const { black, chrome, paint } = o;
  // Rammschutz: zwei senkrechte Rohre, zwei Querrohre, Gummiauflagen, Push-Platte
  const rammschutz = (zF, y0, y1, w) => {
    for (const sd of [-1, 1]) {
      meshIn(g, new THREE.CylinderGeometry(0.045, 0.045, y1 - y0, 10), black, sd * w * 0.45, (y0 + y1) / 2, zF - 0.22);
      meshIn(g, new THREE.CylinderGeometry(0.03, 0.03, 0.22, 8).rotateX(Math.PI / 2), black, sd * w * 0.45, y0 + 0.12, zF - 0.11);
      boxAt(g, 0.1, (y1 - y0) * 0.7, 0.04, M(0x1a1a1a, { roughness: 0.95 }), sd * w * 0.45, (y0 + y1) / 2, zF - 0.27);
    }
    for (const y of [y0 + 0.12, y1 - 0.08]) meshIn(g, new THREE.CylinderGeometry(0.035, 0.035, w * 0.9, 10).rotateZ(Math.PI / 2), black, 0, y, zF - 0.22);
    boxAt(g, w * 0.55, 0.18, 0.04, black, 0, y0 + 0.24, zF - 0.24);
    for (const sd of [-1, 1]) {
      boxAt(g, 0.12, 0.08, 0.04, M(0x5a0a0a, { emissive: 0xff2020, emissiveIntensity: 0.4 }), sd * w * 0.17, y1 - 0.08, zF - 0.27);
    }
  };
  // Scheinwerfer im dunklen Gehaeuse mit Tagfahrlicht-Streifen und Blinker
  const lampe = (x, y, z, w, h, dir = -1) => {
    boxAt(g, w + 0.06, h + 0.06, 0.08, black, x, y, z);
    boxAt(g, w, h, 0.02, mat.glow, x, y, z + dir * 0.045);
    boxAt(g, w, 0.025, 0.02, M(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }), x, y + h / 2 + 0.02, z + dir * 0.046);
    boxAt(g, 0.07, h * 0.8, 0.02, M(0xffa020, { emissive: 0x804000 }), x + Math.sign(x) * (w / 2 + 0.05), y, z + dir * 0.045);
  };
  // Spiegel am Arm mit Spiegelglas
  const spiegel = (sd, x, y, z) => {
    meshIn(g, new THREE.CylinderGeometry(0.015, 0.015, 0.22, 6).rotateZ(Math.PI / 2), black, x + sd * 0.11, y - 0.12, z);
    boxAt(g, 0.06, 0.3, 0.16, black, x + sd * 0.24, y, z);
    boxAt(g, 0.02, 0.26, 0.13, M(0x9ab0c0, { metalness: 0.9, roughness: 0.05 }), x + sd * 0.24, y, z + 0.085);
  };
  // Radlauf-Verbreiterung als Bogen (Torus-Ausschnitt), schwarz
  const flare = (sd, x, z, r) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r + 0.13, 0.06, 6, 18, Math.PI), black);
    t.scale.set(1, 1, 1.6);
    t.rotation.y = Math.PI / 2;
    t.position.set(x, r, z);
    g.add(t);
  };
  return { rammschutz, lampe, spiegel, flare };
}
// Polizei-Van "GCPD" (Gefangenentransport): hoher Kastenwagen mit kurzer Haube, Marineblau mit weissem Band und POLICE · GCPD. Karosserie als Loft (abgerundete Kanten,
// Radlaeufe ausgeschnitten), schraege Frontscheibe mit Rahmen und Wischern, Fahrer- und Beifahrertuer mit Fugen und Griffen, Schiebetuer mit Schiene und Trittstufe,
// vergitterte Fenster im Laderaum, Hecktueren mit Scharnieren, Gitterfenstern und Griff, Trittstossstange, Dachreling mit Lichtbalken, Arbeitsscheinwerfer, Suchscheinwerfer,
// Antennen, Rammschutz mit Blitzern, Kotfluegelverbreiterungen, Spritzlappen, Kennzeichen, Auspuff.
function buildPolizeiVan() {
  const g = new THREE.Group(), zF = -2.95, zR = 2.95;
  const paint = M(0x141c2e, { metalness: 0.45, roughness: 0.32, flatShading: true }), white = M(0xeef0f2, { roughness: 0.4 }), black = M(0x0c0d0e, { roughness: 0.7 }),
    chrome = M(0xc8ccd0, { metalness: 0.9, roughness: 0.22 });
  const glass = Glas(0x0a0e14, { metalness: 0.65, roughness: 0.08 }), tireM = M(0x111111, { roughness: 0.92 }), rimM = M(0x2a2c30, { metalness: 0.6, roughness: 0.4 }),
    stahl = M(0x6a6f74, { metalness: 0.6, roughness: 0.4 });
  const K = polKit(g, { black, chrome, paint }), yb = polArch([[1.9, 0.38], [-1.9, 0.38]], 0.4);
  const yt = tabF([[2.95, 1.08], [2.9, 1.16], [2.75, 1.2], [2.1, 1.26], [2.05, 1.3], [1.5, 2.5], [1.35, 2.58], [-2.85, 2.6], [-2.95, 2.55]]),
    hw = tabF([[2.95, 0.9], [2.85, 1.0], [2.6, 1.03], [-2.95, 1.03]]);
  const FS = [];
  for (let f = 2.95; f > -2.95; f -= 0.05) FS.push(+f.toFixed(3));
  FS.push(-2.95);
  loftIn(g, FS.map(f => {
    const b = yb(f), t = yt(f), w = hw(f);
    return [f, [[0, b], [w - 0.06, b], [w, b + 0.06], [w, t - 0.1], [w - 0.08, t], [0, t]]];
  }), paint);
  // Frontscheibe mit Rahmen, Wischer; Grill mit Rahmen und GCPD-Schild
  {
    const sl = Math.atan2(1.2, 0.55);
    const ws = boxAt(g, 1.8, 1.25, 0.03, glass, 0, 1.92, -1.78);
    ws.rotation.x = Math.PI / 2 - sl;
    for (const sd of [-1, 1]) {
      const p = boxAt(g, 0.08, 1.32, 0.06, paint, sd * 0.94, 1.92, -1.79);
      p.rotation.x = Math.PI / 2 - sl;
      const w = boxAt(g, 0.55, 0.025, 0.025, black, sd * 0.35, 1.35, -2.06);
      w.rotation.z = sd * 0.25;
    }
  }
  boxIn(g, -0.62, 0.62, 0.6, 1.0, zF - 0.02, zF + 0.02, black);
  for (let x = -0.54; x <= 0.55; x += 0.09) boxIn(g, x - 0.015, x + 0.015, 0.64, 0.96, zF - 0.035, zF, chrome);
  boxIn(g, -0.64, 0.64, 0.98, 1.02, zF - 0.04, zF + 0.01, chrome);
  boxIn(g, -0.64, 0.64, 0.58, 0.62, zF - 0.04, zF + 0.01, chrome);
  for (const sd of [-1, 1]) K.lampe(sd * 0.8, 0.95, zF + 0.02, 0.24, 0.13);
  boxIn(g, -1.06, 1.06, 0.32, 0.56, zF - 0.12, zF + 0.1, black);
  for (const sd of [-1, 1]) boxAt(g, 0.16, 0.08, 0.04, mat.glow, sd * 0.75, 0.44, zF - 0.13);   // Stossfaenger mit Nebelscheinwerfern
  K.rammschutz(zF - 0.12, 0.35, 1.15, 1.6);
  boxAt(g, 0.5, 0.12, 0.02, white, 0, 0.44, zF - 0.135);                                                                                              // Kennzeichen vorne
  for (const sd of [-1, 1]) {
    const X = sd * 1.03;
    sideBox(g, X, X + sd * 0.012, 1.55, 2.3, -1.45, -0.7, glass);                                                                                  // Fahrer-/Beifahrerfenster
    for (const z of [-1.5, -0.62]) sideBox(g, X, X + sd * 0.01, 0.55, 2.4, z - 0.012, z + 0.012, black);                                          // Tuerfugen vorne
    boxAt(g, 0.04, 0.04, 0.18, chrome, X + sd * 0.02, 1.45, -0.78);                                                                               // Tuergriff
    sideBox(g, X, X + sd * 0.012, 0.95, 1.3, -2.85, 2.85, white);
    fireSign(g, fireLabel("POLICE · GCPD", 96), 2.6, 0.42, X + sd * 0.016, 1.72, 0.85, sd);   // weisses Band, Schrift
    for (const z of [-0.5, 1.05]) sideBox(g, X, X + sd * 0.01, 0.55, 2.4, z - 0.012, z + 0.012, black);
    sideBox(g, X, X + sd * 0.04, 2.38, 2.42, -0.5, 2.5, stahl);
    boxAt(g, 0.04, 0.04, 0.2, chrome, X + sd * 0.02, 1.45, -0.35);   // Schiebetuer, Schiene, Griff
    sideBox(g, X, X + sd * 0.012, 1.75, 2.25, 1.35, 2.5, glass);
    for (let z = 1.45; z < 2.45; z += 0.12) sideBox(g, X + sd * 0.012, X + sd * 0.03, 1.75, 2.25, z - 0.015, z + 0.015, stahl);   // Gitterfenster Laderaum
    sideBox(g, X - sd * 0.1, X + sd * 0.12, 0.38, 0.42, -0.45, 0.95, stahl);                                                                       // Trittstufe
    K.spiegel(sd, X, 2.0, -1.55);
    K.flare(sd, sd * 1.0, -1.9, 0.38);
    K.flare(sd, sd * 1.0, 1.9, 0.38);
    for (const z of [-1.4, 2.42]) sideBox(g, sd * 0.85, sd * 1.06, 0.12, 0.5, z, z + 0.02, M(0x161616, { roughness: 0.95 }));                    // Spritzlappen
    boxAt(g, 0.02, 0.06, 0.1, M(0xffa020, { emissive: 0x804000 }), X + sd * 0.01, 1.05, -2.3);
  }                                                   // Seitenblinker
  // Heck: zwei Tueren mit Scharnieren, Gitterfenstern, Griff, Leuchten, Trittstossstange, Kennzeichen, Auspuff
  boxIn(g, -0.012, 0.012, 0.5, 2.48, zR - 0.01, zR + 0.02, black);
  for (const sd of [-1, 1]) {
    for (const y of [0.85, 1.6, 2.25]) meshIn(g, new THREE.CylinderGeometry(0.03, 0.03, 0.14, 8), stahl, sd * 1.0, y, zR + 0.02);
    sideBox(g, sd * 0.15, sd * 0.8, 1.75, 2.3, zR - 0.01, zR + 0.015, glass);
    for (let x = 0.24; x < 0.8; x += 0.11) boxIn(g, sd * x - 0.015, sd * x + 0.015, 1.75, 2.3, zR + 0.015, zR + 0.03, stahl);
    boxIn(g, sd * 0.86 - 0.09, sd * 0.86 + 0.09, 0.85, 1.55, zR, zR + 0.03, black);
    boxIn(g, sd * 0.86 - 0.07, sd * 0.86 + 0.07, 1.15, 1.5, zR + 0.03, zR + 0.04, mat.glowRed);
    boxIn(g, sd * 0.86 - 0.07, sd * 0.86 + 0.07, 0.95, 1.12, zR + 0.03, zR + 0.04, M(0xffa020, { emissive: 0x804000 }));
  }
  boxAt(g, 0.16, 0.05, 0.05, chrome, 0.22, 1.35, zR + 0.02);
  boxIn(g, -1.04, 1.04, 0.3, 0.52, zR - 0.05, zR + 0.22, black);
  for (let x = -0.9; x < 0.95; x += 0.12) boxIn(g, x - 0.04, x + 0.04, 0.52, 0.525, zR + 0.02, zR + 0.21, stahl);
  boxAt(g, 0.5, 0.12, 0.02, white, 0, 0.62, zR + 0.03);
  meshIn(g, new THREE.CylinderGeometry(0.035, 0.035, 0.25, 8).rotateX(Math.PI / 2), stahl, -0.6, 0.3, zR + 0.05);
  { const t = meshIn(g, new THREE.PlaneGeometry(1.2, 0.28), fireLabel("POLICE", 110), 0, 2.45, zR + 0.04); }
  // Dach: Reling, Lichtbalken, Arbeitsscheinwerfer, Antennen, Lueftung, Suchscheinwerfer
  for (const sd of [-1, 1]) {
    meshIn(g, new THREE.CylinderGeometry(0.02, 0.02, 3.6, 6).rotateX(Math.PI / 2), black, sd * 0.85, 2.7, 0.8);
    for (const z of [-0.9, 0.8, 2.5]) meshIn(g, new THREE.CylinderGeometry(0.02, 0.02, 0.1, 6), black, sd * 0.85, 2.64, z);
    boxAt(g, 0.22, 0.12, 0.1, black, sd * 0.6, 2.67, 2.75);
    boxAt(g, 0.18, 0.08, 0.02, mat.glow, sd * 0.6, 2.67, 2.81);
  }
  boxAt(g, 0.55, 0.12, 0.5, M(0x1a1c20, { roughness: 0.7 }), 0, 2.66, 1.0);
  for (let k = 0; k < 5; k++) boxAt(g, 0.5, 0.02, 0.02, chrome, 0, 2.73, 0.8 + k * 0.1);
  for (const [x, z, h] of [[0.55, 0.0, 0.8], [-0.55, 1.6, 0.5]]) meshIn(g, new THREE.CylinderGeometry(0.006, 0.01, h, 4), black, x, 2.6 + h / 2, z);
  meshIn(g, new THREE.CylinderGeometry(0.07, 0.08, 0.13, 12).rotateX(Math.PI / 2), chrome, -1.05, 2.15, -1.5);
  meshIn(g, new THREE.CircleGeometry(0.06, 12), mat.glow, -1.05, 2.15, -1.57, Math.PI);
  const bar = lightBar(g, 2.6, -1.0, 1.6, 0xff2020, 0x2a5cff);
  for (const z of [-1.9, 1.9]) boxIn(g, -0.74, 0.74, 0.4, 0.86, z - 0.48, z + 0.48, M(0x0c0d0f, { roughness: 0.9 }));   // geschlossene Radhaeuser
  mergeStatic(g);
  const wheels = [[-0.88, -1.9, true], [0.88, -1.9, true], [-0.88, 1.9, false], [0.88, 1.9, false]].map(([x, z, f]) => addWheel(g, x, z, 0.38, 0.26, f, tireM, rimM, 0,
    24));
  for (const w of wheels) sedanCap(w, 0.26, 0x2a2c30, 0xc8ccd0, 6);
  return { g, wheels, beacon: bar };
}

// Fahrwerte und Klang
const SPEC_POLIZEIVAN = {
  wheels: [[-0.88, -1.9], [0.88, -1.9], [-0.88, 1.9], [0.88, 1.9]], wb: 3.8, track: 1.76, pts: [-2.3, -0.8, 0.8, 2.3], R: 1.05, bodyH: 2.7, maxF: 36.1,
  acc: 9, steer: 0.62, camD: 10, camH: 1.8, seat: [-0.45, 1.75, -1.45]
};
