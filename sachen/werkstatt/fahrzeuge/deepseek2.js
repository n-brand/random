// DeepSeek Concept Car, Fassung 2: die Tiefsee. Mitternachtsblau, lange Haube, Kiemen hinter den Vorderraedern, Fluegel als Schwanzflosse, Leuchtringe.
// f = vorne (z = -f), y = hoch, x = rechts; Bausatz: kern/karosserie.js und kern/autoteile.js
"use strict";
function* buildDeepSeek2T() {
  const g = new THREE.Group(), env = mbUmgebung(), { phy, std, leucht } = c2Mat(env), FV = 1.52, FH = -1.42, RV = 0.35, RH = 0.365;
  const ST = [
    [2.25, 0], [2.27, 0.22], [2.37, 0.46], [2.42, 0.67], [2.33, 0.87], [2.1, 0.97], [1.8, 1.0], [1.52, 1.01], [1.15, 0.99], [0.75, 0.96], [0.35, 0.945], [-0.05, 0.95],
    [-0.4, 0.97], [-0.75, 1.0], [-1.1, 1.025], [-1.42, 1.03], [-1.75, 1.02], [-2.05, 0.985], [-2.3, 0.9], [-2.44, 0.72], [-2.5, 0.46], [-2.52, 0.22], [-2.52, 0]
  ];
  const KEY = {
    0: [[0.11, 0.08], [0.15, 0.11], [0.22, 0.17], [0.31, 0.17], [0.39, 0.06], [0.45, 0.01], [0.495, 0.03], [0.53, 0.09], [0.555, 0.17]],
    1: [[0.11, 0.08], [0.15, 0.11], [0.22, 0.17], [0.31, 0.17], [0.395, 0.06], [0.455, 0.01], [0.5, 0.03], [0.54, 0.09], [0.565, 0.17]],
    2: [[0.11, 0.1], [0.15, 0.09], [0.23, 0.09], [0.32, 0.08], [0.41, 0.02], [0.475, 0.004], [0.53, 0.035], [0.572, 0.095], [0.6, 0.17]],
    3: [[0.11, 0.13], [0.15, 0.08], [0.24, 0.03], [0.33, 0.008], [0.42, 0], [0.49, 0.012], [0.55, 0.045], [0.595, 0.1], [0.625, 0.17]],
    5: [[0.115, 0.11], [0.155, 0.06], [0.25, 0.022], [0.36, 0.005], [0.47, 0], [0.59, 0.014], [0.68, 0.05], [0.73, 0.105], [0.75, 0.175]],
    7: [[0.12, 0.1], [0.16, 0.05], [0.26, 0.02], [0.38, 0.004], [0.5, 0], [0.665, 0.015], [0.77, 0.055], [0.825, 0.11], [0.845, 0.19]],
    9: [[0.12, 0.06], [0.16, 0.02], [0.25, 0.045], [0.37, 0.065], [0.5, 0.04], [0.655, 0.016], [0.755, 0.045], [0.805, 0.095], [0.825, 0.16]],
    11: [[0.12, 0.05], [0.16, 0.012], [0.25, 0.055], [0.37, 0.085], [0.51, 0.055], [0.67, 0.014], [0.775, 0.042], [0.825, 0.09], [0.845, 0.155]],
    13: [[0.12, 0.06], [0.16, 0.02], [0.26, 0.05], [0.39, 0.06], [0.54, 0.03], [0.71, 0.01], [0.825, 0.045], [0.88, 0.095], [0.9, 0.165]],
    15: [[0.12, 0.1], [0.165, 0.05], [0.28, 0.02], [0.42, 0.004], [0.58, 0], [0.77, 0.016], [0.88, 0.058], [0.935, 0.115], [0.95, 0.2]],
    17: [[0.15, 0.13], [0.2, 0.07], [0.31, 0.03], [0.44, 0.008], [0.6, 0], [0.775, 0.018], [0.88, 0.055], [0.925, 0.105], [0.94, 0.18]],
    19: [[0.21, 0.22], [0.26, 0.14], [0.36, 0.06], [0.47, 0.025], [0.61, 0.008], [0.75, 0.008], [0.84, 0.022], [0.88, 0.045], [0.9, 0.11]],
    22: [[0.26, 0.26], [0.3, 0.19], [0.385, 0.11], [0.48, 0.07], [0.61, 0.04], [0.74, 0.015], [0.83, 0.005], [0.87, 0.008], [0.89, 0.07]]
  };
  const F = c2Flaeche(ST, KEY, 1.7, -2.05, mbKurve([[1.7, 0.652], [1.5, 0.685], [1.0, 0.755], [0.6, 0.8], [0, 0.85], [-0.8, 0.905], [-1.5, 0.925], [-2.05, 0.905]]), 0.6),
    A = kb2Auto(F), { pkt, stelle, oben, sF, tY, sM, tM } = F, { gitter, flaeche, vP, band, linie, vX, hX, st, feld, geoZu, tafel } = A;
  const lack = phy(0x0c2350, { metalness: 0.8, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.02 }, 1.1),
    akz = phy(0x070d17, { metalness: 0.5, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05 }, 0.75), chrom = std(0xdce6f0, { metalness: 1, roughness: 0.08 }, 1),
    felge = std(0x12a7e8, { metalness: 0.85, roughness: 0.2 }, 0.95), stahl = std(0xa9aeb4, { metalness: 0.9, roughness: 0.3 }, 0.8);
  const dunkel = M(0x05080d, { roughness: 0.88 }), kohle = std(0x0b1018, { metalness: 0.35, roughness: 0.5 }, 0.35),
    glas = phy(0x06202e, { metalness: 0.4, roughness: 0.03, transparent: true, opacity: 0.55, depthWrite: false }, 1.35), cyan = leucht(0x00c0ff, 1.35),
    kopf = new THREE.MeshBasicMaterial({ color: 0xb8f4ff }), rot = leucht(0xff2255, 1.4),
    lampe = phy(0x05080d, { metalness: 0.5, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02 }, 1.1), innen = M(0x121a24, { roughness: 0.75, emissive: 0x04070b }),
    sitz = M(0x24405e, { roughness: 0.65, emissive: 0x060c12 }), himmel = M(0x2a3a4c, { roughness: 0.95, emissive: 0x0d151e });
  const K = c2Kanzel(
    F,
    [
      [1.11, 0.02, 0.67, 0.675], [1.095, 0.24, 0.67, 0.7], [0.96, 0.44, 0.71, 0.797], [0.7, 0.58, 0.745, 0.925], [0.36, 0.665, 0.77, 1.07], [0.0, 0.7, 0.79, 1.155],
      [-0.35, 0.695, 0.81, 1.17], [-0.75, 0.64, 0.83, 1.135], [-1.15, 0.54, 0.84, 1.065], [-1.5, 0.42, 0.835, 0.985], [-1.8, 0.27, 0.82, 0.92], [-1.98, 0.12, 0.8, 0.86],
      [-2.0, 0.02, 0.8, 0.805]
    ],
    0
  );
  yield;
  const kv = 0.96, kh = -0.9, kante = f => f > kv || f < kh ? 0 : Math.max(0.02, K.xk(f) - 0.02);
  A.rumpf({
    raeder: [[FV, RV, RV + 0.036], [FH, RH, RH + 0.036]], kante, mitteS: 8.2, kanteM: lack, dunkel, xi: [0.6, 0.6], y0: 0.13, n: [18, 22, 10, 40, 18, 22],
    sx: [1.55, 18.4], tx: [0.7, 0.9, 2.75, 4.2], baender: [[0, 0.7, 3, akz], [0.7, 4.2, 14, lack], [4.2, 7.2, 12, lack], [7.2, tM, 11, lack]],
    wahl: (s, t, m) => (s < 1.55 && t > 0.9 && t < 2.75) || (s > 18.4 && t > 0.7 && t < 4.2) ? c2Wabe() : m
  });
  yield;
  // Glas ringsum, Dach in Wagenfarbe
  const vR = f => Math.max(0.05, K.vk(f) - 0.07), vU = f => Math.min(1, K.vk(f) + 0.1);
  c2Haut(A, K, akz, K.f0 - 0.004, 0.88, 0, vU, 5, 14); c2Haut(A, K, glas, 0.88, -0.84, 0, vR, 34, 14); yield;
  c2Haut(A, K, akz, 0.88, -0.84, vR, vU, 34, 3); c2Haut(A, K, akz, -0.84, K.f1 + 0.004, 0, vU, 26, 16); yield;
  {
    const vD = f => 0.24 + 0.18 * Math.sin(clamp01((0.06 - f) / 0.5) * Math.PI / 2) ** 0.7 - 0.05 * sst(-0.45, -0.84, f);
    c2Haut(A, K, lack, 0.06, -0.85, 0, vD, 16, 6, { off: 0.004 });
    c2Haut(A, K, himmel, 0.06, -0.85, 0, vD, 16, 6, { off: -0.016, um: true });
  }
  c2Rahmen(A, K, innen, 0.88, -0.9, vR, vU, [[-0.76, -0.9]]); yield;
  // Motorabdeckung mit vier Lamellen
  for (let k = 0; k < 4; k++) {
    const fa = -0.96 - k * 0.18;
    A.flaeche(
      akz, 5, 12, (u, v) => { const f = fa - 0.135 * u, p = K.P(K.uf(f), v * (vR(f) - 0.06)); return [p[0], p[1] + 0.004 + 0.028 * u, p[2]]; }, { seiten: 2, um: true }
    );
    yield;
    A.flaeche(
      dunkel, 1, 12, (u, v) => { const f = fa - 0.135, p = K.P(K.uf(f), v * (vR(f) - 0.06)); return [p[0], p[1] + 0.032 - 0.03 * u, p[2]]; }, { seiten: 2, um: true }
    );
  }
  // Bug: Leuchtring als Emblem ueber dem Maul, schmale Augen auf den beiden Lappen, Lichtkante an der Lippe
  {
    const [s, t] = [0, tY(0, 0.485, 3, 8)], m = c2Auf(F, s, t, 0.004);
    geoZu(chrom, new THREE.CylinderGeometry(0.066, 0.066, 0.01, 40).rotateX(Math.PI / 2).applyMatrix4(m));
    geoZu(akz, new THREE.CylinderGeometry(0.052, 0.052, 0.003, 36).rotateX(Math.PI / 2).translate(0, 0, 0.0066).applyMatrix4(m));
    geoZu(cyan, new THREE.TorusGeometry(0.059, 0.0055, 10, 44).translate(0, 0, 0.007).applyMatrix4(m));
    const w = Array.from({ length: 30 }, (_, k) => { const a = k / 29; return [lerp(-0.036, 0.036, a), 0.012 * Math.sin(a * Math.PI * 2)]; });
    for (const y of [-0.012, 0.012])
      geoZu(cyan, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(w.map(([x, q]) => new THREE.Vector3(x, q + y, 0.0095))), 30, 0.0032, 6, false).applyMatrix4(m));
  }
  {
    const a = vX(0.44, 0.5), b = sF(1.98, 4.6, 1, 7),
      L = (d, h) => mbLin(0, 1, 26).map(k => { const s = lerp(a, b, k); return [s, tY(s, lerp(0.478, 0.62, k ** 1.3) + d, 0, 9)]; });
    linie(lampe, L(0), k => 0.05 * (1 - 0.55 * k), 0.0035); linie(cyan, L(0.012).map(q => q), k => 0.01, 0.0062);
    linie(kopf, L(-0.006).slice(3, 15), k => 0.014 * Math.min(1, 6 * Math.min(k, 1 - k) + 0.2), 0.0066);
  }
  c2Lippe(A, F, kohle, 0, 4.8, { o: u => lerp(0.055, 0.035, u), y0: u => 0.078 + 0.03 * u ** 3, y1: u => 0.094 + 0.03 * u ** 3, kante: cyan, kb: 0.007 });
  yield;
  // Kiemen hinter dem Vorderrad: fuenf geschwungene Schlitze mit Licht darin
  for (let k = 0; k < 5; k++) {
    const L = mbLin(0, 1, 12).map(u => stelle(1.02 - k * 0.088 - 0.1 * u - 0.05 * Math.sin(u * Math.PI), lerp(0.7 - k * 0.012, 0.36 + k * 0.03, u))),
      b = q => 0.034 * Math.sin(Math.min(1, Math.max(0.02, q)) * Math.PI) ** 0.55;
    linie(dunkel, L, b, 0.003); linie(cyan, L.slice(1, -1), q => 0.007 * Math.sin((0.08 + 0.84 * q) * Math.PI) ** 0.5, 0.0055);
  }
  // Seite: Lichtlinie am Schweller, Tuerfuge, Einlass vor dem Hinterrad, Spiegel
  c2Lippe(A, F, kohle, stelle(1.1, 0.2)[0], stelle(-0.98, 0.2)[0], { o: u => lerp(0.014, 0.05, u ** 1.5), y0: 0.098, y1: 0.114, n: 26, kante: cyan, kb: 0.006 });
  yield;
  {
    const L = kb2Rund(
      [[0.46, 0.8], [0.44, 0.62], [0.42, 0.42], [0.36, 0.26], [0.2, 0.2], [-0.2, 0.19], [-0.5, 0.2], [-0.64, 0.27], [-0.69, 0.48], [-0.68, 0.72], [-0.64, 0.87]], 2, false
    ).map(([f, y]) => stelle(
      f, y
    ));
    linie(dunkel, L, 0.007, 0.0015);
    for (const f of [0.44, -0.64]) linie(dunkel, mbLin(0, 1, 5).map(k => oben(f, lerp(0.83, K.xk(f) + 0.01, k))), 0.007, 0.0015);
  }
  {
    const a = stelle(-0.74, 0.5)[0], b = stelle(-0.965, 0.5)[0];
    linie(akz, feld(c2Wabe(), a, b, u => lerp(0.4, 0.33, u), u => lerp(0.62, 0.74, u), 0.004, 0.03, 12, 2, true), 0.012, 0.007, 2, true);
    for (const k of [0.35, 0.65]) { const s = lerp(a, b, k); linie(lack, mbLin(lerp(0.4, 0.33, k), lerp(0.62, 0.74, k), 6).map(y => st(s, y)), 0.012, 0.014); }
  }
  c2Spiegel(A, lack, akz, chrom, 0.79, 0.855, 0.5, 0.96, 0.955, 0.44); yield;
  // Heck: Leuchtband ueber die ganze Breite, cyan Linie darunter, Schrift, Diffusor mit fuenf Finnen, Kennzeichen
  {
    const a = sF(-2.18, 4.9, 12, sM - 1); linie(lampe, mbLin(a, sM, 44).map(s => st(s, 0.79)), 0.058, 0.004);
    linie(rot, mbLin(a + 0.05, sM, 44).map(s => st(s, 0.795)), 0.024, 0.0068);
    linie(cyan, mbLin(a + 0.4, sM, 40).map(s => st(s, 0.752)), 0.006, 0.0068); const [m, q] = c2Schrift("DEEPSEEK", "#cfe9f7", 0.46);
    geoZu(m, q.applyMatrix4(c2Auf(F, sM, tY(sM, 0.665, 0, 7), 0.006)));
  }
  c2Diffusor(A, kohle, cyan, { f0: -1.78, f1: -2.54, y0: 0.13, y1: 0.33, b: 0.7, finnen: [-0.65, -0.35, 0, 0.35, 0.65], h: 0.14 });
  {
    const kz = M(
      0xffffff,
      {
        roughness: 0.45,
        map: tafel(512, 128, (c, w, h) => {
          c.fillStyle = "#e9ebec"; c.fillRect(0, 0, w, h); c.strokeStyle = "#15171b"; c.lineWidth = 6; c.strokeRect(5, 5, w - 10, h - 10);
          c.fillStyle = "#15171b"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "800 78px system-ui, sans-serif";
          c.fillText("GC 1000", w / 2, h / 2 + 4);
        })
      }
    );
    geoZu(akz, mbQuader(0.42, 0.115, 0.02, 0.004).clone().translate(0, 0.44, 2.452));
    geoZu(kz, new THREE.PlaneGeometry(0.4, 0.1).translate(0, 0.44, 2.4635));
  }
  yield;
  // Heckfluegel als Schwanzflosse: zwei geschwungene Blaetter auf einem Stiel, der aus der Abdeckung waechst
  {
    const fy = u => 1.17 + 0.03 * Math.sin(u * 2.4) - 0.02 * u ** 4, vk = u => -2.02 - 0.06 * u - 0.34 * u ** 2.3,
      hk = u => -2.36 - 0.13 * Math.sin(Math.min(1, u * 1.9) * Math.PI / 2) + 0.03 * u - 0.0 * u - 0.1 * u ** 3, c = u => Math.max(0.012, vk(u) - hk(u));
    c2Fluegel(A, lack, { b: 0.98, y: fy, f: vk, c, a: () => 0.1, d: 0.13, w: 0.05, n: 30 });
    band(cyan, mbLin(0, 0.985, 34).map(u => { const y = fy(u) + c(u) * 0.05, f = hk(u) - 0.0015; return [[0.98 * u, y, -f], [0, 0.25, 0.97]]; }), 0.007);
    A.S.put(
      lack,
      kb2Wulst([[0, 0, 0, 0, 0.09, 0.3], [0.45, 0.12, 0, 0, 0.06, 0.22], [1, 0.3, 0, 0, 0.05, 0.24]], { n: 14, m: 22, k: 2.4 }).rotateX(Math.PI / 2 - 0.45).translate(
        0, 0.875, 1.98
      )
    );
  }
  const anzeige = c2Cockpit(
    g, A, K,
    { dunkel, innen, akzent: cyan, sitz, schirmFarbe: "#00c8ff", sitze: [[-0.34, -0.32], [0.34, -0.32]], fahrer: -0.34, fv: kv, fh: kh, brett: 0.3, name: "DEEPSEEK" }
  );
  yield;
  // Felge wie eine Schiffsschraube: sieben gewundene Blaetter, Leuchtring aussen
  const stil = (A, R, h) => {
    c2Horn(A, felge, R, h);
    A.geoZu(cyan, new THREE.TorusGeometry(R * 0.955, 0.0055, 8, 60).rotateY(Math.PI / 2).translate(h + 0.0085, 0, 0));
    for (let k = 0; k < 7; k++)
      c2Speiche(
        A, felge, 0.05, R * 0.9, u => k / 7 * Math.PI * 2 + 0.75 * u ** 1.3, u => 0.36 - 0.16 * u + 0.05 * u * u, u => h - 0.016 - 0.04 * (1 - u) ** 2,
        { wolb: 0.018, n: 14 }
      );
    A.dreh(chrom, [[0.052, h - 0.08], [0.052, h - 0.05], [0.036, h - 0.022], [0.014, h - 0.008], [0, h - 0.006]], 30);
  };
  A.S.fertig(g, m => !m.isMeshBasicMaterial && !m.transparent);
  const wheels = c2Raeder(
    g, A, [[-0.858, FV, RV, 0.265, true], [0.858, FV, RV, 0.265, true], [-0.848, FH, RH, 0.33, false], [0.848, FH, RH, 0.33, false]],
    {
      stil, bett: std(0x10141a, { metalness: 0.7, roughness: 0.4, side: THREE.DoubleSide }, 0.4), scheibe: std(0x4a4d52, { metalness: 0.6, roughness: 0.5 }, 0.5),
      zange: std(0xb01840, { metalness: 0.5, roughness: 0.35 }, 0.6), stahl
    }
  );
  yield; anzeige(wheels, RV);
  return { g, wheels };
}
const SPEC_DEEPSEEK2 = {
  wheels: [[-0.858, -1.52], [0.858, -1.52], [-0.848, 1.42], [0.848, 1.42]], wb: 2.94, track: 1.71, pts: [-1.6, 0, 1.65], R: 1.08, bodyH: 1.2, maxF: 47.2, acc: 18,
  steer: 0.68, jump: true, camD: 8.8, camH: 1.2, seat: [-0.34, 1.0, 0.52]
};
