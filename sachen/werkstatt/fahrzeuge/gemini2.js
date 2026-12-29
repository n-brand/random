// Gemini Concept GT, Fassung 2: der Zwilling. Kurzer Bug, Glaskanzel mit Doppelblase bis ins Heck, alles paarweise, blaue Felgen.
// f = vorne (z = -f), y = hoch, x = rechts; Bausatz: kern/karosserie.js und kern/autoteile.js
"use strict";
function* buildGemini2T() {
  const g = new THREE.Group(), env = mbUmgebung(), { phy, std, leucht } = c2Mat(env), FV = 1.4, FH = -1.36, RV = 0.345, RH = 0.36;
  const ST = [
    [2.34, 0], [2.335, 0.32], [2.3, 0.6], [2.2, 0.83], [1.98, 0.95], [1.7, 0.99], [1.4, 1.0], [1.08, 0.99], [0.75, 0.965], [0.4, 0.95], [0.05, 0.945], [-0.25, 0.95],
    [-0.5, 0.96], [-0.6, 0.965], [-0.635, 0.985], [-0.75, 0.995], [-1.05, 1.01], [-1.36, 1.015], [-1.7, 1.005], [-2.0, 0.97], [-2.18, 0.9], [-2.265, 0.74], [-2.29, 0.48],
    [-2.3, 0.24], [-2.3, 0]
  ];
  const KEY = {
    0: [[0.108, 0.1], [0.145, 0.14], [0.235, 0.19], [0.335, 0.14], [0.395, 0.02], [0.44, 0], [0.49, 0.04], [0.53, 0.11], [0.56, 0.19]],
    2: [[0.108, 0.1], [0.145, 0.14], [0.235, 0.19], [0.335, 0.14], [0.4, 0.02], [0.45, 0], [0.505, 0.04], [0.55, 0.1], [0.58, 0.18]],
    3: [[0.108, 0.1], [0.145, 0.13], [0.235, 0.17], [0.34, 0.12], [0.42, 0.015], [0.475, 0], [0.54, 0.035], [0.595, 0.09], [0.63, 0.16]],
    4: [[0.115, 0.1], [0.155, 0.07], [0.25, 0.05], [0.36, 0.02], [0.46, 0], [0.56, 0.01], [0.645, 0.04], [0.695, 0.09], [0.725, 0.16]],
    5: [[0.13, 0.1], [0.17, 0.05], [0.27, 0.02], [0.38, 0.005], [0.5, 0], [0.63, 0.012], [0.715, 0.045], [0.765, 0.1], [0.785, 0.17]],
    6: [[0.13, 0.09], [0.17, 0.045], [0.27, 0.02], [0.38, 0.005], [0.5, 0], [0.655, 0.015], [0.75, 0.055], [0.8, 0.11], [0.815, 0.185]],
    8: [[0.13, 0.06], [0.17, 0.02], [0.26, 0.05], [0.38, 0.07], [0.52, 0.045], [0.66, 0.02], [0.745, 0.05], [0.79, 0.1], [0.805, 0.165]],
    10: [[0.13, 0.05], [0.17, 0.01], [0.26, 0.06], [0.385, 0.1], [0.525, 0.07], [0.675, 0.02], [0.765, 0.045], [0.81, 0.09], [0.825, 0.15]],
    12: [[0.13, 0.05], [0.17, 0.012], [0.26, 0.09], [0.395, 0.155], [0.54, 0.125], [0.7, 0.025], [0.8, 0.04], [0.845, 0.085], [0.86, 0.15]],
    13: [[0.13, 0.055], [0.17, 0.015], [0.26, 0.11], [0.4, 0.175], [0.55, 0.145], [0.71, 0.03], [0.815, 0.04], [0.86, 0.085], [0.875, 0.15]],
    14: [[0.13, 0.06], [0.17, 0.025], [0.265, 0.03], [0.405, 0.01], [0.555, 0], [0.72, 0.01], [0.825, 0.045], [0.87, 0.09], [0.885, 0.155]],
    17: [[0.13, 0.1], [0.17, 0.05], [0.28, 0.025], [0.42, 0.005], [0.58, 0], [0.76, 0.02], [0.865, 0.06], [0.91, 0.115], [0.925, 0.19]],
    19: [[0.17, 0.12], [0.22, 0.07], [0.32, 0.03], [0.45, 0.01], [0.6, 0], [0.76, 0.02], [0.855, 0.05], [0.895, 0.1], [0.91, 0.17]],
    21: [[0.22, 0.22], [0.27, 0.15], [0.36, 0.08], [0.47, 0.05], [0.6, 0.025], [0.74, 0.01], [0.825, 0.005], [0.865, 0.015], [0.89, 0.08]],
    24: [[0.26, 0.26], [0.3, 0.21], [0.38, 0.14], [0.48, 0.11], [0.6, 0.08], [0.73, 0.035], [0.815, 0.005], [0.858, 0], [0.885, 0.06]]
  };
  const F = c2Flaeche(ST, KEY, 1.95, -1.95, mbKurve([[1.95, 0.6], [1.6, 0.645], [1.2, 0.71], [0.8, 0.765], [0, 0.84], [-0.8, 0.9], [-1.4, 0.915], [-1.95, 0.895]])),
    A = kb2Auto(F), { pkt, stelle, oben, sF, tY, sM, tM } = F, { gitter, flaeche, vP, band, linie, vX, hX, st, feld, geoZu, kasten, tafel } = A;
  const lack = phy(0x1b2130, { metalness: 0.78, roughness: 0.27, clearcoat: 1, clearcoatRoughness: 0.02 }, 1.05),
    akz = phy(0x0b0d12, { metalness: 0.45, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.05 }, 0.8), chrom = std(0xe8eaec, { metalness: 1, roughness: 0.1 }, 1),
    blau = phy(0x1a8cff, { metalness: 0.75, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.03 }, 0.95),
    stahl = std(0xa9aeb4, { metalness: 0.9, roughness: 0.3 }, 0.8);
  const dunkel = M(0x08090b, { roughness: 0.88 }), glas = phy(0x0d1722, { metalness: 0.4, roughness: 0.03, transparent: true, opacity: 0.55, depthWrite: false }, 1.35),
    licht = new THREE.MeshBasicMaterial({ color: 0xf2f8ff }), rot = leucht(0xff2a1c, 1.3),
    lampe = phy(0x07090d, { metalness: 0.5, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02 }, 1.1), innen = M(0x15171c, { roughness: 0.75, emissive: 0x040507 }),
    sitz = M(0x23262e, { roughness: 0.7, emissive: 0x07080a }), kohle = std(0x121417, { metalness: 0.35, roughness: 0.52 }, 0.35),
    stern = leucht(0x9ecbff, 0.9, { metalness: 0.3 });
  const K = c2Kanzel(
    F,
    [
      [1.35, 0.02, 0.61, 0.615], [1.335, 0.24, 0.61, 0.64], [1.22, 0.44, 0.65, 0.738], [0.98, 0.585, 0.69, 0.865], [0.65, 0.685, 0.725, 1.03],
      [0.25, 0.735, 0.755, 1.145], [-0.15, 0.735, 0.78, 1.165], [-0.55, 0.69, 0.8, 1.125], [-0.95, 0.59, 0.81, 1.05, 0.7], [-1.35, 0.46, 0.81, 0.975, 0.2],
      [-1.65, 0.33, 0.79, 0.905, 0], [-1.85, 0.2, 0.77, 0.85, 0], [-1.88, 0.02, 0.77, 0.78, 0]
    ],
    0.03
  );
  yield;
  const kv = 1.2, kh = -0.72, kante = f => f > kv || f < kh ? 0 : Math.max(0.02, K.xk(f) - 0.02);
  A.rumpf({
    raeder: [[FV, RV, RV + 0.036], [FH, RH, RH + 0.036]], kante, mitteS: 7.6, kanteM: lack, dunkel, xi: [0.6, 0.6], y0: 0.13, n: [16, 22, 10, 40, 16, 22],
    sx: [12.05, 12.95, 3.3, 20.6], tx: [0.75, 1.15, 2.7, 3.9, 4.6], baender: [[0, 0.75, 3, akz], [0.75, 4.2, 14, lack], [4.2, 7.2, 12, lack], [7.2, tM, 11, lack]],
    wahl: (s, t, m) => (s > 12.05 && s < 12.95 && t > 1.15 && t < 3.9) || (s < 3.3 && t > 0.75 && t < 2.7) || (s > 20.6 && t > 0.75 && t < 4.6) ? c2Wabe() : m
  });
  yield;
  // Kanzel: Glas bis zur B-Saeule, dahinter schwarze Motorabdeckung mit Lamellen, dunkler Rand
  const vR = f => Math.max(0.05, K.vk(f) - 0.075), vU = f => Math.min(1, K.vk(f) + 0.1);
  c2Haut(A, K, akz, K.f0 - 0.004, 1.14, 0, vU, 5, 14); c2Haut(A, K, glas, 1.14, -0.6, 0, vR, 34, 14); yield;
  c2Haut(A, K, akz, 1.14, -0.6, vR, vU, 34, 3); c2Haut(A, K, akz, -0.6, K.f1 + 0.004, 0, vU, 26, 16); yield;
  // Scheibe vorne ungeteilt, Buegel und Mittelsteg dahinter
  c2Haut(A, K, akz, 0.24, 0.18, 0, vR, 1, 16, { off: 0.003 }); c2Haut(A, K, akz, 0.2, -0.6, 0, 0.05, 16, 1, { off: 0.003 });
  c2Rahmen(A, K, innen, 1.14, -0.72, vR, vU, [[0.235, 0.175], [-0.56, -0.72]]);
  c2Haut(A, K, innen, 0.2, -0.6, 0, 0.055, 14, 1, { off: -0.012, um: true }); yield;
  // Lamellen ueber dem Motor
  for (let k = 0; k < 5; k++) {
    const fa = -0.78 - k * 0.165;
    A.flaeche(
      akz, 5, 12, (u, v) => { const f = fa - 0.125 * u, p = K.P(K.uf(f), v * (vR(f) - 0.05)); return [p[0], p[1] + 0.004 + 0.026 * u, p[2]]; }, { seiten: 2, um: true }
    );
    A.flaeche(
      dunkel, 1, 12, (u, v) => { const f = fa - 0.125, p = K.P(K.uf(f), v * (vR(f) - 0.05)); return [p[0], p[1] + 0.03 - 0.028 * u, p[2]]; }, { seiten: 2, um: true }
    );
    yield;
  }
  // Bug: Frontlippe, je zwei senkrechte Leitbleche im Einlass, Doppel-Lichtlinien mit zwei Linsen, Emblem, zwei Luftschaechte auf der Haube
  c2Lippe(A, F, kohle, 0, 4.7, { o: u => lerp(0.055, 0.035, u), y0: u => 0.078 + 0.03 * u ** 3, y1: u => 0.094 + 0.03 * u ** 3, kante: blau, kb: 0.008 });
  for (const x of [0.42, 0.485]) geoZu(akz, mbPrisma([[2.292, 0.4], [2.18, 0.4], [2.15, 0.1], [2.268, 0.1], [2.24, 0.25]], x - 0.006, x + 0.006, 0.002), 2);
  yield;
  {
    const a = vX(0.4, 0.5), b = sF(1.93, 4.2, 1, 7);
    for (const t of [4.35, 4.95]) {
      linie(lampe, mbLin(a, b, 26).map(s => [s, t]), 0.036, 0.004);
      linie(licht, mbLin(a + 0.05, b - 0.05, 26).map(s => [s, t]), 0.012, 0.0065);
    }
    for (const k of [0.3, 0.42]) {
      const s = lerp(a, b, k), [p, n] = vP(s, 4.65, 0.004); geoZu(lampe, new THREE.SphereGeometry(0.021, 16, 10).translate(...p), 2);
      geoZu(licht, new THREE.SphereGeometry(0.0125, 12, 8).translate(...p.map((v, i) => v + n[i] * 0.011)), 2);
    }
  }
  // zwei Sterne: grosser und kleiner Zwilling
  {
    const st4 = (R, n = 48) => Array.from(
      { length: n }, (_, k) => { const a = k / n * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); return [R * c * c * c, R * q * q * q]; }
    ),
      m = c2Auf(F, 0, 5.05, 0.002);
    geoZu(stern, c2Form(st4(0.05), 0.004).translate(-0.012, 0, 0).applyMatrix4(m));
    geoZu(stern, c2Form(st4(0.024), 0.004).translate(0.042, 0.03, 0).applyMatrix4(m));
  }
  for (let k = 0; k < 4; k++)
    flaeche(k ? akz : dunkel, 8, 3, (u, v) => {
      const x = lerp(0.2, 0.42, u), f = (k ? 1.76 - k * 0.07 - 0.05 * v : 1.765 - 0.27 * v) - 0.18 * (u - 0.5) ** 2, [s, t] = oben(f, x),
        q = vP(s, t, k ? 0.004 + 0.014 * v : 0.0025)[0];
      return q;
    }, { seiten: 2 });
  yield;
  // Seite: Tuerfugen bis auf die Kanzel, blaue Linie zum Einlass, Leitblech im Einlass, Schweller, Spiegel
  {
    const D = [[0.86, 0.79], [0.9, 0.66], [0.9, 0.44], [0.84, 0.28], [0.7, 0.215], [0.2, 0.2], [-0.25, 0.205], [-0.4, 0.26], [-0.44, 0.45], [-0.43, 0.68], [-0.4, 0.82]].map(q => q),
      L = kb2Rund(D, 2, false).map(([f, y]) => stelle(f, y));
    linie(dunkel, L, 0.007, 0.0015);
    for (const f of [0.84, -0.4]) linie(dunkel, mbLin(0, 1, 5).map(k => oben(f, lerp(0.83, K.xk(f) + 0.01, k))), 0.007, 0.0015);
  }
  linie(blau, mbLin(stelle(0.98, 0.3)[0], 11.95, 36).map(s => [s, lerp(1.35, 1.7, clamp01((s - 7.6) / 4.4))]), k => 0.004 + 0.012 * k, 0.003);
  for (const t of [2.1, 2.9])
    A.gitter(
      lack, 1, 1,
      (i, j) => { const p = pkt(i ? 12.9 : 12.15, t), y = p[1] + (j - 0.5) * 0.012; return [[p[0] + (i ? 0.01 : 0.03), y, -p[2] - (i ? 0 : 0.03)], [0.8, 0, -0.6]]; }
    );
  c2Lippe(A, F, kohle, stelle(0.98, 0.2)[0], stelle(-0.94, 0.2)[0], { o: u => lerp(0.012, 0.05, u ** 1.5), y0: 0.098, y1: 0.114, n: 26 });
  c2Spiegel(A, lack, akz, chrom, 0.8, 0.835, 0.72, 0.965, 0.93, 0.66); yield;
  // Heck: zwei Doppellinien, Schrift, zwei Endrohre, Diffusor, Kennzeichen, Fluegel auf Schwanenhaelsen
  {
    const a = sF(-2.05, 4.9, 12, sM - 1), b = hX(0.33, 0.79);
    for (const y of [0.79, 0.735]) {
      linie(lampe, mbLin(a, b, 26).map(s => st(s, y)), 0.034, 0.004);
      linie(rot, mbLin(a + 0.06, b - 0.04, 26).map(s => st(s, y)), 0.014, 0.0065);
    }
    const [m, q] = c2Schrift("GEMINI", "#dfe5ec", 0.42); geoZu(m, q.applyMatrix4(c2Auf(F, sM, tY(sM, 0.765, 0, 6), 0.004)));
  }
  for (const x of [-0.075, 0.075]) {
    const o = P => geoZu(chrom, mbDreh(P, "z", 30).translate(x, 0.575, 0));
    o([[0.05, -2.3], [0.057, -2.302], [0.058, -2.295], [0.058, -2.05]]);
    geoZu(dunkel, mbDreh([[0.05, -2.05], [0.05, -2.3]], "z", 26).translate(x, 0.575, 0));
    geoZu(dunkel, new THREE.CircleGeometry(0.05, 26).translate(x, 0.575, 2.2));
  }
  c2Diffusor(A, kohle, blau, { f0: -1.72, f1: -2.33, y0: 0.13, y1: 0.31, b: 0.66, finnen: [-0.62, -0.42, -0.21, 0.21, 0.42, 0.62] });
  yield;
  {
    const kz = M(
      0xffffff,
      {
        roughness: 0.45,
        map: tafel(512, 128, (c, w, h) => {
          c.fillStyle = "#e9ebec"; c.fillRect(0, 0, w, h); c.strokeStyle = "#15171b"; c.lineWidth = 6; c.strokeRect(5, 5, w - 10, h - 10);
          c.fillStyle = "#15171b"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "800 78px system-ui, sans-serif";
          c.fillText("GC 2121", w / 2, h / 2 + 4);
        })
      }
    );
    geoZu(akz, mbQuader(0.46, 0.125, 0.02, 0.004).clone().translate(0, 0.42, 2.222));
    geoZu(kz, new THREE.PlaneGeometry(0.44, 0.11).translate(0, 0.42, 2.2335));
  }
  {
    // Endplatten
    const fy = u => 1.13 - 0.045 * u ** 4, ff = u => -2.06 + 0.02 * u * u, fc = u => lerp(0.3, 0.24, u ** 2);
    c2Fluegel(A, lack, { b: 0.92, y: fy, f: ff, c: fc, a: () => 0.13 });
    c2Fluegel(A, chrom, { b: 0.86, x0: 0.02, y: u => fy(u) + 0.027, f: u => ff(u) - 0.05, c: () => 0.05, a: () => 0.16, d: 0.12, w: 0 });
    geoZu(akz, mbPrisma(kb2Ecken([[-2.0, 1.14], [-2.04, 1.165], [-2.4, 1.2], [-2.36, 1.02], [-2.14, 0.99]], 0.035), 0.915, 0.925, 0.002), 2);
    yield;
    for (const x of [0.44, 0.5])
      geoZu(
        akz,
        mbPrisma(
          kb2Ecken([[-1.74, 0.87], [-1.92, 0.87], [-2.1, 1.0], [-2.13, 1.09], [-2.23, 1.13], [-2.23, 1.152], [-2.09, 1.15], [-2.03, 1.05], [-1.97, 0.985]], 0.05),
          x - 0.005, x + 0.005, 0.002
        ),
        2
      );
  }
  const anzeige = c2Cockpit(g, A, K, { dunkel, innen, akzent: blau, sitz, sitze: [[-0.35, 0.02], [0.35, 0.02]], fahrer: -0.35, fv: kv, fh: kh, name: "GEMINI" });
  yield;
  const stil = (A, R, h) => {
    const X = u => h - 0.012 - 0.05 * (1 - u) ** 2; c2Horn(A, blau, R, h);
    for (let k = 0; k < 5; k++)
      for (const s of [-1, 1]) c2Speiche(A, blau, 0.05, R * 0.9, u => k / 5 * Math.PI * 2 + s * (0.2 + 0.05 * u), u => lerp(0.3, 0.085, u ** 0.5), X);
    A.dreh(akz, [[0.055, h - 0.075], [0.055, h - 0.05], [0.05, h - 0.046], [0, h - 0.046]], 30);
  };
  A.S.fertig(g, m => !m.isMeshBasicMaterial && m !== glas);
  const wheels = c2Raeder(
    g, A, [[-0.855, FV, RV, 0.265, true], [0.855, FV, RV, 0.265, true], [-0.835, FH, RH, 0.33, false], [0.835, FH, RH, 0.33, false]],
    {
      stil, bett: std(0x14161a, { metalness: 0.7, roughness: 0.4, side: THREE.DoubleSide }, 0.4), scheibe: std(0x4a4d52, { metalness: 0.6, roughness: 0.5 }, 0.5),
      zange: chrom, stahl
    }
  );
  yield; anzeige(wheels, RV);
  return { g, wheels };
}
const SPEC_GEMINI2 = {
  wheels: [[-0.855, -1.4], [0.855, -1.4], [-0.835, 1.36], [0.835, 1.36]], wb: 2.76, track: 1.69, pts: [-1.5, 0, 1.5], R: 1.05, bodyH: 1.2, maxF: 44.4, acc: 16,
  steer: 0.7, jump: true, camD: 8.5, camH: 1.2, seat: [-0.35, 0.99, 0.2]
};
