// ChatGPT GPT-6 Concept GT, Fassung 2: die Stromlinie. Silber, langes Heck mit Finne und verkleideten Hinterraedern, Sechsecke, durchgehende Lichtlinie.
// f = vorne (z = -f), y = hoch, x = rechts; Bausatz: kern/karosserie.js und kern/autoteile.js
"use strict";
function* buildChatGPT2T() {
  const g = new THREE.Group(), env = mbUmgebung(), { phy, std, leucht } = c2Mat(env), FV = 1.5, FH = -1.45, RV = 0.345, RH = 0.36;
  const ST = [
    [2.45, 0], [2.44, 0.25], [2.39, 0.5], [2.26, 0.72], [2.04, 0.87], [1.78, 0.95], [1.5, 0.975], [1.15, 0.975], [0.8, 0.96], [0.4, 0.95], [0, 0.95], [-0.4, 0.96],
    [-0.8, 0.98], [-1.15, 0.995], [-1.45, 1.0], [-1.8, 0.985], [-2.12, 0.93], [-2.4, 0.82], [-2.6, 0.66], [-2.72, 0.44], [-2.755, 0.22], [-2.755, 0]
  ];
  const KEY = {
    0: [[0.115, 0.16], [0.155, 0.1], [0.23, 0.045], [0.31, 0.012], [0.39, 0], [0.45, 0.012], [0.5, 0.045], [0.535, 0.1], [0.56, 0.18]],
    3: [[0.115, 0.14], [0.155, 0.085], [0.23, 0.035], [0.33, 0.008], [0.42, 0], [0.5, 0.015], [0.565, 0.05], [0.61, 0.105], [0.635, 0.175]],
    5: [[0.12, 0.11], [0.16, 0.055], [0.26, 0.02], [0.38, 0.004], [0.5, 0], [0.625, 0.014], [0.71, 0.05], [0.76, 0.105], [0.78, 0.175]],
    6: [[0.12, 0.1], [0.16, 0.05], [0.26, 0.02], [0.38, 0.004], [0.5, 0], [0.64, 0.014], [0.735, 0.052], [0.785, 0.11], [0.805, 0.185]],
    8: [[0.12, 0.07], [0.16, 0.03], [0.25, 0.075], [0.37, 0.105], [0.49, 0.035], [0.6, 0], [0.72, 0.035], [0.785, 0.09], [0.805, 0.16]],
    10: [[0.12, 0.06], [0.16, 0.025], [0.25, 0.09], [0.37, 0.125], [0.49, 0.04], [0.605, 0], [0.735, 0.035], [0.8, 0.085], [0.82, 0.15]],
    12: [[0.12, 0.07], [0.16, 0.03], [0.255, 0.08], [0.38, 0.1], [0.51, 0.03], [0.635, 0], [0.775, 0.035], [0.84, 0.09], [0.86, 0.16]],
    14: [[0.12, 0.1], [0.165, 0.05], [0.27, 0.02], [0.41, 0.004], [0.56, 0], [0.72, 0.014], [0.83, 0.05], [0.88, 0.105], [0.9, 0.18]],
    16: [[0.15, 0.15], [0.2, 0.08], [0.3, 0.03], [0.43, 0.008], [0.57, 0], [0.71, 0.016], [0.805, 0.05], [0.85, 0.1], [0.87, 0.17]],
    18: [[0.21, 0.24], [0.26, 0.15], [0.35, 0.07], [0.46, 0.02], [0.58, 0], [0.69, 0.012], [0.76, 0.035], [0.795, 0.07], [0.815, 0.13]],
    21: [[0.25, 0.3], [0.3, 0.2], [0.38, 0.1], [0.475, 0.03], [0.58, 0], [0.675, 0.008], [0.735, 0.028], [0.765, 0.06], [0.785, 0.11]]
  };
  const F = c2Flaeche(
    ST, KEY, 1.85, -2.3, mbKurve([[1.85, 0.63], [1.6, 0.67], [1.2, 0.735], [0.8, 0.79], [0, 0.85], [-0.8, 0.9], [-1.4, 0.895], [-2.0, 0.845], [-2.3, 0.81]]), 0.55
  ),
    A = kb2Auto(F), { pkt, stelle, oben, sF, tY, sM, tM } = F, { gitter, flaeche, vP, band, linie, vX, hX, st, feld, geoZu, tafel } = A;
  const lack = phy(0xd3dce4, { metalness: 0.9, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.02 }, 0.95),
    akz = phy(0x152431, { metalness: 0.6, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04 }, 0.8), chrom = std(0xeaf4f7, { metalness: 1, roughness: 0.09 }, 1),
    felge = std(0x8ecbd8, { metalness: 0.9, roughness: 0.2 }, 0.95), stahl = std(0xa9aeb4, { metalness: 0.9, roughness: 0.3 }, 0.8);
  const dunkel = M(0x070a0d, { roughness: 0.88 }), kohle = std(0x111820, { metalness: 0.35, roughness: 0.5 }, 0.35),
    glas = phy(0x0c2430, { metalness: 0.4, roughness: 0.03, transparent: true, opacity: 0.55, depthWrite: false }, 1.35), cyan = leucht(0x27d9e8, 1.15),
    licht = new THREE.MeshBasicMaterial({ color: 0xf0fbff }), rot = leucht(0xff263d, 1.3),
    lampe = phy(0x07090d, { metalness: 0.5, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02 }, 1.1), innen = M(0x1c2229, { roughness: 0.75, emissive: 0x05070a }),
    sitz = M(0xc9d2d8, { roughness: 0.65, emissive: 0x24292c });
  const K = c2Kanzel(
    F,
    [
      [1.4, 0.02, 0.62, 0.625], [1.385, 0.22, 0.62, 0.65], [1.25, 0.4, 0.665, 0.75], [0.98, 0.535, 0.71, 0.885], [0.62, 0.625, 0.745, 1.04], [0.2, 0.665, 0.77, 1.135],
      [-0.25, 0.655, 0.79, 1.15], [-0.7, 0.6, 0.8, 1.115], [-1.15, 0.5, 0.8, 1.04], [-1.55, 0.37, 0.79, 0.95], [-1.9, 0.23, 0.77, 0.865], [-2.1, 0.1, 0.75, 0.8],
      [-2.13, 0.02, 0.75, 0.755]
    ],
    0, 0.84
  );
  yield;
  const kv = 1.24, kh = -0.82, kante = f => f > kv || f < kh ? 0 : Math.max(0.02, K.xk(f) - 0.02);
  // hinten Radverkleidung: der Ausschnitt deckt das obere Drittel des Rades zu
  A.rumpf({
    raeder: [[FV, RV, RV + 0.036], [FH, 0.115, 0.49]], kante, mitteS: 7.4, kanteM: lack, dunkel, xi: [0.6, 0.6], y0: 0.13, n: [16, 22, 10, 40, 22, 20], tx: [0.7],
    baender: [[0, 0.7, 3, akz], [0.7, 4.0, 13, lack], [4.0, 7.2, 13, lack], [7.2, tM, 11, lack]]
  });
  yield;
  const vR = f => Math.max(0.05, K.vk(f) - 0.07), vU = f => Math.min(1, K.vk(f) + 0.1);
  c2Haut(A, K, akz, K.f0 - 0.004, 1.16, 0, vU, 5, 14); c2Haut(A, K, glas, 1.16, -0.78, 0, vR, 36, 14); yield;
  c2Haut(A, K, akz, 1.16, -0.78, vR, vU, 36, 3); c2Haut(A, K, lack, -0.78, K.f1 + 0.004, 0, vU, 26, 16); yield;
  c2Haut(A, K, akz, -0.74, -0.8, 0, vR, 1, 14, { off: 0.003 }); c2Haut(A, K, akz, 0.16, 0.11, 0, vR, 1, 14, { off: 0.003 });
  c2Rahmen(A, K, innen, 1.16, -0.82, vR, vU, [[0.165, 0.105], [-0.7, -0.82]]);
  // Rueckgrat: Rippe von der Nase ueber die Haube, Sechseck-Emblem, Finne vom Dach zum Heckfluegel, durchgehende cyan Linie
  const mitteL = L => L.map(q => { const v = vP(...q); return [[0, v[0][1], v[0][2]], v[1], 0]; }),
    heb = (L, h) => L.map(([p, n]) => [[0, p[1] + n[1] * h, p[2] + n[2] * h], [0, n[1], n[2]]]),
    rippe = mitteL([...mbLin(5.0, tM, 22).map(t => [0, t]), ...mbLin(1.83, 1.43, 9).map(f => oben(f, 0.003))]);
  {
    const w = k => 0.05 * (0.25 + 0.75 * Math.sin(Math.min(1, k * 1.6) * Math.PI / 2));
    for (const [m, b, h] of [[chrom, w, 0.007], [cyan, k => w(k) * 0.3, 0.0095]]) band(m, heb(rippe, h).reverse(), b, 1);
    for (const sd of [-1, 1])
      A.gitter(chrom, rippe.length - 1, 1, (i, j) => {
        const [p, n] = rippe[i], b = w(1 - i / (rippe.length - 1)) / 2;
        return [[sd * b * (j ? 1.25 : 1), p[1] + n[1] * (j ? -0.002 : 0.007), p[2] + n[2] * (j ? -0.002 : 0.007)], [sd, 0.4, 0]];
      }, 1, sd < 0);
  }
  yield;
  {
    const hex = (r, a = 0) => Array.from({ length: 6 }, (_, k) => [r * Math.cos(k / 6 * Math.PI * 2 + a), r * Math.sin(k / 6 * Math.PI * 2 + a)]),
      [s, t] = oben(1.78, 0.003), m = c2Auf(F, s, t, 0.004),
      R = (ra, ri, h) => {
        const S = new THREE.Shape(hex(ra).map(q => new THREE.Vector2(...q)));
        if (ri) S.holes.push(new THREE.Path(hex(ri).map(q => new THREE.Vector2(...q))));
        return new THREE.ExtrudeGeometry(S, { depth: h, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2 });
      };
    geoZu(chrom, R(0.115, 0.082, 0.014).applyMatrix4(m)); geoZu(akz, R(0.081, 0, 0.004).applyMatrix4(m));
    geoZu(cyan, R(0.064, 0.05, 0.009).applyMatrix4(m));
    for (let k = 0; k < 6; k++)
      geoZu(cyan, new THREE.BoxGeometry(0.03, 0.006, 0.004).translate(0.026, 0, 0.0085).rotateZ(k / 6 * Math.PI * 2 + Math.PI / 6).applyMatrix4(m));
  }
  {
    const oY = f => { const q = K.P(K.uf(Math.max(K.f1 + 0.03, f)), 0)[1], h = f < -1.75 ? pkt(...oben(Math.max(-2.28, f), 0.003))[1] : q; return Math.max(q, h) - 0.01; },
      fin = f => lerp(1.128, 1.215, sst(-0.6, -2.3, f)), F1 = mbLin(-0.62, -2.42, 22),
      P = [
        ...F1.map(f => [f, Math.max(oY(f), Math.min(fin(f), oY(f) + 0.012 + 0.9 * (-0.62 - f)))]), [-2.52, 1.2], [-2.4, 0.98],
        ...mbLin(-2.27, -0.62, 16).map(f => [f, oY(f)])
      ];
    geoZu(lack, mbPrisma(P, -0.011, 0.011, 0.004));
    band(
      cyan, F1.slice(1).map(f => { const y = Math.max(oY(f), Math.min(fin(f), oY(f) + 0.012 + 0.9 * (-0.62 - f))) + 0.0015; return [[0, y, -f], [0, 1, 0]]; }).reverse(),
      0.008, 1
    );
    yield;
    const fy = u => 1.185 - 0.03 * u ** 3, ff = u => -2.2 - 0.1 * u ** 2, fc = u => lerp(0.32, 0.2, u ** 1.6);
    c2Fluegel(A, akz, { b: 0.96, y: fy, f: ff, c: fc, a: () => 0.12 });
    c2Fluegel(A, cyan, { b: 0.93, x0: 0.03, y: u => fy(u) + 0.0245, f: u => ff(u) - fc(u) * 0.52, c: u => fc(u) * 0.24, a: () => 0.16, d: 0.06, w: 0 });
    geoZu(akz, mbPrisma(kb2Ecken([[-2.24, 1.165], [-2.3, 1.185], [-2.56, 1.21], [-2.52, 1.07], [-2.38, 1.045]], 0.03), 0.955, 0.964, 0.002), 2);
  }
  // Bug: geschlossene Nase, halbe Sechsecke als Tagfahrlicht mit Linsen, schmaler Einlass, Luftvorhang, Lippe
  {
    const a = (x, y) => st(vX(x, y), y), P = [[0.56, 0.355], [0.665, 0.345], [0.79, 0.43], [0.745, 0.525], [0.62, 0.53]].map(([x, y]) => a(x, y)),
      L = P.flatMap((p, i) => i ? mbLin(0, 1, 7).slice(1).map(k => [lerp(P[i - 1][0], p[0], k), lerp(P[i - 1][1], p[1], k)]) : [p]);
    linie(lampe, L, 0.03, 0.0035); linie(cyan, L, 0.013, 0.006);
    for (const [x, y] of [[0.62, 0.44], [0.69, 0.44]]) {
      const [p, n] = vP(...a(x, y), 0.001); geoZu(lampe, new THREE.SphereGeometry(0.026, 18, 12).translate(...p), 2);
      geoZu(licht, new THREE.SphereGeometry(0.0155, 14, 10).translate(...p.map((v, i) => v + n[i] * 0.0145)), 2);
    }
  }
  yield;
  {
    const e = vX(0.5, 0.22);
    linie(chrom, feld(c2Wabe(), 0, e, 0.178, 0.262, 0.004, 0.03, 20, 2, true).filter(q => q[0] > 1e-3), 0.006, 0.006);
    feld(dunkel, vX(0.66, 0.23), vX(0.83, 0.23), u => lerp(0.175, 0.19, u), u => lerp(0.27, 0.3, u), 0.004, 0.02, 10);
  }
  c2Lippe(A, F, kohle, 0, 4.4, { o: u => lerp(0.035, 0.03, u), y0: u => 0.08 + 0.025 * u ** 3, y1: u => 0.096 + 0.025 * u ** 3, kante: cyan, kb: 0.006 });
  // Seite: durchgehende Lichtlinie, Tuerfuge, Einlass an der Schulter, Schweller, Spiegel
  linie(cyan, mbLin(stelle(1.08, 0.58)[0], sF(-2.35, 4, 10, sM - 1), 80).map(s => [s, 4]), k => 0.013 * Math.min(1, 0.25 + 3 * Math.min(k, 1 - k)), 0.003);
  yield;
  {
    const L = kb2Rund(
      [[0.86, 0.79], [0.92, 0.66], [0.94, 0.42], [0.88, 0.25], [0.72, 0.195], [0.2, 0.18], [-0.3, 0.185], [-0.47, 0.24], [-0.53, 0.45], [-0.52, 0.7], [-0.48, 0.835]], 2,
      false
    ).map(([f, y]) => stelle(
      f, y
    ));
    linie(dunkel, L, 0.007, 0.0015);
    for (const f of [0.84, -0.48]) linie(dunkel, mbLin(0, 1, 5).map(k => oben(f, lerp(0.82, K.xk(f) + 0.01, k))), 0.007, 0.0015);
  }
  {
    const a = stelle(-0.62, 0.74)[0], b = stelle(-1.02, 0.74)[0];
    linie(chrom, feld(dunkel, a, b, u => lerp(0.725, 0.7, u), u => lerp(0.745, 0.815, u), 0.004, 0.01, 16), 0.006, 0.006, 2, true);
    for (const k of [0.45, 0.65, 0.85]) { const s = lerp(a, b, k); linie(akz, mbLin(lerp(0.725, 0.705, k), lerp(0.75, 0.8, k), 4).map(y => st(s, y)), 0.012, 0.012); }
  }
  c2Lippe(A, F, kohle, stelle(1.08, 0.2)[0], stelle(-0.98, 0.2)[0], { o: () => 0.012, y0: 0.098, y1: 0.113, n: 26, kante: cyan, kb: 0.005 });
  c2Spiegel(A, lack, akz, chrom, 0.79, 0.825, 0.76, 0.95, 0.92, 0.7); yield;
  // Heck: Sechseck aus Licht, Schrift, Wabengitter, zwei Sechskant-Endrohre, Diffusor, Kennzeichen
  {
    const a = (x, y) => st(hX(x, y), y), E = [[0.002, 0.71], [0.4, 0.71], [0.53, 0.63], [0.4, 0.55], [0.002, 0.55]].map(([x, y]) => a(x, y)),
      L = E.flatMap((p, i) => i ? mbLin(0, 1, 10).slice(1).map(k => [lerp(E[i - 1][0], p[0], k), lerp(E[i - 1][1], p[1], k)]) : [p]);
    feld(c2Wabe(), hX(0.42, 0.63), sM, 0.565, 0.695, 0.003, 0.05, 14, 2, true); linie(lampe, L.slice().reverse(), 0.034, 0.0045);
    linie(rot, L.slice().reverse(), 0.013, 0.007); const [m, q] = c2Schrift("GPT-6", "#e6eef2", 0.34);
    geoZu(m, q.applyMatrix4(c2Auf(F, sM, tY(sM, 0.63, 0, 7), 0.006)));
  }
  {
    const hex = r => Array.from({ length: 6 }, (_, k) => [r * Math.cos(k / 6 * Math.PI * 2), r * Math.sin(k / 6 * Math.PI * 2)]);
    for (const x of [-0.34, 0.34]) {
      const S = new THREE.Shape(hex(0.062).map(q => new THREE.Vector2(...q)));
      S.holes.push(new THREE.Path(hex(0.052).map(q => new THREE.Vector2(...q))));
      geoZu(
        chrom, new THREE.ExtrudeGeometry(S, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.002, bevelSegments: 2 }).translate(x, 0.43, 2.485)
      );
      geoZu(dunkel, new THREE.CircleGeometry(0.056, 6).translate(x, 0.43, 2.64));
    }
  }
  c2Diffusor(A, kohle, cyan, { f0: -1.98, f1: -2.7, y0: 0.13, y1: 0.33, b: 0.5, finnen: [-0.46, -0.28, -0.1, 0.1, 0.28, 0.46] });
  yield;
  {
    const kz = M(
      0xffffff,
      {
        roughness: 0.45,
        map: tafel(512, 128, (c, w, h) => {
          c.fillStyle = "#e9ebec"; c.fillRect(0, 0, w, h); c.strokeStyle = "#15171b"; c.lineWidth = 6; c.strokeRect(5, 5, w - 10, h - 10);
          c.fillStyle = "#15171b"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "800 78px system-ui, sans-serif";
          c.fillText("GC 0006", w / 2, h / 2 + 4);
        })
      }
    );
    geoZu(akz, mbQuader(0.4, 0.11, 0.02, 0.004).clone().rotateX(-0.2).translate(0, 0.42, 2.718));
    geoZu(kz, new THREE.PlaneGeometry(0.38, 0.095).translate(0, 0, 0.0115).rotateX(-0.2).translate(0, 0.42, 2.718));
  }
  const anzeige = c2Cockpit(
    g, A, K,
    {
      dunkel, innen, akzent: cyan, sitz, schirmFarbe: "#27d9e8", sitze: [[0, 0.12], [-0.37, -0.2, 0.78], [0.37, -0.2, 0.78]], fahrer: 0, fv: kv, fh: kh, brett: 0.72,
      name: "GPT-6"
    }
  );
  yield;
  // Turbinenfelge mit sechseckiger Nabe
  const stil = (A, R, h) => {
    c2Horn(A, felge, R, h);
    for (let k = 0; k < 14; k++)
      c2Speiche(
        A, felge, 0.075, R * 0.9, u => k / 14 * Math.PI * 2 + 0.55 * u ** 1.4, u => lerp(0.21, 0.165, u), u => h - 0.012 - 0.022 * (1 - u) ** 2,
        { kt: 0.03, wolb: 0.01, n: 10 }
      );
    A.dreh(akz, [[0.085, h - 0.05], [0.085, h - 0.03], [0.078, h - 0.024], [0, h - 0.022]], 6, 20);
    A.dreh(cyan, [[0.05, h - 0.0225], [0.05, h - 0.019], [0.038, h - 0.019], [0.038, h - 0.0215]], 6, 20);
  };
  A.S.fertig(g, m => !m.isMeshBasicMaterial && !m.transparent);
  const wheels = c2Raeder(
    g, A, [[-0.822, FV, RV, 0.265, true], [0.822, FV, RV, 0.265, true], [-0.79, FH, RH, 0.3, false], [0.79, FH, RH, 0.3, false]],
    {
      stil, bett: std(0x14161a, { metalness: 0.7, roughness: 0.4, side: THREE.DoubleSide }, 0.4), scheibe: std(0x4a4d52, { metalness: 0.6, roughness: 0.5 }, 0.5),
      zange: std(0x1fa9b8, { metalness: 0.5, roughness: 0.35 }, 0.6), stahl
    }
  );
  yield; anzeige(wheels, RV);
  return { g, wheels };
}
const SPEC_CHATGPT2 = {
  wheels: [[-0.822, -1.5], [0.822, -1.5], [-0.79, 1.45], [0.79, 1.45]], wb: 2.95, track: 1.61, pts: [-1.65, 0, 1.8], R: 1.05, bodyH: 1.2, maxF: 47.2, acc: 17,
  steer: 0.68, jump: false, camD: 8.8, camH: 1.35, seat: [0, 1.0, 0.14]
};
