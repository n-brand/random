// Werkstatt – Blaulicht und Beschriftung fuer Einsatzfahrzeuge: LED-Felder unter farbigen Hauben, Leuchten, Netze, Schriften.
"use strict";

// Gitter mit gegebenen Normalen; die sichtbare Seite ergibt sich daraus
const pol2Netz = (A, m, ni, nj, fn, seiten = 2) => {
  const i = ni >> 1, j = nj >> 1, a = fn(i, j), b = fn(i, j + 1)[0], c = fn(i + 1, j + 1)[0], x = av2Kreuz(av2Minus(b, a[0]), av2Minus(c, a[0]));
  A.gitter(m, ni, nj, fn, seiten, x[0] * a[1][0] + x[1] * a[1][1] + x[2] * a[1][2] < 0);
};
// Schrift in ein Feld einpassen; Rand = [Farbe, Breite]
const pol2Text = (c, s, x, y, px, max, farbe, rand, stil = "900") => {
  do {
    c.font = `${stil} ${px}px "Arial Black", Arial, sans-serif`;
    px -= 2;
  } while (c.measureText(s).width > max && px > 8);
  c.textAlign = "center";
  c.textBaseline = "middle";
  if (rand) {
    c.lineJoin = "round";
    c.lineWidth = rand[1];
    c.strokeStyle = rand[0];
    c.strokeText(s, x, y);
  }
  c.fillStyle = farbe;
  c.fillText(s, x, y);
};
// Maschengitter (Trennwand) und Prismen (Leuchtenglas), je einmal gezeichnet
const POL2 = {};
const pol2Einmal = (k, bau) => POL2[k] || (POL2[k] = bau());
const pol2Prisma = (k, a, b) => pol2Einmal("prisma" + k, () => canvasTex(128, 128, c => {
  c.fillStyle = a;
  c.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const v = c.createRadialGradient(i * 16 + 6, j * 16 + 5, 1, i * 16 + 8, j * 16 + 8, 10);
    v.addColorStop(0, b);
    v.addColorStop(1, a);
    c.fillStyle = v;
    c.fillRect(i * 16 + 1, j * 16 + 1, 14, 14);
  }
}, 1 / 0.1, 1 / 0.1));
// Leuchtenglas mit Prismen: Farbe a, Glanzpunkte b, e = Leuchten
const pol2Leuchte = (env, k, a, b, em, e) => {
  const t = pol2Prisma(k, a, b), m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: t, emissive: em, emissiveMap: t, emissiveIntensity: e, roughness: 0.2,
    clearcoat: 1, clearcoatRoughness: 0.03, envMap: env, envMapIntensity: 0.9 });
  m.userData.env0 = 0.9;
  m.userData.em = [e, e * 1.8];
  return m;
};
// ==== Polizei-Ausruestung (auch fuer Van, Pickup und Motorrad) ====
// Blinkstoffe wie beim bisherigen Modell: beacon = [rot, blau], die Fahrschleife schaltet emissiveIntensity zwischen 0,2 und 2,6; die farbigen Hauben leuchten schwaecher mit (Kopplung in pol2Blitz)
function pol2BlitzStoffe(env) {
  const punkte = pol2Einmal("led", () => canvasTex(192, 64, (c, w, h) => {
    c.fillStyle = "#15161a";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
      const x = 16 + i * 32, y = 16 + j * 32, v = c.createRadialGradient(x, y, 1, x, y, 13);
      v.addColorStop(0, "#ffffff");
      v.addColorStop(0.55, "#d8d8d8");
      v.addColorStop(1, "#5a5a5e");
      c.fillStyle = v;
      c.beginPath();
      c.arc(x, y, 13, 0, 7);
      c.fill();
    }
  }));
  const led = (a, e) => new THREE.MeshStandardMaterial({ color: a, emissive: e, emissiveIntensity: 0.2, map: punkte, emissiveMap: punkte, roughness: 0.25,
    metalness: 0.1 }), haube = (a, e) => {
    const m = new THREE.MeshPhysicalMaterial({ color: a, transparent: true, opacity: 0.5, emissive: e, emissiveIntensity: 0.05, roughness: 0.06, clearcoat: 1,
      clearcoatRoughness: 0.02, envMap: env, envMapIntensity: 1.2, depthWrite: false });
    m.userData.env0 = 1.2;
    return m;
  };
  return { rotL: led(0xff5040, 0xff4a38), blauL: led(0x5a80ff, 0x5a8cff), rotH: haube(0xd01410, 0xff1a10), blauH: haube(0x1236c8, 0x1a48ff) };
}
const pol2Blitz = (g, B) => {
  g.traverse(o => {
    if (!o.isMesh) return;
    const q = o.material === B.rotH ? B.rotL : o.material === B.blauH ? B.blauL : null;
    if (!q) return;
    const alt = o.onBeforeRender;
    o.onBeforeRender = function (...a) {
      this.material.emissiveIntensity = 0.03 + (q.emissiveIntensity - 0.2) * 0.8;
      alt.apply(this, a);
    };
  });
  return [B.rotL, B.blauL];
};
