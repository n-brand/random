// Werkstatt – Teile fuer Sportwagen auf einer Karosserie aus karosserie.js (c2...): Glaskanzel, Lippen, Fluegel, Schrift, Gitter, Diffusor, Spiegel, Raeder, Cockpit.
// F = Flaeche (c2Flaeche), A = Werkzeug dazu (kb2Auto), K = Kanzel (c2Kanzel), m = Material. Gleiche Namen wie im Batverse.
"use strict";

// ---------- Karosserie, Materialien, Kanzel ----------
// Karosserieflaeche: Umriss ST, Schluesselprofile KEY {Station: neun Punkte [Hoehe, Einzug] von der Unterkante bis zum Kotfluegelkamm}, Mittellinie yM(f), Mulde
// zwischen den Kotfluegeln
function c2Flaeche(ST, KEY, PF, PR, yM, mulde = 0.7) {
  const ks = Object.keys(KEY).map(Number),
    key = (i, j, c) => {
      let a = 0; while (a < ks.length - 2 && i > ks[a + 1]) a++;
      return lerp(KEY[ks[a]][j][c], KEY[ks[a + 1]][j][c], (i - ks[a]) / (ks[a + 1] - ks[a]));
    };
  // vor und hinter den Polen geht die Mittellinie gerade weiter (sonst eine Delle)
  const y = f => f > PF ? yM(PF) + (yM(PF) - yM(PF - 0.05)) * (f - PF) / 0.05 : f < PR ? yM(PR) + (yM(PR + 0.05) - yM(PR)) * (f - PR) / 0.05 : yM(f);
  return kb2Flaeche(ST, PF, PR, i => {
    const P = []; for (let j = 0; j < 9; j++) P.push([key(i, j, 0), key(i, j, 1)]); const y8 = P[8][0];
    return [...P, [y8 + 0.002, 0.15, 1], [f => lerp(y8, y(f), mulde) - 0.012, 0.36, 1], [f => y(f) - 0.012, 0.58, 1], [y, 0.8, 1], [y, 1, 1]];
  });
}
// Materialien mit Spiegelung: phy = Lack und Glas, std = Metall und Kunststoff (e = 0: ohne Spiegelung), leucht = Lampen
const c2Mat = env => ({
  phy: (c, o, e = 0.8) => new THREE.MeshPhysicalMaterial({ color: c, envMap: env, envMapIntensity: e, ...o }),
  std: (c, o, e = 0) => M(c, e ? { envMap: env, envMapIntensity: e, ...o } : o),
  leucht: (c, e = 1, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, emissive: c, emissiveIntensity: e, ...o })
});
// Glaskanzel als Tropfen: T = [[f, halbe Breite, Fuss y, Scheitel y, Anteil Blase = 1], ...] von vorne nach hinten; blase = wie tief die Mitte unter den beiden Buckeln
// liegt. Rueckgabe: Punkt (u, v) mit v 0 Mitte .. 1 Fuss,
// Lage zu f, Schnitt mit der Karosserie (vk) und halbe Breite der Oeffnung (kante)
function c2Kanzel(F, T, blase = 0, voll = 0.8) {
  const P = kb2Netz(T.map(([f, w, b, h, k = 1]) => {
    const d = blase * k * sst(0, 0.12, h - b);
    return [[0, h - d], [w * 0.14, h - d], [w * 0.46, h + d * 0.6], [w * 0.8, lerp(b, h, voll)], [w * 1.02, lerp(b, h, 0.4)], [w * 1.0, b]].map(([x, y]) => [x, y, f]);
  }));
  const uf = f => mbNull(u => P(u, 0)[2] + f, 0, 1), f0 = T[0][0], f1 = T[T.length - 1][0], hoch = (f, x) => { const [s, t] = F.oben(f, x); return F.pkt(s, t)[1]; },
    V = [], n = 22;
  for (let k = 1; k < n; k++) {
    const f = lerp(f0, f1, k / n), u = uf(f), v = mbNull(q => { const p = P(u, q); return p[1] - hoch(f, Math.max(0.01, p[0])); }, 0, 1, 12);
    V.push([f, v, P(u, v)[0]]);
  }
  const vk = mbKurve(V.map(q => [q[0], q[1]])), xk = mbKurve(V.map(q => [q[0], q[2]]));
  return { P, uf, f0, f1, vk, xk, hoch };
}
// Haut auf der Kanzel zwischen den Lagen fa .. fb und va(f) .. vb(f); off = Abstand nach aussen, um = innen sichtbar
function c2Haut(A, K, m, fa, fb, va, vb, ni, nj, { off = 0, um = false } = {}) {
  const V = q => typeof q === "function" ? q : () => q, a = V(va), b = V(vb);
  A.flaeche(m, ni, nj, (u, v) => { const f = lerp(fa, fb, u); return K.P(K.uf(f), lerp(a(f), b(f), v)); }, { um: !um, seiten: 2, off });
}
// Innenseite der Kanzel: dunkler Rahmen am Scheibenfuss, Buegel an den Lagen in B, damit die Fahrersicht einen Rahmen hat
function c2Rahmen(A, K, m, fa, fb, vR, vU, B) {
  c2Haut(A, K, m, fa, fb, f => vR(f) - 0.02, vU, 30, 2, { off: -0.006, um: true });
  for (const [f0, f1] of B) c2Haut(A, K, m, f0, f1, 0, vR, 1, 26, { off: -0.012, um: true });
}

// ---------- Anbauteile ----------
// Blatt rund um den Wagenboden (Frontlippe, Schweller): Kante o ausserhalb des Umrisses, von Station s0 bis s1, Hoehe y0 .. y1 (Funktionen von u 0 .. 1 erlaubt)
function c2Lippe(A, F, m, s0, s1, { o = 0.05, rein = 0.2, y0 = 0.085, y1 = 0.1, n = 40, kante, kb = 0.012, t = 3 } = {}) {
  const fn = q => typeof q === "function" ? q : () => q, O = fn(o), Ya = fn(y0), Yb = fn(y1),
    ort = (s, d) => {
      const e = 0.02, a = F.pkt(Math.max(0, s - e), t), b = F.pkt(Math.min(F.sM, s + e), t), p = F.pkt(s, t), dx = b[0] - a[0], df = b[2] - a[2],
        l = Math.hypot(dx, df) || 1;
      return [Math.max(0, p[0] - df / l * d), p[2] + dx / l * d];
    };
  A.flaeche(m, n, 6, (u, v) => {
    const s = lerp(s0, s1, u), q = v * 6, a = Ya(u), b = Yb(u), oo = O(u),
      PR = [[-rein, b], [oo - 0.012, b], [oo - 0.003, b - 0.002], [oo, (a + b) / 2], [oo - 0.003, a + 0.002], [oo - 0.012, a], [-rein, a]],
      i = Math.min(5, Math.floor(q)), d = lerp(PR[i][0], PR[i + 1][0], q - i), y = lerp(PR[i][1], PR[i + 1][1], q - i), [x, f] = ort(s, d);
    return [x, y, -f];
  }, { seiten: 2, um: true });
  if (kante)
    A.gitter(kante, n, 1, (i, j) => {
      const u = i / n, s = lerp(s0, s1, u), [x, f] = ort(s, O(u) + 0.0025), [x2, f2] = ort(s, O(u) + 0.1), nx = x2 - x, nf = f2 - f, l = Math.hypot(nx, nf) || 1;
      return [[x, (Ya(u) + Yb(u)) / 2 + (j - 0.5) * kb, -f], [nx / l, 0, -nf / l]];
    });
}
// Tragflaechenprofil (umgedreht, drueckt nach unten): b = halbe Spannweite, y / f / c / a = Hoehe, Vorderkante, Tiefe, Anstellung als Funktionen von u (0 Mitte .. 1
// aussen)
function c2Fluegel(A, m, { b, y, f, c, a = () => 0.12, d = 0.1, w = 0.05, n = 22, seiten = 2, x0 = 0 }) {
  A.flaeche(m, n, 22, (u, v) => {
    const an = v * Math.PI * 2, q = 0.5 + 0.5 * Math.cos(an),
      h = 5 * d * (0.2969 * Math.sqrt(q) - 0.126 * q - 0.3516 * q * q + 0.2843 * q ** 3 - 0.1036 * q ** 4) * (Math.sin(an) >= 0 ? 1 : -1), C = c(u), k = a(u),
      X = (q - 0.5) * C, Y = (h - w * 4 * q * (1 - q)) * C, cs = Math.cos(k), sn = Math.sin(k);
    return [lerp(x0, b, u), y(u) + X * sn + Y * cs, -(f(u) - C / 2 - X * cs + Y * sn)];
  }, { seiten, um: true });
}
// Lage auf der Karosserie als Matrix: x nach rechts (von aussen gesehen), y nach oben, z nach aussen; h = Abstand
const c2Auf = (F, s, t, h = 0.002, links = false) => {
  const p = F.pkt(s, t), n = new THREE.Vector3(...F.nrm(s, t)), P = new THREE.Vector3(p[0], p[1], -p[2]);
  if (s < 1e-6 || s > F.sM - 1e-6) { n.x = 0; n.normalize(); P.x = 0; } if (links) { P.x *= -1; n.x *= -1; }
  const ex = new THREE.Vector3(0, 1, 0).cross(n).normalize(); if (ex.lengthSq() < 0.5) ex.set(-1, 0, 0);
  return new THREE.Matrix4().makeBasis(ex, n.clone().cross(ex), n).setPosition(P.addScaledVector(n, h));
};
// Flache Form aus Punkten [[x, y], ...], h dick, mit feiner Fase
const c2Form = (pts, h, b = 0.0012) => new THREE.ExtrudeGeometry(
  new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: h, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2 }
);
// Schriftzug als duenne Flaeche mit ausgeschnittenen Buchstaben (w = Breite in m)
const c2Schrift = (text, farbe, w, o = {}) => {
  const m = M(
    0xffffff,
    {
      roughness: 0.25, metalness: 0.7, alphaTest: 0.5,
      map: canvasTex(1024, 128, (c, W, H) => {
        c.clearRect(0, 0, W, H); c.fillStyle = farbe; c.font = "800 100px system-ui, sans-serif"; c.textAlign = "center";
        c.textBaseline = "middle"; if ("letterSpacing" in c) c.letterSpacing = "26px"; c.fillText(text, W / 2 + 13, H / 2 + 4, W - 20);
      }),
      ...o
    }
  );
  return [m, new THREE.PlaneGeometry(w, w / 8)];
};
// Wabengitter fuer Lufteinlaesse und Heck (UV = s, t der Karosserie), einmal gezeichnet
let C2_WABE = null;
function c2Wabe() {
  if (C2_WABE) return C2_WABE;
  const t = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = "#020203"; c.fillRect(0, 0, w, h); c.strokeStyle = "#6b7078"; c.lineWidth = 9; const a = w / 3, r = a / 1.5;
    for (let i = -1; i < 5; i++)
      for (let j = -1; j < 5; j++) {
        const x = i * a, y = (j + (i % 2 ? 0.5 : 0)) * h / 2; c.beginPath();
        for (let k = 0; k <= 6; k++) {
          const q = k / 6 * Math.PI * 2;
          c[k ? "lineTo" : "moveTo"](x + r * Math.cos(q), y + r * Math.sin(q) * (h / 2) / (r * Math.sqrt(3)));
        }
        c.stroke();
      }
  }, 5.5, 2.6);
  C2_WABE = M(0xffffff, { map: t, roughness: 0.7, metalness: 0.3 }); return C2_WABE;
}
// Diffusor: Rampe unter dem Heck mit senkrechten Finnen; F0 .. F1 Laenge, y0 .. y1 Anstieg, b halbe Breite
function c2Diffusor(A, m, kante, { f0, f1, y0, y1, b, finnen, h = 0.12 }) {
  const Y = f => lerp(y0, y1, ((f0 - f) / (f0 - f1)) ** 1.5);
  A.flaeche(m, 14, 2, (u, v) => { const f = lerp(f0, f1, u); return [b * lerp(1, -1, v), Y(f), -f]; }, { um: false });
  for (const x of finnen)
    A.geoZu(
      m,
      mbPrisma(
        [
          ...mbLin(f0 - 0.12, f1 - 0.015, 10).map(f => [f, Y(f) + 0.004]),
          ...mbLin(f1 - 0.03, f0 - 0.12, 10).map(f => [f, Y(f) - h * Math.sin(Math.min(1, (f0 - 0.12 - f) / 0.32) * Math.PI / 2)])
        ],
        x - 0.005, x + 0.005, 0.0015
      )
    );
  if (kante) A.geoZu(kante, mbQuader(b * 2, 0.012, 0.02, 0.003).clone().translate(0, y1 + 0.002, -f1 + 0.002));
}
// Kleiner Spiegel (Kameragondel) auf einem Arm von der Tuer; Glas hinten
function c2Spiegel(A, m, arm, glas, x0, y0, f0, x, y, f, k = 1) {
  const o = new THREE.SphereGeometry(1, 20, 12), P = o.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i);
    P.setXYZ(i, X * 0.085 * k * (1 - 0.15 * Z), Math.sign(Y) * Math.abs(Y) ** 0.85 * 0.04 * k + X * 0.008, Z > 0 ? Math.min(Z, 0.6) * 0.05 * k : Z * 0.1 * k);
  }
  o.computeVertexNormals();
  A.geoZu(m, o.translate(x, y, -f), 2);
  A.geoZu(glas, new THREE.CircleGeometry(1, 24).scale(0.066 * k, 0.029 * k, 1).rotateX(-0.05).rotateY(-0.1).translate(x - 0.002, y, -f + 0.0365 * k), 2);
  A.gitter(arm, 6, 8, (i, j) => {
    const u = i / 6, a = j / 8 * Math.PI * 2, d = lerp(0.04, 0.026, u), h = lerp(0.011, 0.009, u);
    return [
      [lerp(x0, x - 0.05 * k, u), lerp(y0, y - 0.01, u) + 0.012 * Math.sin(u * Math.PI) + Math.sin(a) * h, -lerp(f0, f, u) - Math.cos(a) * d],
      [0, Math.sin(a), -Math.cos(a)]
    ];
  });
}

// ---------- Raeder ----------
// Raeder ueber addWheel: L = [[x, f, r, Breite, vorne], ...], stil(A, R) baut die Felge (Achse x, aussen +x, R = Felgenradius); dazu Bremsscheibe und Zange
function c2Raeder(g, A, L, { stil, bett, scheibe, zange, stahl }) {
  const teile = bau => { bau(); const p = new THREE.Group(); return A.S.fertig(p).map(o => [o.material, o.geometry]); }, cache = new Map(), tireM = kb2Reifen();
  const holen = (r, b) => {
    const k = r + "|" + b; if (cache.has(k)) return cache.get(k);
    const R = r * 0.755, h = b / 2,
      F = teile(() => { A.dreh(bett, [[R * 0.92, h - 0.035], [R * 0.88, 0.02], [R * 0.875, -h * 0.5], [R, -h + 0.01]].reverse(), 44, 60); stil(A, R, h); }),
      D = teile(() => {
        A.dreh(scheibe, [[0.07, 0.0], [R * 0.76, 0.0], [R * 0.77, 0.004], [R * 0.77, 0.026], [R * 0.76, 0.03], [0.07, 0.03]], 44);
        A.dreh(stahl, [[0.03, 0.03], [0.085, 0.03], [0.09, 0.034], [0.088, 0.045], [0.05, 0.05], [0, 0.05]], 30);
        for (let q = 0; q < 10; q++) {
          const a = q / 10 * Math.PI * 2;
          A.geoZu(stahl, new THREE.CylinderGeometry(0.006, 0.006, 0.01, 6).rotateZ(Math.PI / 2).translate(0.047, Math.cos(a) * 0.075, Math.sin(a) * 0.075));
        }
      });
    const Z = teile(() => {
      const sek = (r0, r1, a0, a1, n) => [
        ...mbLin(a0, a1, n).map(a => [r0 * Math.cos(a), r0 * Math.sin(a)]), ...mbLin(a1, a0, n).map(a => [r1 * Math.cos(a), r1 * Math.sin(a)])
      ];
      A.geoZu(zange, mbPrisma(sek(R * 0.5, R * 0.84, 0.3, 1.25, 10), -0.028, 0.062, 0.008));
      for (const a of [0.5, 0.78, 1.05])
        A.dreh(zange, [[0.02, 0.06], [0.02, 0.066], [0.016, 0.069], [0, 0.069]], 18).translate(0, R * 0.66 * Math.sin(a), -R * 0.66 * Math.cos(a));
    });
    const e = { F, D, Z }; cache.set(k, e); return e;
  };
  return L.map(([x, f, r, b, v]) => {
    const w = addWheel(g, x, -f, r, b, v, tireM, bett, 0, 44), T = holen(r, b), D = new THREE.Group(), S = new THREE.Group();
    w.spin.remove(w.spin.children[1]); if (x < 0) D.rotation.y = S.rotation.y = Math.PI; w.spin.add(D); w.piv.add(S);
    kb2Flanke(w, r * 0.755 * 0.965);
    for (const [Q, p] of [[T.F, D], [T.D, D], [T.Z, S]])
      for (const [m, geo] of Q) { const o = new THREE.Mesh(geo, m); o.receiveShadow = !m.isMeshBasicMaterial; p.add(o); }
    return w;
  });
}
// Felgenhorn vor der Reifenflanke; die Speichen enden dahinter bei R * 0,91
const c2Horn = (A, m, R, h) => A.dreh(
  m,
  [
    [R * 0.85, h - 0.045], [R * 0.885, h - 0.016], [R * 0.905, h - 0.001], [R * 0.935, h + 0.0055], [R * 0.975, h + 0.0065], [R * 1.003, h + 0.003],
    [R * 1.012, h - 0.006]
  ].reverse(),
  60, 40
);
// Speiche als gewoelbte Flaeche von r0 bis r1: Mitte a(u), halbe Winkelbreite w(u), Tiefe x(u) (aussen +x), kt = Fase nach innen
function c2Speiche(A, m, r0, r1, a, w, x, { kt = 0.022, n = 12, wolb = 0.004 } = {}) {
  const C = [-1, -0.86, -0.5, 0, 0.5, 0.86, 1];
  A.flaeche(m, n, 6, (u, v) => {
    const r = lerp(r0, r1, u), q = v * 6, j = Math.min(5, Math.floor(q)), c = lerp(C[j], C[j + 1], q - j), e = Math.max(0, Math.abs(c) - 0.86) / 0.14,
      an = a(u) + w(u) * c;
    return [x(u) - wolb * c * c - kt * e ** 1.4, r * Math.cos(an), r * Math.sin(an)];
  }, { um: true });
}

// ---------- Cockpit ----------
// Cockpit unter der Kanzel: Wanne, Armaturentraeger, Schalensitze, Lenkrad mit Anzeige (dreht mit dem Vorderrad). sitze = [[x, f, Breite = 1], ...], fahrer = x des
// Fahrers
function c2Cockpit(g, A, K, { dunkel, innen, akzent, sitz, schirmFarbe = "#5cc8ff", sitze, fahrer, fv, fh, boden = 0.17, brett = 0.62, name = "" }) {
  const { gitter, kissen, geoZu, tafel } = A, xk = f => Math.max(0.03, K.xk(f) - 0.012), N = 26, FW = mbLin(fv, fh, N),
    kante = f => K.hoch(f, Math.max(0.02, xk(f))) - 0.004;
  // Wanne, Boden, Rueckwand im Bogen der Kanzel, Stirnwand
  gitter(innen, N, 5, (i, j) => {
    const f = FW[i], u = j / 5, y = lerp(kante(f), boden, u ** 1.2), x = Math.max(0.02, xk(f) - 0.05 * Math.sin(u * Math.PI / 2));
    return [[x, y, -f], [-1, 0.1, 0]];
  }, 2);
  gitter(dunkel, N, 1, (i, j) => { const f = FW[i]; return [[Math.max(0.02, xk(f) - 0.05) * (j ? 0 : 1), boden, -f], [0, 1, 0]]; }, 2);
  gitter(
    innen, 14, 4, (i, j) => { const p = K.P(K.uf(fh), K.vk(fh) * i / 14); return [[Math.max(0, p[0] - 0.012), lerp(boden, p[1] - 0.014, j / 4), -fh], [0, 0, -1]]; }, 2
  );
  gitter(innen, 1, 1, (i, j) => [[i * (xk(fv) + 0.01), j ? kante(fv) : boden - 0.01, -fv], [0, 0, 1]], 2, true);
  // Armaturentraeger
  const PR = [[fv - 0.02, 0.02], [brett + 0.24, 0.03], [brett + 0.1, 0.022], [brett + 0.03, -0.01], [brett, -0.06], [brett + 0.02, -0.16], [brett + 0.12, -0.3]],
    yB = kante(brett) - 0.02, B = f => Math.max(0.02, xk(Math.min(fv - 0.03, f)) - 0.015);
  gitter(innen, 18, PR.length - 1, (i, j) => {
    const [f, dy] = PR[j], x = lerp(-1, 1, i / 18) * B(f), a = PR[Math.max(0, j - 1)], b = PR[Math.min(PR.length - 1, j + 1)],
      q = A.ein([0, a[0] - b[0], -(a[1] - b[1])]);
    return [[x, (j ? yB : Math.min(yB, kante(f) - 0.012)) + (j ? dy : 0) - 0.03 * (x / 0.7) ** 2 * (j > 2 ? 0 : 1), -f], [0, q[1], -q[2]]];
  }, 1);
  // Schalensitze mit Seitenwangen und Farbstreifen
  for (const [x, f, br = 1] of sitze) {
    const S = (m, dx, y, df, a, b, c, e, rx) => kissen(m, x + dx * br, y, f + df, a * br, b, c, e, rx);
    S(sitz, 0, 0.3, 0.02, 0.2, 0.07, 0.27, 0.45, 0.16); S(sitz, 0, 0.59, -0.27, 0.19, 0.31, 0.06, 0.5, 0.42);
    S(sitz, 0, 0.9, -0.44, 0.115, 0.075, 0.045, 0.55, 0.3);
    for (const k of [-1, 1]) {
      S(innen, k * 0.2, 0.35, 0.02, 0.045, 0.085, 0.25, 0.5, 0.16); S(innen, k * 0.2, 0.6, -0.235, 0.045, 0.25, 0.09, 0.5, 0.42);
      S(innen, k * 0.165, 0.8, -0.35, 0.05, 0.08, 0.065, 0.55, 0.4);
    }
    S(innen, 0, 0.57, -0.315, 0.2, 0.33, 0.05, 0.45, 0.42); S(akzent, 0, 0.62, -0.212, 0.012, 0.24, 0.012, 0.6, 0.42);
  }
  if (sitze.length === 2) {
    kissen(innen, 0, 0.3, 0.05, 0.085, 0.13, 0.55, 0.3);
    for (let k = 0; k < 4; k++) geoZu(akzent, mbQuader(0.05, 0.004, 0.012, 0.001).clone().translate(0, 0.434, -(0.3 - k * 0.05)));
  }
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 192; const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace;
  const schirm = new THREE.MeshBasicMaterial({ map: tx }),
    male = v => {
      const c = cv.getContext("2d"); c.fillStyle = "#04070c"; c.fillRect(0, 0, 512, 192); c.strokeStyle = "#1c2836"; c.lineWidth = 10;
      c.beginPath(); c.arc(256, 150, 112, Math.PI, 2 * Math.PI); c.stroke(); c.strokeStyle = schirmFarbe; c.beginPath();
      c.arc(256, 150, 112, Math.PI, Math.PI * (1 + Math.min(1, v / 340))); c.stroke();
      c.fillStyle = "#fff"; c.textAlign = "center"; c.font = "800 78px system-ui, sans-serif"; c.fillText(Math.round(v), 256, 142);
      c.font = "600 20px system-ui, sans-serif"; c.fillStyle = "#8fa3b8"; c.fillText("km/h", 256, 172); c.textAlign = "left";
      c.font = "700 20px system-ui, sans-serif"; c.fillStyle = schirmFarbe; c.fillText(name, 16, 34); c.fillStyle = "#8fa3b8";
      c.fillText("412 km", 16, 172); c.textAlign = "right"; c.fillText(v > 1 ? "D" : "P", 494, 34);
      for (let k = 0; k < 9; k++) { c.fillStyle = k < 7 ? schirmFarbe : "#1c2836"; c.fillRect(398 + k * 11, 156, 7, 18); }
      tx.needsUpdate = true;
    };
  male(0);
  const yA = yB + 0.03, S1 = (x, y, f, w, h, rx) => { geoZu(innen, mbQuader(w + 0.014, h + 0.014, 0.014, 0.004).clone().rotateX(rx).translate(x, y, -f)); };
  S1(fahrer, yA, brett + 0.03, 0.26, 0.0975, -0.25);
  const anz = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.0975), schirm);
  anz.position.set(fahrer, yA + 0.002, -(brett + 0.03) + 0.0085); anz.rotation.x = -0.25; g.add(anz);
  A.S.fertig(g, m => !m.isMeshBasicMaterial && !m.transparent);
  // Lenkrad: oben offen, unten flach
  const lenk = new THREE.Group(), neig = new THREE.Group(), fl = brett - 0.13;
  neig.position.set(fahrer, yB - 0.035, -fl); neig.rotation.x = -0.3; neig.add(lenk);
  const rund = [];
  for (let k = 0; k < 40; k++) {
    const a = k / 40 * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
    rund.push(new THREE.Vector3(0.168 * Math.sign(c) * Math.abs(c) ** 0.75, Math.max(-0.1, 0.128 * Math.sign(s) * Math.abs(s) ** 0.75), 0));
  }
  geoZu(sitz, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rund, true), 72, 0.0135, 9, true));
  for (const s of [-1, 1]) geoZu(akzent, mbQuader(0.095, 0.022, 0.012, 0.004).clone().translate(s * 0.105, -0.006, -0.004));
  geoZu(innen, mbQuader(0.11, 0.09, 0.03, 0.01)); geoZu(akzent, mbQuader(0.04, 0.012, 0.004, 0.001).clone().translate(0, 0.024, 0.017));
  A.S.fertig(lenk, () => false);
  geoZu(innen, new THREE.CylinderGeometry(0.028, 0.035, 0.18, 14).rotateX(Math.PI / 2).translate(0, 0, -0.1));
  A.S.fertig(neig, () => false); g.add(neig);
  // Rueckgabe: nach dem Bau der Raeder aufrufen; Lenkrad folgt dem Einschlag, Tempo aus der Drehung des Vorderrads
  return (wheels, r) => {
    const T0 = { r: 0, t: 0, v: 0, s: -1 };
    anz.onBeforeRender = () => {
      lenk.rotation.z = wheels[0].piv.rotation.y * 3;
      const t = performance.now(), dt = (t - T0.t) / 1000, q = wheels[0].spin.rotation.x;
      if (dt < 0.08) return; const v = dt < 0.6 ? Math.abs(q - T0.r) * r / dt * 3.6 : 0;
      T0.v += (Math.min(420, v) - T0.v) * Math.min(1, dt * 7); T0.r = q; T0.t = t; const k = T0.v < 1.5 ? 0 : Math.round(T0.v);
      if (k !== T0.s) male(T0.s = k);
    };
  };
}
