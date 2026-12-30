// Gotham Police Van 2: Hochdach, Schutzgitter, Blaulichtbalken, im Laderaum Baenke. buildPolizeiVan2() -> { g, wheels, beacon, tueren }: tueren(k) oeffnet beide
// Hecktueren (k = 0 zu .. 1 offen). Koordinaten: f = vorne (z = -f), y = hoch, x = rechts.
// Aus dem Batverse hierher umgezogen (Nicolas 2026-12-31).
"use strict";

// Radlauf ausschneiden, Kante nach innen ziehen und Radhaus schliessen (Regel "Radhaus geschlossen": dunkle Schale bis xi, Wand bis zum Wagenboden y0; geschnitten wird nur ausserhalb von xa)
function av2Radhaus(A, o, P, { kante, dunkel, xi = 0.56, xa = 0.86, y0 = 0.13, lippe = 0.03, fase = 0.006 }) {
  const V = [...P, [P[P.length - 1][0], -0.3], [P[0][0], -0.3]], L = o.F.auf("S", P),
    c = [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length], N = P.map((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1;
    let n = [y / l, -x / l];
    if (n[0] * (c[0] - p[0]) + n[1] * (c[1] - p[1]) < 0) n = [-n[0], -n[1]];
    return [0, n[1], -n[0]];
  });
  o.raus("S", [V], p => p[0] > xa);
  const n = P.length - 1, pt = (i, dx, h = 0) => {
    const p = L[i][0];
    return [p[0] - dx, p[1] + N[i][1] * h, p[2] + N[i][2] * h];
  };
  A.gitter(kante, n, 2, (i, j) => [pt(i, [0, fase, lippe][j], [0, fase * 0.35, fase * 0.35][j]),
    j ? N[i] : av2Ein([N[i][0] + L[i][1][0], N[i][1] + L[i][1][1], N[i][2] + L[i][1][2]])], 2, true);
  const Y = (x, p) => p[1] < 0.45 ? p[1] : Math.min(p[1], o.F.pkt(...o.F.ort('O', x, -p[2]))[1] - 0.012), S = L.map((_, i) => {
    const p = pt(i, lippe, fase * 0.35);
    return mbLin(0, 1, 4).map(k => {
      const x = lerp(p[0], xi, k);
      return [x, k ? Y(x, p) : p[1], p[2]];
    });
  });   // die Schale bleibt unter Haube und Kotfluegel
  A.gitter(dunkel, n, 4, (i, j) => [S[i][j], N[i]], 2, true);
  A.gitter(dunkel, n, 1, (i, j) => [[xi, j ? y0 : S[i][4][1], S[i][4][2]], [1, 0, 0]], 2, true);
}
// Schacht: Ausschnitt V im Bauteil o, Kante in kante-Farbe, dahinter dunkel bis t, Wabengitter in der Tiefe tn; zu = false: die Seite vom letzten zum ersten Punkt liegt in der Wagenmitte und bekommt keine Wand
function av2Schacht(A, o, art, V, hin, { rand, dunkel, netz, t = 0.15, tn = 0.045, eng = 0.02, kante = 0.03, zu = true } = {}) {
  o.raus(art, [V]);
  const [, P1] = av2Rand(A, o.F, rand, art, V, kante, { hin, eng: zu ? eng : 0, zu }), ab = d => P1.map(p => p.map((v, k) => v + hin[k] * (d - kante))), P2 = ab(t),
    vor = hin.map(v => -v), im = av2Blickbild(art);
  av2Wand(A, dunkel, P1, P2, { zu });
  av2Boden(A, dunkel, P2, vor);
  if (netz) av2Boden(A, netz, ab(tn), vor, { uv: im });
  return P1;
}
// Strang entlang eines Grundrisses W [[x, z], ...] (von vorne Mitte ueber rechts nach hinten Mitte) mit Querprofil Q [[Abstand nach aussen, y], ...] von innen oben ueber aussen nach unten: Stossstangen, Leisten, Trittbretter
function av2Strang(A, m, W, Q, { seiten = 2, grad = 32, um = true, enden = false } = {}) {
  const N = W.map((p, i) => {
    const a = W[Math.max(0, i - 1)], b = W[Math.min(W.length - 1, i + 1)], x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1;
    return p[0] < 1e-3 ? [0, Math.sign(p[1])] : [z / l, -x / l];
  }), pt = (i, j) => [Math.max(0, W[i][0] + N[i][0] * Q[j][0]), Q[j][1], W[i][1] + N[i][1] * Q[j][0]];
  const g = mbGitter(W.length - 1, Q.length - 1, pt, um).toNonIndexed();
  g.userData.grad = grad;
  A.geoZu(m, g, seiten);
  if (enden) for (const i of [0, W.length - 1]) av2Boden(A, m, Q.map((_, j) => pt(i, j)),
    i ? av2Minus([W[i][0], 0, W[i][1]], [W[i - 1][0], 0, W[i - 1][1]]) : av2Minus([W[0][0], 0, W[0][1]], [W[1][0], 0, W[1][1]]), { seiten });
}
// ==== Bausatz pol2 (2026-12-26) ====
// Leitlinie mit eigener Rundung je Knick: T = [[f, x, y, r], ...] von vorne nach hinten; r = halbe Laenge der Rundung, ohne Angabe so weich wie moeglich
const pol2Zug = T => {
  const n = T.length - 1, H = T.map((q, k) => k && k < n ? Math.min(q[3] ?? 9, 0.499 * (T[k - 1][0] - q[0]), 0.499 * (q[0] - T[k + 1][0])) : 0), g = (a, b, f) => {
    const w = (a[0] - f) / (a[0] - b[0]);
    return [lerp(a[1], b[1], w), lerp(a[2], b[2], w)];
  };
  return f => {
    let i = 0;
    while (i < n - 1 && f < T[i + 1][0]) i++;
    for (const k of [i, i + 1]) {
      const h = H[k], d = T[k][0] - f;
      if (!h || Math.abs(d) >= h) continue;
      const z = (d + h) / (2 * h), w = 1 - z, A = g(T[k - 1], T[k], T[k][0] + h), C = g(T[k], T[k + 1], T[k][0] - h);
      return [0, 1].map(c => w * w * A[c] + 2 * w * z * T[k][c + 1] + z * z * C[c]);
    }
    return g(T[i], T[i + 1], f);
  };
};
// Leitlinien eines Hauptblechs von LF bis LH wie av2Leit, mit pol2Zug; L.z(f) = [x, y]
const pol2Leit = (LF, LH, sv = 0.2, sh = 0.12) => T => {
  const Z = pol2Zug(T), a = LF - T[0][0], e = T[T.length - 1][0] - LH, L = u => {
    const f = lerp(LF, LH, u) - a * Math.max(0, 1 - u / sv) ** 2 + e * Math.max(0, 1 - (1 - u) / sh) ** 2, [x, y] = Z(f);
    return [x, y, -f];
  };
  L.z = Z;
  return L;
};
// Tabelle [[f, Wert], ...] (f fallend) als Funktion von u auf einem Blech von LF bis LH
const pol2Tab = (LF, LH) => T => u => {
  const f = lerp(LF, LH, u);
  let i = 0;
  while (i < T.length - 2 && f < T[i + 1][0]) i++;
  return lerp(T[i][1], T[i + 1][1], clamp01((T[i][0] - f) / (T[i][0] - T[i + 1][0])));
};
// Querlinie um den Bug bzw. das Heck: T = [[x, y, f], ...] von der Wagenmitte zur Seite, ende = Punkt dahinter auf dem Hauptblech (die Kurve laeuft dort ohne Knick weiter)
const pol2Quer = (T, ende) => {
  const n = T.length - 1, P = i => i < 0 ? [-T[-i][0], T[-i][1], T[-i][2]] : i > n ? ende : T[i];
  return a => {
    const s = Math.max(0, Math.min(n - 1e-9, a * n)), i = Math.floor(s), v = s - i, [p, q, r, t] = [P(i - 1), P(i), P(i + 1), P(i + 2)],
      h = k => 0.5 * (2 * q[k] + (r[k] - p[k]) * v + (2 * p[k] - 5 * q[k] + 4 * r[k] - t[k]) * v * v + (3 * q[k] - p[k] - 3 * r[k] + t[k]) * v ** 3);
    return [h(0), h(1), -h(2)];
  };
};
// Rand eines Blechs als [Punkt, Normale, Richtung vom Blech weg]: "vorn" (u 0), "hinten" (u 1), "oben" (t am Ende)
const pol2Rand = (F, wo, L) => L.map(q => {
  const [u, t, du, dt] = wo === "vorn" ? [0, q, 1e-3, 0] : wo === "hinten" ? [1, q, -1e-3, 0] : [q, F.J, 0, -0.01], p = F.pkt(u, t), n = F.nrm(u, t),
    d = av2Minus(p, F.pkt(u + du, t + dt)), s = d[0] * n[0] + d[1] * n[1] + d[2] * n[2];
  return [p, n, av2Ein(d.map((c, k) => c - n[k] * s))];
});
// Gerollte Blechkante mit Radius r, danach tief nach innen: Hauben- und Tuerkanten sind so nie papierduenn. grund = dunkles Band hinter dem Spalt
const pol2Falz = (A, m, L, r = 0.006, tief = 0.014, seiten = 2) => pol2Netz(A, m, L.length - 1, 5, (i, j) => {
  const [p, n, d] = L[i], w = Math.min(j, 4) / 4 * Math.PI / 2, s = Math.sin(w), c = Math.cos(w), z = j === 5 ? tief : 0;
  return [[0, 1, 2].map(k => p[k] + d[k] * r * s - n[k] * (r * (1 - c) + z)), [0, 1, 2].map(k => n[k] * c + d[k] * s)];
}, seiten);
const pol2Grund = (A, m, L, weg = 0.008, tief = 0.016, b = 0.04, seiten = 2) => A.band(m, L.map(([p, n, d]) => [[0, 1, 2].map(k => p[k] + d[k] * weg - n[k] * tief), n]),
  b, seiten);
// Gewoelbtes Vieleck um d enger (Scheibe in ihrer Dichtung)
const pol2Enger = (P, d) => {
  const n = P.length;
  let fl = 0;
  P.forEach((a, i) => {
    const c = P[(i + 1) % n];
    fl += a[0] * c[1] - c[0] * a[1];
  });
  const s = Math.sign(fl), G = P.map((a, i) => {
    const c = P[(i + 1) % n], x = c[0] - a[0], y = c[1] - a[1], l = Math.hypot(x, y);
    return [-y / l * s, x / l * s, -(-y * a[0] + x * a[1]) / l * s - d];
  });
  return P.map((_, i) => {
    const a = G[(i + n - 1) % n], b = G[i], D = a[0] * b[1] - b[0] * a[1];
    return [(-a[2] * b[1] + b[2] * a[1]) / D, (-a[0] * b[2] + b[0] * a[2]) / D];
  });
};
// Beschriftetes Stueck Haut: rechts mit uR, links gespiegelt mit uL (beide rechnen mit dem Punkt auf der rechten Seite), so bleibt Schrift auf beiden Seiten lesbar
const pol2Bild = (A, m, H, uR, uL) => {
  if (!H.p.length) return;
  A.S.put(m, av2Geo(H, uR));
  if (!uL) return;
  const o = A.S.put(m, av2Geo(H, uL));
  A.S.T.get(m).pop();
  A.S.nimm(m, A.S.spiegel(o));
};
// Lack mit Bild: gleicher Glanz wie der Lack daneben, Grund in derselben Farbe
const pol2LackBild = (lack, t) => {
  const m = lack.clone();
  m.color.set(0xffffff);
  m.map = t;
  m.userData = { ...lack.userData };
  return m;
};
const pol2Maschen = () => pol2Einmal("maschen", () => {
  const t = canvasTex(64, 64, c => {
    c.clearRect(0, 0, 64, 64);
    c.strokeStyle = "#ffffff";
    c.lineWidth = 8;
    for (const s of [-64, 0, 64]) {
      c.beginPath();
      c.moveTo(s, 0);
      c.lineTo(s + 64, 64);
      c.moveTo(s + 64, 0);
      c.lineTo(s, 64);
      c.stroke();
    }
  }, 1 / 0.026, 1 / 0.026);
  return M(0x2b2e32, { map: t, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.5 });
});
// Gemeinsame Stoffe der Polizeifahrzeuge: Lack mit Klarlack, Kunststoff, Gummi, Chrom, Glas (Kennzeichen glas = in der Fahrersicht ausgeblendet), Leuchtenglas, Innenraum
function pol2Stoffe(env, farbe, iF = 0x3b3e44, sF = 0x2b2d31) {
  const { phy, std } = c2Mat(env);
  const lack = phy(farbe, { metalness: 0.15, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.03 }, 0.4),
    schwarz = std(0x111214, { metalness: 0.2, roughness: 0.55 }, 0.35), gummi = M(0x0c0d0e, { roughness: 0.8 }), dunkel = M(0x08090a, { roughness: 0.92 }),
      chrom = std(0xe6e8ea, { metalness: 1, roughness: 0.12 }, 1), silber = std(0xc4c9ce, { metalness: 0.6, roughness: 0.3 }, 0.6),
        stahl = std(0x7d8187, { metalness: 0.75, roughness: 0.42 }, 0.5);
  const glas = phy(0x0e151b, { metalness: 0.2, roughness: 0.03, transparent: true, opacity: 0.46, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false }, 1.25);
  glas.userData.glas = 1;
  const klar = phy(0xe4edf3, { metalness: 0, roughness: 0.04, transparent: true, opacity: 0.2, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false }, 1.4);
  const licht = new THREE.MeshBasicMaterial({ color: 0xf3f8ff }), rot = pol2Leuchte(env, "rot", "#9c0d08", "#e23a26", 0xff2a14, 0.5),
    amber = pol2Leuchte(env, "amber", "#c4660c", "#f0a03c", 0xff8a10, 0.35), weiss = pol2Leuchte(env, "weiss", "#c9ced2", "#ffffff", 0xffffff, 0.12),
      innen = M(iF, { roughness: 0.85, emissive: 0x0a0a0c }), sitz = M(sF, { roughness: 0.72, bumpMap: mbTex("leder", 6, 6), bumpScale: 0.4 }),
        teppich = M(0x141518, { roughness: 1 });
  return { lack, schwarz, gummi, dunkel, chrom, silber, stahl, glas, klar, licht, rot, amber, weiss, innen, sitz, teppich };
}
// ---- Innenraum der Limousine: Verkleidungen, Teppich, Armaturentraeger mit Rundinstrumenten, Mittelteil, Lenkrad, zwei Vordersitze, Rueckbank, Hutablage, Innenspiegel, Pedale.
// vorn = Sitzbezug vorne, hinten = Rueckbank; Rueckgabe: nach dem Bau der Raeder aufrufen, dann dreht das Lenkrad mit und die Nadel zeigt das Tempo ----
const pol2Uhren = () => pol2Einmal("uhren", () => {
  const t = canvasTex(1024, 320, (c, w, h) => {
    c.fillStyle = "#0b0c0e";
    c.fillRect(0, 0, w, h);
    const uhr = (x, y, r, n, zahl, titel, rot = 99) => {
      c.strokeStyle = "#3a3f46";
      c.lineWidth = 6;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.stroke();
      for (let k = 0; k <= n * 2; k++) {
        const a = Math.PI * (0.75 + 1.5 * k / n / 2), l = k % 2 ? 0.9 : 0.82;
        c.strokeStyle = k / 2 >= rot ? "#ff4a2a" : "#e9eef2";
        c.lineWidth = k % 2 ? 3 : 5;
        c.beginPath();
        c.moveTo(x + Math.cos(a) * r * 0.96, y + Math.sin(a) * r * 0.96);
        c.lineTo(x + Math.cos(a) * r * l, y + Math.sin(a) * r * l);
        c.stroke();
        if (!(k % 2)) {
          c.fillStyle = "#e9eef2";
          c.font = `700 ${r * 0.17 | 0}px Arial`;
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillText(zahl(k / 2), x + Math.cos(a) * r * 0.65, y + Math.sin(a) * r * 0.65);
        }
      }
      c.fillStyle = "#8d99a5";
      c.font = `600 ${r * 0.14 | 0}px Arial`;
      c.fillText(titel, x, y + r * 0.42);
    };
    uhr(400, 165, 142, 11, k => k * 20, "km/h");
    uhr(735, 165, 118, 7, k => k, "x 1000", 6);
    uhr(150, 105, 74, 2, k => ["E", "½", "F"][k], "Tank");
    uhr(150, 245, 58, 2, k => ["C", "", "H"][k], "°C");
    c.fillStyle = "#0a2a12";
    c.fillRect(885, 70, 110, 44);
    c.fillStyle = "#6dff9a";
    c.font = "700 30px Consolas, monospace";
    c.fillText("P R D", 940, 93);
    [["#ffb12e", "O"], ["#3fd85a", "<"], ["#3fd85a", ">"], ["#ff4a2a", "!"]].forEach(([f, s], i) => {
      c.fillStyle = i ? "#22262b" : f;
      c.fillText(s, 905 + i * 27, 160);
    });
    c.fillStyle = "#c9d0d6";
    c.font = "600 24px Consolas, monospace";
    c.fillText("081 417", 940, 215);
  });
  return new THREE.MeshBasicMaterial({ map: t, color: 0xc4ccd2 });
});
const pol2Schirm = (key, w, h, malen, hell = 0xe4e8ea) => pol2Einmal("schirm" + key, () => new THREE.MeshBasicMaterial({ color: hell, map: canvasTex(w, h, malen) }));
// Lenkrad mit Saeule und Hebeln bei (x, y, f), Neigung n; uhr = [y, f, Neigung] der Instrumententafel (Nadel). bauLenk() nach dem Buendeln der festen Teile, fertig(wheels, r) nach dem Bau der Raeder
function pol2Lenkung(K, { x, y: yl, f: fl, n = -0.36, uhr: [yu, fu, nu] }) {
  const { g, A, innen, schwarz } = K, { geoZu } = A;
  geoZu(schwarz, kb2Wulst([[0, fl + 0.02, x, yl + 0.008, 0.085, 0.075], [0.5, fl + 0.11, x, yl - 0.02, 0.12, 0.11], [1, fl + 0.25, x, yl - 0.06, 0.13, 0.12]],
    { n: 6, m: 16 }));
  geoZu(schwarz, mbStab([x - 0.06, yl, -fl - 0.05], [x - 0.22, yl + 0.03, -fl - 0.02], 0.007, 8));
  geoZu(schwarz, mbStab([x + 0.06, yl, -fl - 0.06], [x + 0.23, yl + 0.055, -fl - 0.01], 0.008, 8));
  geoZu(schwarz, new THREE.SphereGeometry(0.016, 12, 8).translate(x + 0.235, yl + 0.057, -fl - 0.01));
  const lenk = new THREE.Group(), neig = new THREE.Group(), nadel = new THREE.Group();
  neig.position.set(x, yl + 0.012, -fl);
  neig.rotation.x = n;
  neig.add(lenk);
  g.add(neig);
  const bauLenk = () => {
    geoZu(schwarz, new THREE.TorusGeometry(0.183, 0.0145, 10, 48));
    for (const a of [0.12, Math.PI - 0.12, -1.05, Math.PI + 1.05]) {
      const p = [Math.cos(a) * 0.05, Math.sin(a) * 0.045, -0.008], q = [Math.cos(a) * 0.178, Math.sin(a) * 0.178, 0];
      const o = kb2Achse(mbQuader(0.034, 0.135, 0.016, 0.005).clone().translate(0, 0.0675, 0), p, q);
      geoZu(schwarz, o);
    }
    const h = new THREE.SphereGeometry(1, 20, 12), P = h.attributes.position, k = (v, e) => Math.sign(v) * Math.abs(v) ** e;
    for (let i = 0; i < P.count; i++) P.setXYZ(i, k(P.getX(i), 0.6) * 0.082, k(P.getY(i), 0.6) * 0.066, k(P.getZ(i), 0.6) * 0.03);
    h.computeVertexNormals();
    geoZu(innen, h);
    A.S.fertig(lenk, () => false);
    geoZu(pol2Einmal("nadel", () => new THREE.MeshBasicMaterial({ color: 0xff5a2a })), new THREE.PlaneGeometry(0.0028, 0.046).translate(0, 0.02, 0));
    geoZu(schwarz, new THREE.CylinderGeometry(0.006, 0.006, 0.004, 12).rotateX(Math.PI / 2));
    A.S.fertig(nadel, () => false);
  };
  return { bauLenk, fertig: (wheels, r) => {
    const N = new THREE.Group();
    N.position.set(x + (400 / 1024 - 0.5) * 0.396, yu - (165 / 320 - 0.5) * 0.124, -fu + 0.003);
    N.rotation.x = nu;
    N.add(nadel);
    g.add(N);
    const T0 = { r: 0, t: 0, v: 0 }, m = lenk.children[0];
    nadel.rotation.z = Math.PI * 0.75;
    m.onBeforeRender = () => {
      lenk.rotation.z = wheels[0].piv.rotation.y * 3;
      const t = performance.now(), dt = (t - T0.t) / 1000, q = wheels[0].spin.rotation.x;
      if (dt < 0.05) return;
      const v = dt < 0.6 ? Math.abs(q - T0.r) * r / dt * 3.6 : 0;
      T0.v += (Math.min(230, v) - T0.v) * Math.min(1, dt * 6);
      T0.r = q;
      T0.t = t;
      nadel.rotation.z = Math.PI * (0.75 - 1.5 * T0.v / 220);
    };
  } };

}
function pol2Sitz(A, m, m2, x, f, { b = 1, dick = 1, y = 0, fuss = 0.3 } = {}) {
  const geoZu = (q, geo) => A.geoZu(q, geo.translate(0, y, 0)), kissen = (q, a, c, ...r) => A.kissen(q, a, c + y, ...r);
  kissen(m, x, 0.5, f + 0.02, 0.235 * b, 0.07 * dick, 0.262, 0.42, 0.09);
  kissen(m, x, 0.805, f - 0.275, 0.225 * b, 0.3, 0.062 * dick, 0.42, 0.2);
  for (const s of [-1, 1]) {
    kissen(m2, x + s * 0.212 * b, 0.525, f + 0.01, 0.045, 0.062, 0.255, 0.5, 0.09);
    kissen(m2, x + s * 0.2 * b, 0.79, f - 0.245, 0.045, 0.255, 0.066, 0.5, 0.2);
    geoZu(A.chrom, mbStab([x + s * 0.055, 1.06, -f + 0.325], [x + s * 0.055, 1.14, -f + 0.345], 0.006, 8));
  }
  kissen(m, x, 1.165, f - 0.345, 0.125, 0.078, 0.045, 0.5, 0.12);
  kissen(m2, x, 0.79, f - 0.318, 0.235 * b, 0.32, 0.045, 0.35, 0.2);
  A.kasten(m2, x - 0.2, x + 0.2, fuss, 0.45 + y, f + 0.22, f - 0.24, 1, 0.02);
}
// ---- Stahlrad mit Lochkranz und Kappe: n Loecher, loch = [Mitte, halbe Hoehe, halbe Breite] als Anteil von R; f = Felge, k = Kappe ----
function pol2Lochkranz(A, m, R, h, { n, r0, r1, loch: [lm, lh, lb], ecke = 0.75, tiefe = 0.018 }) {
  const X = r => h - 0.013 - 0.036 * clamp01((r / R - 0.42) / 0.46) ** 1.25, B = [], q = 4, D = Math.PI / n, k = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  for (let i = 0; i < q; i++) B.push([lerp(-D, D, i / q), r0 * R]);
  for (let i = 0; i < q; i++) B.push([D, lerp(r0, r1, i / q) * R]);
  for (let i = 0; i < q; i++) B.push([lerp(D, -D, i / q), r1 * R]);
  for (let i = 0; i <= q; i++) B.push([-D, lerp(r1, r0, i / q) * R]);
  const L = [];
  for (let s = 0; s < n; s++) {
    const a0 = s / n * Math.PI * 2;
    L.push(mbGitter(B.length - 1, 4, (i, j) => {
      const [ph, rb] = B[i], w = Math.atan2((rb - lm * R) / (lh * R), ph * lm / lb), e = [0.93, 0.98, 1, 1.13][Math.min(3, j)],
        hr = lm * R + k(Math.sin(w), ecke) * lh * R * e, hp = k(Math.cos(w), ecke) * lb / lm * e, r = j === 4 ? rb : hr, p = (j === 4 ? ph : hp) + a0;
      return [X(r) - [tiefe, 0.006, 0.0022, 0, 0][j], r * Math.cos(p), r * Math.sin(p)];
    }, false).toNonIndexed());
  }
  const g = mergeGeometries(L), P = g.attributes.position, z = 6 * 4 - 1;
  {
    const v = i => [P.getX(i), P.getY(i), P.getZ(i)], x = av2Kreuz(av2Minus(v(z - 1), v(z - 2)), av2Minus(v(z), v(z - 2)));
    if (x[0] < 0) for (let i = 0; i < P.count; i += 3) {
      const a = v(i + 1), b = v(i + 2);
      P.setXYZ(i + 1, ...b);
      P.setXYZ(i + 2, ...a);
    }
  }
  g.userData.grad = 48;
  A.geoZu(m, g);
}
function pol2Raeder(K, L, { felge, kappe, kranz, bett = K.schwarz }) {
  const { g, A, stahl, schwarz } = K, stil = (A, R, h) => {
    c2Horn(A, felge, R, h);
    pol2Lochkranz(A, felge, R, h, kranz);
    A.dreh(felge, [[R * 0.915, h - 0.062], [R * 0.9, h - 0.05], [R * kranz.r1, h - 0.049]].reverse(), 60, 30);
    A.dreh(felge, [[R * kranz.r0, h - 0.0145], [R * 0.4, h - 0.0125], [R * 0.36, h - 0.016], [R * 0.335, h - 0.034]].reverse(), 48, 50);
    A.dreh(kappe, [[R * 0.333, h - 0.04], [R * 0.338, h - 0.024], [R * 0.325, h - 0.012], [R * 0.27, h - 0.0045], [R * 0.17, h - 0.001], [R * 0.1, h + 0.0005],
      [0, h + 0.001]], 40, 40);
    A.dreh(schwarz, [[R * 0.34, h - 0.026], [R * 0.346, h - 0.024], [R * 0.34, h - 0.021]], 40);
    A.geoZu(felge, mbStab([h - 0.052, R * 0.86, 0], [h - 0.02, R * 0.835, 0], 0.004, 7));
  }, sch = K.std(0x74777b, { metalness: 0.6, roughness: 0.5 }, 0.5);
  return c2Raeder(g, A, L, { stil, bett, scheibe: sch, zange: stahl, stahl: sch });
}
// Lichtbalken mit acht Segmenten (links rot, rechts blau): je Segment farbige Haube, LED-Feld vorne und hinten im verspiegelten Rahmen, in der Mitte Arbeitslicht nach vorne, an den Enden Strahler zur Seite.
// (0, y, f) = Mitte der Grundplatte, b = Breite, fuss = [x, y der Auflage]
function pol2Balken(K, B, { y, f, b = 1.46, t = 0.29, fuss = [] }) {
  const { A, schwarz, dunkel, chrom, silber, gummi, licht, klar } = K, { geoZu, kasten } = A, P = (x0, x1, r0, r1, d = 0) => {
    const a = f - t / 2 + d, c = f + t / 2 - d, E = (x, z, r, sx, sz) => r ? mbLin(0, 1, 5).map(k => {
      const w = k * Math.PI / 2;
      return [x - sx * r + sx * r * Math.cos(w), z - sz * r + sz * r * Math.sin(w)];
    }) : [[x, z]];
    return [...E(x1 - d, c, r1, 1, 1), ...E(x0 + d, c, r0, -1, 1).reverse(), ...E(x0 + d, a, r0, -1, -1), ...E(x1 - d, a, r1, 1, -1).reverse()];
  }, platte = (m, Q, y0, y1, e, grad = 50) => {
    const o = mbPlatte(Q, y0, y1, e);
    o.userData.grad = grad;
    geoZu(m, o);
  };
  const h = b / 2;
  platte(schwarz, P(-h, h, 0.07, 0.07), y, y + 0.03, 0.006);
  platte(silber, P(-h, h, 0.07, 0.07, 0.006), y + 0.03, y + 0.04, 0.002);
  platte(schwarz, P(-h + 0.012, h - 0.012, 0.06, 0.06, 0.016), y + 0.04, y + 0.046, 0.002);
  const w = b / 8;
  for (let q = 0; q < 8; q++) {
    const x0 = -h + q * w + 0.004, x1 = x0 + w - 0.008, xm = (x0 + x1) / 2, L = q < 4 ? B.rotL : B.blauL, H = q < 4 ? B.rotH : B.blauH, mitte = q === 3 || q === 4,
      ende = q === 0 || q === 7;
    platte(H, P(x0, x1, q ? 0 : 0.062, q === 7 ? 0.062 : 0, 0.008), y + 0.042, y + 0.128, 0.016);
    for (const s of [-1, 1]) {
      const z = -f + s * 0.052, W = ende ? w - 0.07 : w - 0.036, xa = xm + (q ? q === 7 ? -0.018 : 0 : 0.018), hell = mitte && s < 0;
      geoZu(chrom, mbRahmen([W + 0.012, 0.062, 0.008], [W, 0.048, 0.005], 0.02, 0, 2).rotateX(s * Math.PI / 2).translate(xa, y + 0.083, z));
      geoZu(hell ? licht : L, (s > 0 ? new THREE.PlaneGeometry(W, 0.048) : new THREE.PlaneGeometry(W, 0.048).rotateY(Math.PI)).translate(xa, y + 0.083, z + s * 0.007));
      geoZu(schwarz, mbQuader(W + 0.008, 0.058, 0.03, 0.003).clone().translate(xa, y + 0.081, z - s * 0.014));
    }
    kasten(dunkel, x0 + 0.004, x1 - 0.004, y + 0.046, y + 0.054, f + 0.03, f - 0.03, 1, 0.002);
  }
  for (const s of [-1, 1]) {
    const x = s * (h - 0.034);
    geoZu(chrom, mbDreh([[0.03, 0], [0.026, -0.012], [0.012, -0.022]], "x", 18).rotateY(s < 0 ? Math.PI : 0).translate(x, y + 0.083, -f));
    geoZu(licht, new THREE.CylinderGeometry(0.014, 0.014, 0.008, 14).rotateZ(Math.PI / 2).translate(x - s * 0.01, y + 0.083, -f));
  }
  platte(silber, P(-h + 0.02, h - 0.02, 0.05, 0.05, 0.05), y + 0.128, y + 0.134, 0.002);
  void klar;
  for (const [x, yf] of fuss) for (const s of [-1, 1]) {
    geoZu(schwarz, mbPrisma([[f - 0.07, yf + 0.012], [f + 0.07, yf + 0.012], [f + 0.052, y + 0.004], [f - 0.052, y + 0.004]], s * x - 0.03, s * x + 0.03, 0.006));
    kasten(gummi, s * x - 0.045, s * x + 0.045, yf - 0.006, yf + 0.016, f + 0.085, f - 0.085, 1, 0.005);
    geoZu(chrom, mbDreh([[0.009, 0], [0.009, 0.004], [0, 0.007]], "x", 6).rotateY(s < 0 ? Math.PI : 0).translate(s * (x + 0.03), (y + yf) / 2, -f));
  }
}
// Rammbuegel: zwei Rohre mit Gummiauflagen, zwei Querrohre mit Schweissringen, Schubplatte mit Schrauben, zwei Blitzer, Halter zum Rahmen. zF = Bug (f), y0 .. y1, w = Breite wie beim bisherigen
function pol2Rammbuegel(K, B, zF, y0, y1, w, halter = 0.2) {
  const { A, schwarz, gummi, chrom, stahl } = K, { geoZu, kasten } = A, z = -zF - 0.22, xa = w * 0.45,
    rohr = (r, a, b2, s = 14) => kb2Achse(mbDreh([[0, 0], [r * 0.7, 0], [r, r * 0.35], [r, 1 - r * 0.35], [r * 0.7, 1],
      [0, 1]].map(([q, v]) => [q, v > 0.5 ? Math.hypot(b2[0] - a[0], b2[1] - a[1], b2[2] - a[2]) - (1 - v) : v]), "y", s), a, b2);
  for (const s of [-1, 1]) {
    geoZu(schwarz, rohr(0.044, [s * xa, y0, z], [s * xa, y1, z], 18));
    const hp = (y1 - y0) * 0.72, ym = (y0 + y1) / 2 + 0.01;
    geoZu(gummi, mbQuader(0.09, hp, 0.034, 0.01).clone().translate(s * xa, ym, z - 0.05));
    for (let k = 0; k < 9; k++) geoZu(gummi, mbQuader(0.082, hp / 9 * 0.55, 0.014, 0.004).clone().translate(s * xa, ym - hp / 2 + hp / 9 * (k + 0.5), z - 0.068));
    geoZu(schwarz, mbPrisma([[zF + 0.2, y0 + 0.05], [zF + 0.2, y0 + 0.19], [zF - halter + 0.03, y0 + 0.13], [zF - halter, y0 + 0.02], [zF, y0 + 0.02]], s * xa - 0.007,
      s * xa + 0.007, 0.002));
    for (const y of [y0 + 0.12, y1 - 0.08]) geoZu(stahl, mbDreh([[0.036, -0.008], [0.042, -0.004], [0.042, 0.004], [0.036, 0.008]], "x", 16).translate(s * (xa - 0.05), y,
      z));
  }
  for (const y of [y0 + 0.12, y1 - 0.08]) geoZu(schwarz, mbStab([-xa, y, z], [xa, y, z], 0.034, 16));
  kasten(schwarz, -w * 0.28, w * 0.28, y0 + 0.145, y0 + 0.335, zF + 0.27, zF + 0.244, 1, 0.006);
  for (const s of [-1, 1]) {
    for (const y of [y0 + 0.17, y0 + 0.31]) geoZu(chrom, mbDreh([[0, 0.279], [0.006, 0.278], [0.011, 0.274], [0.011, 0.27]].reverse(), "z", 6).translate(s * w * 0.245, y,
      -zF));
    geoZu(stahl, mbStab([s * w * 0.2, y0 + 0.13, z], [s * w * 0.2, y0 + 0.17, z - 0.03], 0.014, 8));
  }
  for (const s of [-1, 1]) {
    const x = s * w * 0.17, y = y1 - 0.08;
    geoZu(schwarz, mbQuader(0.13, 0.066, 0.05, 0.008).clone().translate(x, y, z - 0.04));
    geoZu(s < 0 ? B.rotL : B.blauL, new THREE.PlaneGeometry(0.112, 0.046).rotateY(Math.PI).translate(x, y, z - 0.0678));
  }
}
// Suchscheinwerfer: Chromkopf mit Spiegel und Glas auf einem Arm; (x, y, f) = Mitte, arm = Punkt an der Saeule
function pol2Sucher(K, x, y, f, arm, r = 0.062) {
  const { A, chrom, schwarz, licht, klar } = K, { geoZu } = A;
  geoZu(chrom, mbDreh([[0, -0.075], [0.02, -0.074], [0.042, -0.06], [0.056, -0.032], [r, 0.01], [r + 0.002, 0.036], [r + 0.004, 0.038], [r + 0.004, 0.05],
    [r - 0.003, 0.052]], "z", 26).translate(x, y, -f));
  geoZu(chrom, mbDreh([[r - 0.003, 0.051], [r * 0.8, 0.01], [r * 0.45, -0.025], [0.01, -0.035]], "z", 24).translate(x, y, -f));
  geoZu(licht, mbDreh([[0.022, -0.02], [0.018, 0.0], [0, 0.006]], "z", 14).translate(x, y, -f));
  geoZu(klar, mbDreh([[r - 0.003, 0.046], [r * 0.6, 0.053], [0, 0.056]], "z", 22).translate(x, y, -f));
  geoZu(schwarz, mbStab([x, y - r * 0.6, -f], [x, y - r - 0.03, -f + 0.006], 0.012, 10));
  geoZu(schwarz, mbRohr([[x, y - r - 0.028, -f + 0.006], [lerp(x, arm[0], 0.4), y - r - 0.03, -f + 0.02], [arm[0], arm[1], -arm[2]]], 0.011, 14, 9));
  geoZu(schwarz, new THREE.SphereGeometry(0.018, 12, 8).translate(x, y - r - 0.03, -f + 0.006));
}
// Stabantenne mit Fuss und Feder
function pol2Antenne(K, x, y, z, h, r = 0.0035) {
  const { A, schwarz, stahl } = K;
  A.geoZu(schwarz, mbDreh([[0.024, -0.004], [0.024, 0.006], [0.014, 0.016], [0.011, 0.04], [0.007, 0.044], [0.007, 0.075], [0.004, 0.08]], "y", 14).translate(x, y, z));
  A.geoZu(stahl, new THREE.CylinderGeometry(r * 0.5, r, h - 0.07, 6).translate(x, y + 0.07 + (h - 0.07) / 2, z));
  A.geoZu(schwarz, new THREE.SphereGeometry(r * 1.3, 8, 6).translate(x, y + h, z));
}
// Bordrechner, Funk mit Handmikrofon, Bedienteil fuer Licht und Sirene auf einer Mittelkonsole; (x, f) = Konsole, y0 = Boden
const pol2Rechner = () => pol2Schirm("rechner", 512, 320, (c, w, h) => {
  c.fillStyle = "#081420";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#123a5c";
  c.fillRect(0, 0, w, 34);
  c.fillStyle = "#dfeefa";
  c.font = "700 20px Arial";
  c.textBaseline = "middle";
  c.fillText("GOTHAM POLICE  ·  EINSATZLEITUNG", 12, 18);
  c.fillText("17", w - 34, 18);
  c.fillStyle = "#0d2234";
  c.fillRect(10, 44, 300, 266);
  c.strokeStyle = "#3d6d92";
  c.lineWidth = 5;
  for (const [a, b, d, e] of [[10, 100, 310, 80], [10, 200, 310, 220], [90, 44, 110, 310], [220, 44, 200, 310], [10, 260, 310, 140]]) {
    c.beginPath();
    c.moveTo(a, b);
    c.lineTo(d, e);
    c.stroke();
  }
  c.fillStyle = "#1c4a3a";
  c.fillRect(118, 110, 80, 82);
  c.fillStyle = "#ff4a3a";
  c.beginPath();
  c.arc(214, 150, 9, 0, 7);
  c.fill();
  c.fillStyle = "#4aa8ff";
  c.beginPath();
  c.arc(98, 208, 8, 0, 7);
  c.fill();
  c.font = "600 17px Consolas, monospace";
  ["17  UNTERWEGS", "04  VOR ORT", "22  FREI", "31  FREI", "09  PAUSE"].forEach((s, i) => {
    c.fillStyle = i ? "#a9c6dc" : "#ffd23c";
    c.fillText(s, 324, 62 + i * 30);
  });
  c.fillStyle = "#0d2234";
  c.fillRect(322, 216, 180, 94);
  c.fillStyle = "#ffb27a";
  c.fillText("RUHESTÖRUNG", 332, 238);
  c.fillStyle = "#a9c6dc";
  c.fillText("Kane St. 1939", 332, 264);
  c.fillText("2 Personen", 332, 288);
});
const pol2Tasten = () => pol2Einmal("tasten", () => {
  const t = canvasTex(512, 272, (c, w, h) => {
    c.fillStyle = "#0b0c0d";
    c.fillRect(0, 0, w, h);
    c.textAlign = "center";
    c.textBaseline = "middle";
    const Z = ["1234567890+-", "QWERTZUIOPU*", "ASDFGHJKLOA#", "<YXCVBNM,.-^"];
    for (let j = 0; j < 5; j++) for (let i = 0; i < 12; i++) {
      if (j === 4 && i > 3 && i < 8) continue;
      const x = 8 + i * 41.6, y = 8 + j * 52;
      c.fillStyle = "#2a2d31";
      c.fillRect(x, y, 38, 46);
      c.fillStyle = "#3a3e43";
      c.fillRect(x + 2, y + 2, 34, 38);
      if (j < 4) {
        c.fillStyle = "#dfe4e8";
        c.font = "700 20px Arial";
        c.fillText(Z[j][i], x + 19, y + 22);
      }
    }
    c.fillStyle = "#3a3e43";
    c.fillRect(176, 218, 162, 42);
  });
  return M(0xffffff, { map: t, roughness: 0.7 });
});
const pol2FunkBild = () => pol2Schirm("funk", 512, 512, (c, w, h) => {
  c.fillStyle = "#141618";
  c.fillRect(0, 0, w, h);
  const taste = (x, y, b, t, f = "#2c3136", s = "#d6dce1") => {
    c.fillStyle = f;
    c.fillRect(x, y, b, 38);
    c.fillStyle = s;
    c.font = "700 17px Arial";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(t, x + b / 2, y + 20);
  };
  c.fillStyle = "#050607";
  c.fillRect(20, 20, 472, 150);
  c.fillStyle = "#ff8a1e";
  c.fillRect(150, 40, 212, 60);
  c.fillStyle = "#1a0d02";
  c.font = "700 34px Consolas, monospace";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText("KANAL 04", 256, 72);
  for (const x of [84, 428]) {
    c.fillStyle = "#3a4046";
    c.beginPath();
    c.arc(x, 78, 40, 0, 7);
    c.fill();
    c.strokeStyle = "#eef2f5";
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(x, 78);
    c.lineTo(x - 14, 48);
    c.stroke();
  }
  for (let i = 0; i < 6; i++) taste(150 + i * 36, 116, 32, i + 1);
  taste(24, 200, 146, "STUFE 1", "#7a1010");
  taste(183, 200, 146, "STUFE 2", "#a01414");
  taste(342, 200, 146, "STUFE 3", "#d01c1c");
  taste(24, 252, 108, "HEUL");
  taste(143, 252, 108, "JAUL");
  taste(262, 252, 108, "HUPE");
  taste(381, 252, 108, "AUS", "#40464c");
  taste(24, 304, 108, "LINKS", "#5a4a08");
  taste(143, 304, 108, "RECHTS", "#5a4a08");
  taste(262, 304, 108, "VORNE", "#e8ecef", "#15181b");
  taste(381, 304, 108, "GITTER");
  c.fillStyle = "#050607";
  c.fillRect(20, 372, 472, 120);
  for (let j = 0; j < 7; j++) {
    c.fillStyle = "#23272b";
    c.fillRect(34, 384 + j * 15, 444, 7);
  }
});
function pol2Funk(K, { x = 0, f = 0.3, y0 = 0.36, y1 = 0.6 } = {}) {
  const { A, schwarz, dunkel, stahl } = K, { geoZu, kasten } = A;
  geoZu(schwarz, mbPrisma([[f + 0.3, y0], [f + 0.3, y1 - 0.02], [f + 0.26, y1 + 0.02], [f - 0.18, y1 - 0.05], [f - 0.22, y1 - 0.08], [f - 0.22, y0]], x - 0.11, x + 0.11,
    0.012));
  const n = Math.atan2(0.07, 0.44);
  geoZu(pol2FunkBild(), new THREE.PlaneGeometry(0.19, 0.24).rotateX(-Math.PI / 2 + n).translate(x, y1 + 0.0045, -(f + 0.125)));
  // Handmikrofon mit Wendelkabel
  geoZu(schwarz, mbQuader(0.05, 0.075, 0.028, 0.01).clone().rotateX(-1.2).translate(x + 0.085, y1 + 0.0, -f + 0.07));
  const W = [];
  for (let k = 0; k <= 90; k++) {
    const u = k / 90, a = k * 1.05;
    W.push([x + 0.085 + 0.02 * u + Math.cos(a) * 0.009, y1 - 0.02 - 0.09 * Math.sin(u * Math.PI) + 0.02 * u, -f + 0.1 - 0.24 * u + Math.sin(a) * 0.009]);
  }
  geoZu(dunkel, mbRohr(W, 0.0032, 100, 4));
  // Rechner: Tastatur und Bildschirm auf einem Schwenkarm, zum Fahrer gedreht
  const kopf = new THREE.Matrix4().makeRotationY(-0.42).setPosition(x + 0.03, y1 + 0.17, -(f + 0.2)), T = (m, geo) => geoZu(m, geo.applyMatrix4(kopf));
  geoZu(stahl, mbStab([x + 0.03, y1 - 0.02, -(f + 0.2)], [x + 0.03, y1 + 0.16, -(f + 0.2)], 0.014, 12));
  geoZu(schwarz, mbDreh([[0.03, 0], [0.03, 0.02], [0.018, 0.03]], "y", 14).translate(x + 0.03, y1 + 0.0, -(f + 0.2)));
  T(schwarz, mbQuader(0.29, 0.02, 0.2, 0.006).clone().translate(0, 0, 0.03));
  T(pol2Tasten(), new THREE.PlaneGeometry(0.262, 0.14).rotateX(-Math.PI / 2).translate(0, 0.0128, 0.026));
  const S = new THREE.Matrix4().makeRotationX(-0.22).setPosition(0, 0.105, -0.092);
  T(schwarz, mbQuader(0.29, 0.196, 0.016, 0.006).clone().applyMatrix4(S));
  T(pol2Rechner(), new THREE.PlaneGeometry(0.262, 0.164).translate(0, 0.004, 0.0088).applyMatrix4(S));
}
// Trennwand hinter den Vordersitzen: Rohrrahmen, unten Stahlblech mit Loechern, oben Maschengitter und Scheibe links. P = rechte Haelfte des Umrisses [[x, y], ...] von unten nach oben, ym = Hoehe der Teilung
function pol2Trennwand(K, f, P, ym, { glas = "links", masche = true } = {}) {
  const { A, schwarz, stahl, klar } = K, { geoZu } = A, ganz = [...P, ...P.slice().reverse().map(([x, y]) => [-x, y])], teil = (lo, hi) => {
    const K2 = (L, y, d) => {
      const Z = [];
      L.forEach((a, i) => {
        const c = L[(i + 1) % L.length], ia = (a[1] - y) * d >= 0, ic = (c[1] - y) * d >= 0;
        if (ia) Z.push(a);
        if (ia !== ic) {
          const w = (y - a[1]) / (c[1] - a[1]);
          Z.push([lerp(a[0], c[0], w), y]);
        }
      });
      return Z;
    };
    return K2(K2(ganz, lo, 1), hi, -1);
  }, flach = (L, z) => new THREE.ShapeGeometry(new THREE.Shape(L.map(([x, y]) => new THREE.Vector2(x, y)))).translate(0, 0, z);
  const xb = y => {
    let i = 0;
    while (i < P.length - 2 && y > P[i + 1][1]) i++;
    return lerp(P[i][0], P[i + 1][0], clamp01((y - P[i][1]) / (P[i + 1][1] - P[i][1])));
  };
  ganz.forEach((a, i) => {
    const c = ganz[(i + 1) % ganz.length];
    geoZu(schwarz, mbStab([a[0], a[1], -f], [c[0], c[1], -f], 0.013, 10));
    geoZu(schwarz, new THREE.SphereGeometry(0.013, 10, 8).translate(a[0], a[1], -f));
  });
  geoZu(schwarz, mbStab([-xb(ym), ym, -f], [xb(ym), ym, -f], 0.013, 10));
  geoZu(schwarz, mbStab([0, ym, -f], [0, P[P.length - 1][1], -f], 0.01, 9));
  const U = teil(0, ym), O = teil(ym, 9);
  for (const s of [-1, 1]) {
    const q = flach(U, 0);
    if (s > 0) q.rotateY(0); else q.rotateY(Math.PI);
    geoZu(stahl, q.translate(0, 0, -f + s * 0.003));
  }
  if (masche) geoZu(pol2Maschen(), flach(O, -f));
  for (let i = -4; i <= 4; i++) for (const y of [ym - 0.09, ym - 0.13, ym - 0.17]) for (const s of [-1, 1]) geoZu(K.dunkel,
    (s > 0 ? new THREE.CircleGeometry(0.011, 10) : new THREE.CircleGeometry(0.011, 10).rotateY(Math.PI)).translate(i * 0.05, y, -f + s * 0.005));
  if (glas === "ganz") {
    geoZu(klar, flach(O, -f + 0.004));
    geoZu(klar, flach(O, 0).rotateY(Math.PI).translate(0, 0, -f - 0.004));
  } else if (glas) geoZu(klar, flach(O.filter(p => p[0] <= 1e-6).concat([[0, ym],
    [0, P[P.length - 1][1]]].filter(q => !O.some(p => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 1e-6))).sort((a, b) => Math.atan2(a[1] - 1.1,
      a[0] + 0.3) - Math.atan2(b[1] - 1.1, b[0] + 0.3)), -f + 0.018));
}
// ==== Gotham Police 2 ====
// Dunkelblau mit weissem Band (Nicolas 2026-11-19: "Gotham Police soll auch dunkelblau werden"), POLICE in Orange, GOTHAM CITY auf dem Band, Wagennummer 17 auf Dach und Kotfluegel; Lichtbalken, Rammbuegel, zwei Suchscheinwerfer,
// drei Antennen; innen Trennwand, Bordrechner, Funk. Masse wie der bisherige: 5,0 m Karosserie, 1,83 m breit, 1,41 m Dach, Radstand 2,95 m
const pol2Hex = f => "#" + f.toString(16).padStart(6, "0");
// ==== Bausatz pw2 (2026-12-26) ====
const pw2Werk = (farbe, innen, sitz) => {
  const g = new THREE.Group(), env = mbUmgebung(), A = kb2Auto({}), { phy, std, leucht } = c2Mat(env), X = pol2Stoffe(env, farbe, innen, sitz);
  A.chrom = X.chrom;
  return { g, env, A, phy, std, leucht, ...X, tafel: A.tafel, dd: 0 };
};
// Ebene Platte mit Fase in x/y: Umriss P, Loecher, Dicke d ab z0 nach hinten
const pw2Blatt = (P, z0, d, loecher = [], b = 0.005) => {
  const V = L => L.map(([x, y]) => new THREE.Vector2(x, y)), sh = new THREE.Shape(V(P));
  for (const L of loecher) sh.holes.push(new THREE.Path(V(L)));
  return new THREE.ExtrudeGeometry(sh, { depth: d - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1 }).translate(0, 0,
    z0 + b);
};
const pw2Eck = (x0, x1, y0, y1, r = 0.02, n = 4) => kb2Ecken([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, n);
const pw2Flaeche = P => new THREE.ShapeGeometry(new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x, y))));
// Kleine bunte Teile in einem Netz: Farbtafel mit 16 Feldern, pw2F(geo, i) legt das Teil auf Feld i
const PW2_BUNT = ["#e8661a", "#f4f4f0", "#c4201a", "#f0c418", "#2f8f45", "#2b5fa8", "#8d949a", "#1b1d20", "#6b4a2e", "#d8b78a", "#0d4a2a", "#5a6068", "#101214",
  "#e9d9a0", "#7a1512", "#3a4a2c"];
const pw2Bunt = () => pol2Einmal("bunt", () => {
  const t = canvasTex(16, 1, c => PW2_BUNT.forEach((f, i) => {
    c.fillStyle = f;
    c.fillRect(i, 0, 1, 1);
  }));
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  return M(0xffffff, { map: t, roughness: 0.55, metalness: 0.1 });
});
const pw2F = (geo, i) => {
  const q = geo.index ? geo.toNonIndexed() : geo, n = q.attributes.position.count;
  q.setAttribute("uv", new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 2 }, (_, k) => k % 2 ? 0.5 : (i + 0.5) / 16), 2));
  q.userData = geo.userData;
  return q;
};
// Traenenblech (Tritt, Ladeboden): Relief, UV in Metern
const pw2Riffel = () => pol2Einmal("riffel", () => {
  const t = canvasTex(128, 128, c => {
    c.fillStyle = "#6e6e6e";
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (const [ox, oy] of [[0, 0]]) {
      c.save();
      c.translate(i * 32 + 16 + ox, j * 32 + 16 + oy);
      c.rotate((i + j) % 2 ? 0.78 : -0.78);
      const v = c.createLinearGradient(-5, 0, 5, 0);
      v.addColorStop(0, "#8a8a8a");
      v.addColorStop(0.5, "#ffffff");
      v.addColorStop(1, "#8a8a8a");
      c.fillStyle = v;
      c.beginPath();
      c.ellipse(0, 0, 4.6, 13.5, 0, 0, 7);
      c.fill();
      c.restore();
    }
  }, 1 / 0.13, 1 / 0.13);
  return M(0x5d6268, { map: t, bumpMap: t, bumpScale: 1.6, roughness: 0.42, metalness: 0.65 });
});
const pw2Platte = (A, m, x0, x1, y, f0, f1) => A.gitter(m, 1, 1, (i, j) => [[lerp(x0, x1, i), y, -lerp(f0, f1, j)], [0, 1, 0], [lerp(x0, x1, i), lerp(f0, f1, j)]], 1,
  (x1 - x0) * (f1 - f0) > 0);
// Tuergriff mit Mulde im Blech o an der Stelle (f, y)
const pw2Griff = (K, o, f, y, m = K.schwarz, l = 0.09) => {
  const { A } = K, F = o.F, P = [[f + l * 0.93, y - 0.021], [f + l, y], [f + l * 0.93, y + 0.021], [f - l * 0.93, y + 0.021], [f - l, y], [f - l * 0.93, y - 0.021]];
  o.raus("S", [P], p => p[0] > 0.5);
  const [, T] = av2Rand(A, F, K.schwarz, "S", P, 0.02, { eng: 0.05 });
  av2Boden(A, K.dunkel, T, [1, 0, 0]);
  const x = F.vP(...F.ort("S", f, y))[0][0];
  A.geoZu(m, kb2Wulst([[0, f + l * 0.89, x - 0.004, y, 0.012, 0.024], [0.12, f + l * 0.74, x + 0.009, y, 0.015, 0.026], [0.5, f, x + 0.014, y, 0.015, 0.028],
    [0.88, f - l * 0.74, x + 0.009, y, 0.015, 0.026], [1, f - l * 0.89, x - 0.004, y, 0.012, 0.024]], { n: 10, m: 10 }), 2);
};
// Kennzeichen, Drehung ry (pi = nach vorne)
const pw2Schild = (A, text, halter, x, y, z, ry = 0, b = 0.46) => {
  const m = pol2Einmal("schild" + text, () => M(0xffffff, { roughness: 0.45, map: canvasTex(512, 128, (c, w, h) => {
    c.fillStyle = "#e9ebec";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#1b2c4f";
    c.lineWidth = 7;
    c.strokeRect(6, 6, w - 12, h - 12);
    pol2Text(c, text, w / 2, h / 2 + 4, 82, w - 50, "#15171b", null, "800");
  }) }));
  A.geoZu(halter, mbQuader(b + 0.024, b / 4 + 0.02, 0.018, 0.004).clone().rotateY(ry).translate(x, y, z));
  A.geoZu(m, new THREE.PlaneGeometry(b, b / 4).translate(0, 0, 0.0122).rotateY(ry).translate(x, y, z));
};
// Scheinwerfer hinter klarem Glas aus dem Bugblech o: V = Vieleck im Bild, L = [[x, y, r], ...] Spiegeltoepfe; dazu Blinker VB
function pw2Scheinwerfer(K, o, V, L, VB) {
  const { A, silber, schwarz, klar, chrom, licht, amber, gummi } = K, N = o.F, hin = [0, 0, 1], zN = (x, y) => N.vP(...N.ort("V", x, y))[0][2], I = o.raus("V", [V]);
  av2Dazu(A, klar, I, 2, { off: 0.002 });
  if (VB) av2Dazu(A, amber, o.raus("V", [VB]), 2, { off: 0.001, uv: p => [p[0] - p[2], p[1]] });
  const [, P1] = av2Rand(A, N, silber, "V", V, 0.09, { hin, eng: 0.05 });
  av2Boden(A, schwarz, P1, [0, 0, -1]);
  for (const [x, y, r] of L) {
    const z = zN(x, y) + 0.018;
    A.geoZu(chrom, mbDreh([[r, 0], [r * 0.93, -0.014], [r * 0.78, -0.036], [r * 0.5, -0.056], [r * 0.2, -0.063]], "z", 28).translate(x, y, z), 2);
    A.geoZu(chrom, mbDreh([[r * 1.05, -0.012], [r * 1.05, 0.001], [r, 0.002], [r * 0.98, -0.003]], "z", 28).translate(x, y, z), 2);
    A.geoZu(licht, mbDreh([[0.026, -0.052], [0.026, -0.03], [0.018, -0.016], [0, -0.012]], "z", 16).translate(x, y, z), 2);
  }
  for (const P of VB ? [V, VB] : [V]) A.band(gummi, N.auf("V", av2Weg(P, 0.03, true), 0.0042), 0.009, 2, true);
}
// Grill: Schacht mit Chromrahmen und senkrechten Staeben (n Staebe bis zur halben Breite xb)
function pw2Grill(K, o, V, n, xb, y0, y1, sb = 0.006, quer = []) {
  const { A, dunkel, schwarz, chrom, silber } = K, N = o.F, zN = (x, y) => N.vP(...N.ort("V", x, y))[0][2];
  av2Schacht(A, o, "V", V, [0, 0, 1], { rand: schwarz, dunkel, t: 0.12, kante: 0.024, zu: false });
  A.band(chrom, N.auf("V", av2Weg(V, 0.03), 0.004), 0.024, 2);
  for (let k = 0; k <= n; k++) {
    const x = xb * k / n, z = zN(Math.max(0.003, x), (y0 + y1) / 2);
    A.kasten(silber, x - sb, x + sb, y0, y1, -z - 0.008, -z - 0.036, k ? 2 : 1, 0.003);
  }
  for (const y of quer) A.kasten(schwarz, -xb, xb, y - 0.006, y + 0.006, -zN(0.1, y) - 0.02, -zN(0.1, y) - 0.05, 1, 0.002);
}
// Lkw-Spiegel an zwei Rohren: a, b = Punkte am Blech [x, y, f], (x, y, f) = Mitte des Gehaeuses
function pw2Spiegel(K, x, y, f, a, b, { w = 0.17, h = 0.3 } = {}) {
  const { A, schwarz, chrom, gummi } = K, o = new THREE.SphereGeometry(1, 20, 14), P = o.attributes.position, k = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  for (let i = 0; i < P.count; i++) {
    const q = P.getZ(i);
    P.setXYZ(i, k(P.getX(i), 0.5) * w / 2 * (q < 0 ? 1 + 0.12 * q : 1), k(P.getY(i), 0.45) * h / 2 * (q < 0 ? 1 + 0.08 * q : 1),
      q > 0 ? Math.min(q, 0.35) * 0.06 : q * 0.055);
  }
  o.computeVertexNormals();
  A.geoZu(schwarz, o.translate(x, y, -f), 2);
  A.geoZu(gummi, new THREE.ShapeGeometry(mbRundeck(w * 0.9, h * 0.92, 0.024), 4).translate(x, y, -f + 0.0238), 2);
  A.geoZu(chrom, new THREE.ShapeGeometry(mbRundeck(w * 0.82, h * 0.87, 0.02), 4).translate(x, y, -f + 0.0262), 2);
  for (const [p, s] of [[a, 1], [b, -1]]) A.geoZu(schwarz,
    mbRohr([[p[0], p[1], -p[2]], [lerp(p[0], x, 0.45), y + s * h * 0.42, -lerp(p[2], f, 0.6)], [x - w * 0.15, y + s * h * 0.38, -f - 0.02]], 0.011, 14, 8), 2);
  A.geoZu(schwarz, mbStab([x - w * 0.1, y - h * 0.4, -f - 0.03], [x - w * 0.1, y + h * 0.4, -f - 0.03], 0.012, 10), 2);
}
// Ausruestung: Leitkegel, Verbandkasten, Feuerloescher, Schutzschild, Helm (B = bunte Farbtafel)
const pw2Kegel = (A, B, x, y, z, k = 1) => {
  const p = (g, i) => A.geoZu(B, pw2F(g.scale(k, k, k).translate(x, y, z), i));
  p(mbQuader(0.28, 0.024, 0.28, 0.008).clone().translate(0, 0.012, 0), 12);
  p(mbDreh([[0.115, 0.022], [0.108, 0.03], [0.026, 0.44], [0.018, 0.452], [0, 0.454]], "y", 20), 0);
  for (const [a, b] of [[0.17, 0.25], [0.31, 0.36]]) {
    const r = v => lerp(0.108, 0.026, (v - 0.03) / 0.41) + 0.0018;
    p(mbDreh([[r(a), a], [r(b), b]], "y", 20), 1);
  }
};
const pw2Kiste = (A, B, x, y, z, w, h, d, i, j) => {
  const p = (g, q) => A.geoZu(B, pw2F(g.translate(x, y, z), q));
  p(mbQuader(w, h, d, 0.012).clone().translate(0, h / 2, 0), i);
  p(mbQuader(w * 1.01, 0.012, d * 1.02, 0.003).clone().translate(0, h * 0.72, 0), 12);
  p(mbRohr([[-0.05, h, 0], [-0.045, h + 0.025, 0], [0.045, h + 0.025, 0], [0.05, h, 0]], 0.007, 12, 6), 12);
  if (j !== undefined) for (const s of [-1, 1]) {
    p(mbQuader(h * 0.42, h * 0.13, 0.003, 0.001).clone().translate(0, h * 0.4, s * (d / 2 + 0.001)), j);
    p(mbQuader(h * 0.13, h * 0.42, 0.003, 0.001).clone().translate(0, h * 0.4, s * (d / 2 + 0.0012)), j);
  }
};
const pw2Loescher = (A, B, x, y, z) => {
  const p = (g, i) => A.geoZu(B, pw2F(g.translate(x, y, z), i));
  p(mbDreh([[0, 0], [0.062, 0], [0.07, 0.012], [0.07, 0.34], [0.058, 0.375], [0.025, 0.4], [0.02, 0.42], [0, 0.42]], "y", 22), 2);
  p(mbDreh([[0.0712, 0.14], [0.0712, 0.25]], "y", 22), 1);
  p(mbDreh([[0.024, 0.415], [0.024, 0.45], [0, 0.455]], "y", 12), 12);
  p(mbQuader(0.022, 0.014, 0.12, 0.004).clone().rotateX(-0.25).translate(0, 0.468, 0.03), 12);
  p(mbRohr([[0, 0.44, -0.02], [0.02, 0.42, -0.08], [0.03, 0.28, -0.092], [0.03, 0.12, -0.085]], 0.009, 14, 7), 12);
};
const pw2Helm = (A, B, x, y, z, ry = 0) => {
  const p = (g, i) => A.geoZu(B, pw2F(g.rotateY(ry).translate(x, y, z), i));
  const o = new THREE.SphereGeometry(0.135, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.62).scale(0.92, 1, 1.08);
  p(o, 1);
  p(mbDreh([[0.126, -0.05], [0.133, -0.045], [0.134, -0.03], [0.128, -0.02]], "y", 22).scale(0.94, 1, 1.09), 12);
  p(new THREE.CylinderGeometry(0.142, 0.138, 0.1, 14, 1, true, Math.PI * 0.66, Math.PI * 0.68).translate(0, 0.0, 0), 5);
};
const pw2Schutzschild = (K, x, y, z, n, ry = 0) => {
  const { A, klar, schwarz } = K, o = new THREE.CylinderGeometry(0.62, 0.62, 0.92, 14, 1, true, -0.42, 0.84).translate(0, 0.46, -0.62),
    T = new THREE.Matrix4().makeRotationY(ry).multiply(new THREE.Matrix4().makeRotationX(n)).setPosition(x, y, z),
      text = pol2Einmal("schutz", () => M(0xffffff, { alphaTest: 0.5, side: THREE.DoubleSide, map: canvasTex(512, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    pol2Text(c, "POLICE", w / 2, h / 2 + 6, 110, w - 20, "#f2f4f6");
  }) }));
  A.geoZu(klar, o.applyMatrix4(T));
  A.geoZu(text, new THREE.CylinderGeometry(0.624, 0.624, 0.12, 10, 1, true, -0.33, 0.66).translate(0, 0.62, -0.62).applyMatrix4(T));
  for (const a of [-0.42, 0.42]) A.geoZu(schwarz, mbStab([0.62 * Math.sin(a), 0.01, 0.62 * Math.cos(a) - 0.62], [0.62 * Math.sin(a), 0.91, 0.62 * Math.cos(a) - 0.62],
    0.008, 8).applyMatrix4(T));
  for (const h of [0.005, 0.915]) {
    const P = mbLin(-0.42, 0.42, 8).map(a => [0.62 * Math.sin(a), h, 0.62 * Math.cos(a) - 0.62]);
    A.geoZu(schwarz, mbRohr(P, 0.008, 16, 7).applyMatrix4(T));
  }
};
// Fahrgestell: zwei Laengstraeger, Achsen mit Blattfedern, Kardanwelle, Tank, Auspuff; r = Radradius, yt = Hoehe der Traeger
function pw2Rahmen(K, { FV, FH, r, vorn, hinten, xt = 0.42, yt = 0.42, aus = 0.55 }) {
  const { A, schwarz, stahl, dunkel, chrom } = K, { kasten, geoZu } = A;
  kasten(schwarz, xt - 0.035, xt + 0.035, yt - 0.055, yt + 0.045, vorn, hinten, 2, 0.008);
  for (const f of [vorn - 0.25, (FV + FH) / 2 + 0.6, (FV + FH) / 2 - 0.4, hinten + 0.25]) kasten(schwarz, -xt, xt, yt - 0.04, yt + 0.03, f + 0.04, f - 0.04, 1, 0.006);
  for (const [f, k] of [[FV, 0.034], [FH, 0.042]]) {
    geoZu(schwarz, mbStab([-0.8, r, -f], [0.8, r, -f], k, 12));
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) {
      const l = 0.5 - j * 0.12;
      geoZu(schwarz, mbRohr([[s * (xt + 0.1), r + 0.09 + j * 0.0, -f - l], [s * (xt + 0.1), r + 0.035 + j * 0.013, -f], [s * (xt + 0.1), r + 0.09, -f + l]], 0.012, 10,
        5));
    }
  }
  geoZu(schwarz, mbDreh([[0.04, -0.12], [0.1, -0.09], [0.13, 0], [0.1, 0.09], [0.04, 0.12]], "x", 18).translate(0.03, r, -FH));
  geoZu(stahl, mbStab([0.03, r, -FH - 0.12], [0.03, yt - 0.03, -FV + 0.55], 0.036, 12));
  kasten(schwarz, -0.4, 0.4, yt - 0.14, yt + 0.02, FV + 0.18, FV - 0.35, 1, 0.03);
  geoZu(schwarz, mbQuader(0.36, 0.22, 0.8, 0.04).clone().translate(-0.68, yt - 0.03, -(FV + FH) / 2 + 0.1));
  geoZu(stahl, mbDreh([[0, -0.33], [0.085, -0.32], [0.09, -0.28], [0.09, 0.28], [0.085, 0.32], [0, 0.33]], "z", 16).translate(aus, yt - 0.06, -(FV + FH) / 2));
  geoZu(stahl, mbRohr([[0.25, yt - 0.05, -FV + 0.2], [aus - 0.05, yt - 0.06, -FV + 0.55], [aus, yt - 0.06, -(FV + FH) / 2 - 0.3]], 0.026, 18, 8));
  return dunkel && chrom;
}
// ==== Gotham Police Van 2 ====
// Gefangenentransporter wie der bisherige (5,9 m Karosserie, 2,06 m breit, Dach 2,63 m, Radstand 3,80 m): hoher Kasten mit kurzer Haube, marineblau mit weissem Band, POLICE · GCPD auf den Seiten, POLICE ueber den Hecktueren; Schiebetuer mit Schiene und
// Trittstufe, vergitterte Fenster, zwei Hecktueren mit Scharnieren (gehen auf: tueren(k)), Trittstossstange, Dachreling, Lichtbalken, Arbeitsscheinwerfer hinten, Suchscheinwerfer, zwei Antennen, Rammbuegel mit Blitzern, Radlaufleisten, Spritzlappen.
// Innen: Fahrerhaus mit zwei Sitzen, Bordrechner und Funk, Trennwand, im Laderaum zwei Baenke mit Gurten, Schilde, Helme, Leitkegel, Feuerloescher, Verbandkasten
function* buildPolizeiVan2T(farbe = 0x141c2e) {
  const K = pw2Werk(farbe, 0x4b4f55, 0x25272b), { g, A, env, lack, schwarz, gummi, dunkel, chrom, silber, stahl, glas, licht, rot, amber, weiss, innen, sitz, teppich,
    tafel } = K, { flaeche, band, gitter, geoZu, kasten, kissen } = A, B = pol2BlitzStoffe(env), bunt = pw2Bunt(), riffel = pw2Riffel(), FV = 1.9, FH = -1.9, RR = 0.38,
      hw = pol2Hex(farbe), weissL = lack.clone();
  weissL.color.set(0xeef0f2);
  weissL.userData = { ...lack.userData };
  const LF = 2.62, LH = -2.93, uF = f => (LF - f) / (LF - LH), tab = pol2Tab(LF, LH), Z = pol2Leit(LF, LH, 0.16, 0.1);
  const D0 = Z([[2.62, 0.965, 0.415], [1.0, 0.985, 0.405], [-2.93, 0.985, 0.405]]), D1 = Z([[2.62, 1.012, 0.47], [1.0, 1.03, 0.46], [-2.93, 1.03, 0.46]]),
    D2 = Z([[2.64, 0.992, 1.0], [2.2, 1.016, 1.135], [1.95, 1.026, 1.29], [1.55, 1.03, 1.36], [-2.93, 1.03, 1.36]]),
    D3 = Z([[2.72, 0.915, 1.082], [2.16, 0.945, 1.235, 0.06], [2.05, 0.955, 1.3, 0.03], [1.5, 0.965, 2.455, 0.1], [1.22, 0.972, 2.525], [-2.6, 0.972, 2.535],
      [-2.93, 0.965, 2.515]]), D4 = Z([[2.855, 0.7, 1.106], [2.12, 0.62, 1.28, 0.05], [2.06, 0.62, 1.322, 0.03], [1.49, 0.62, 2.515, 0.1], [1.2, 0.63, 2.595],
        [-2.6, 0.63, 2.605], [-2.93, 0.62, 2.585]]),
          D5 = Z([[2.88, 0, 1.124], [2.11, 0, 1.306, 0.05], [2.07, 0, 1.335, 0.03], [1.5, 0, 2.54, 0.1], [1.18, 0, 2.622], [-2.6, 0, 2.632], [-2.93, 0, 2.612]]);
  const F = av2Blech([D0, D1, D2, D3, D4, D5],
    { mitte: true, r: [0, 0.03, 0.05, tab([[2.62, 0.045], [2.1, 0.03], [1.9, 0.04], [1.3, 0.07], [-2.93, 0.075]]),
      tab([[2.62, 0.05], [1.8, 0.1], [1.0, 0.18], [-2.93, 0.18]])], b: [0.003, 0.012, tab([[2.62, 0.004], [1.8, 0.008], [1, 0.012], [-2.93, 0.01]]), 0.004] });
  const an = (t, df) => {
    const p = F.pkt(0, t), q = F.pkt(0.03, t);
    return [[p[0], p[1], -p[2] + df], [q[0], q[1], -q[2]]];
  }, V = (t, T) => {
    const [e, w] = an(t, 0.015);
    return pol2Quer([...T, e], w);
  };
  const N = av2Blech([V(0, [[0, 0.42, 2.895], [0.42, 0.42, 2.895], [0.76, 0.42, 2.875], [0.9, 0.418, 2.82], [0.95, 0.416, 2.73]]),
    V(1, [[0, 0.48, 2.945], [0.43, 0.48, 2.944], [0.79, 0.478, 2.925], [0.945, 0.475, 2.862], [0.997, 0.472, 2.75]]),
      V(1.62, [[0, 0.8, 2.95], [0.43, 0.8, 2.949], [0.79, 0.8, 2.93], [0.945, 0.8, 2.866], [0.999, 0.8, 2.752]]),
        V(2, [[0, 1.02, 2.942], [0.43, 1.02, 2.94], [0.78, 1.015, 2.919], [0.93, 1.01, 2.855], [0.985, 1.004, 2.745]]),
          V(3, [[0, 1.108, 2.896], [0.4, 1.104, 2.892], [0.7, 1.09, 2.868], [0.8, 1.086, 2.812], [0.89, 1.083, 2.758]])],
            { r: [0, 0.03, 0.05, 0.05], b: [0.004, 0.003, 0.002, 0.006] });
  const U = [...new Set([...mbLin(0, 1, 46), ...[2.2, 2.14, 2.1, 2.07, 2.04, 1.98, 1.62, 1.56, 1.5, 1.45, 1.4, 1.34, 1.26].map(uF)])].sort((a, b) => a - b),
    kar = av2Bauteil(A, F, U, F.teile([1, 3, 3, 2, 5]), dunkel), bug = av2Bauteil(A, N, mbLin(0, 1, 34), N.teile([1, 1, 1, 2]), dunkel), seite = p => p[0] > 0.6,
      BOG = [];
  yield;
  for (const f of [FV, FH]) {
    const P = av2Bogen(f, 0.39, 0.465, 0.41, 2.25);
    BOG.push(P);
    av2Radhaus(A, kar, P, { kante: lack, dunkel, xi: f > 0 ? 0.5 : 0.66, xa: 0.8, y0: 0.41, lippe: 0.026 });
    yield;
    av2Lippe(A, F, schwarz, P.filter(p => p[1] > 0.43).reverse(), { b: 0.055, h: 0.032 });
    yield;
  }
  // ---- Scheiben: Front, Dreieck, Tuer, vergitterte Fenster im Laderaum ----
  const WS = d => [pol2Enger([[-0.4, 1.385], [0.84, 1.374], [0.885, 1.412], [0.897, 2.28], [0.85, 2.335], [-0.4, 2.37]], d)],
    QG = d => [pol2Enger([[1.79, 1.5], [1.552, 2.0], [1.552, 1.5]], d)], TG = d => [pol2Enger([[1.462, 1.5], [1.462, 2.1], [1.37, 2.29], [0.73, 2.29], [0.73, 1.5]], d)],
      LG = d => [pol2Enger(pw2Eck(-2.5, -1.35, 1.77, 2.24, 0.05, 3), d)], scheiben = [["V", WS, 0.03], ["S", QG, 0.016, seite], ["S", TG, 0.016, seite],
        ["S", LG, 0.018, seite]];
  for (const [art, S, d, wo] of scheiben) {
    const I = kar.raus(art, S(0), wo), [G] = av2TeilenL(I, art, S(d));
    av2Dazu(A, gummi, I, 2, { off: 0.002 });
    av2Dazu(A, glas, G, 2, { off: -0.003 });
  }
  yield;
  {
    const H = F.haut(U.filter(u => u > uF(2.08)), F.teile([1, 2, 2, 1, 3]).filter(t => t > 1.2));
    for (const [art, S, , wo] of scheiben) av2TeilenL(H, art, S(0.008), wo);
    av2Dazu(A, innen, H, 2, { off: -0.03, um: true });
  }
  yield;
  // ---- Fugen: Fahrertuer, Schiebetuer, Haube ----
  kar.fuge("S", [[0.64, 0.56], [1.4, 0.56], [1.43, 0.78], [1.5, 0.95], [1.508, 1.42], [1.508, 2.08], [1.4, 2.32], [1.35, 2.39], [0.64, 2.39]], 0.006,
    { zu: true, wo: seite });
  kar.fuge("S", [[0.54, 0.56], [0.54, 2.32], [-1.06, 2.32], [-1.06, 0.56]], 0.006, { zu: true, wo: seite });
  const x3 = f => D3.z(f)[0];
  kar.fuge("O", [[x3(2.72) - 0.028, 2.76], [x3(2.4) - 0.028, 2.4], [x3(2.17) - 0.028, 2.17]], 0.006);
  kar.fuge("O", [[-0.004, 2.15], [0.62, 2.148], [x3(2.17) - 0.028, 2.17]], 0.006);
  band(dunkel, F.auf("O", [[0, 2.15], [0.5, 2.149], [0.85, 2.16]], -0.005), 0.04);
  yield;
  // ---- Beschriftung im Lack ----
  const f0 = -1.98, f1 = 0.44, y0 = 1.42, y1 = 1.72, bild = pol2LackBild(lack, tafel(2048, 254, (c, w, h) => {
    c.fillStyle = hw;
    c.fillRect(0, 0, w, h);
    if ("letterSpacing" in c) c.letterSpacing = "16px";
    pol2Text(c, "POLICE · GCPD", w / 2 + 8, h / 2 + 8, 210, w * 0.92, "#eef0f2");
  }));
  pol2Bild(A, bild, kar.raus("S", [[[f1, y0], [f1, y1], [f0, y1], [f0, y0]]], seite), p => [(-p[2] - f0) / (f1 - f0), (p[1] - y0) / (y1 - y0)],
    p => [(f1 + p[2]) / (f1 - f0), (p[1] - y0) / (y1 - y0)]);
  yield;
  av2Dazu(A, weissL, kar.raus("S", av2Streifen([2.6, 2.4, 2.2, 2.05, 1.95, 1.85, 1.7, -3].map(f => [f, 0.95, Math.min(1.3, D2.z(f)[1] - 0.022)])), p => p[0] > 0.9));   // weisses Band, laeuft vorne unter der Schulter aus
  // ---- Bug ----
  {
    const TV = [...mbLin(0, 3, 14), ...mbLin(3, 5, 22).slice(1)], KV = pol2Rand(F, "vorn", TV);
    pol2Falz(A, lack, KV);
    pol2Falz(A, lack, pol2Rand(N, "oben", mbLin(0, 1, 40)));
    pol2Falz(A, lack, pol2Rand(N, "hinten", mbLin(0, 4, 18)));
    pol2Grund(A, dunkel, KV, 0.003, 0.021, 0.022);
  }
  yield;
  pw2Grill(K, bug, [[-0.01, 0.6], [0.6, 0.6], [0.6, 0.985], [-0.01, 0.988]], 9, 0.56, 0.605, 0.98, 0.009, [0.7, 0.88]);
  pw2Scheinwerfer(K, bug, pw2Eck(0.665, 0.885, 0.79, 0.99, 0.025, 3), [[0.775, 0.89, 0.084]], [[0.9, 0.8], [0.974, 0.803], [0.97, 0.985], [0.9, 0.987]]);
  yield;
  {
    const W = kb2Rund([[0, -2.94], [0.43, -2.94], [0.79, -2.92], [0.945, -2.855], [0.998, -2.74], [1.012, -2.45]], 2, false);
    av2Strang(A, schwarz, W, [[-0.05, 0.565], [0.045, 0.567], [0.085, 0.552], [0.1, 0.525], [0.1, 0.47], [0.092, 0.462], [0.092, 0.408], [0.1, 0.4], [0.1, 0.36],
      [0.085, 0.33], [0.045, 0.312], [-0.05, 0.312]], { enden: true });
    const zB = -3.045;
    for (const s of [-1, 1]) {
      geoZu(schwarz, mbDreh([[0.052, 3.02], [0.062, 3.03], [0.062, 3.042], [0.054, 3.046]], "z", 24).translate(s * 0.75, 0.436, 0.02));
      geoZu(chrom, mbDreh([[0.052, 3.042], [0.04, 3.02], [0.015, 3.01]], "z", 22).translate(s * 0.75, 0.436, 0.02));
      geoZu(licht, mbDreh([[0.018, 3.015], [0.014, 3.028], [0, 3.032]], "z", 14).translate(s * 0.75, 0.436, 0.02));
    }
    pw2Schild(A, "GCPD 04", schwarz, 0, 0.436, zB - 0.004, Math.PI, 0.42);
  }
  pol2Rammbuegel(K, B, 3.03, 0.36, 1.16, 1.36, 0.1);
  yield;
  // ---- Seiten: Griffe, Schiene, Gitter, Trittstufe, Spiegel, Blinker, Spritzlappen ----
  pw2Griff(K, kar, 0.78, 1.43);
  pw2Griff(K, kar, 0.38, 1.38);
  const xF = (f, y) => F.vP(...F.ort("S", f, y))[0][0];
  {
    const x = xF(-1, 2.4);
    kasten(dunkel, x - 0.012, x + 0.006, 2.375, 2.425, 0.52, -2.55, 2, 0.003);
    for (const y of [2.372, 2.43]) kasten(stahl, x - 0.01, x + 0.022, y - 0.006, y + 0.006, 0.53, -2.56, 2, 0.003);
    kasten(stahl, x - 0.005, x + 0.03, 2.38, 2.42, -0.98, -1.04, 2, 0.004);
  }
  yield;
  {
    const xa = xF(-1.9, 1.75) + 0.02, xb = xF(-1.9, 2.26) + 0.02;
    for (let k = 0; k < 11; k++) {
      const f = -1.4 - k * 0.105;
      geoZu(stahl, mbStab([xa, 1.745, -f], [xb, 2.262, -f], 0.0085, 8), 2);
    }
    for (const [y, x] of [[1.75, xa], [2.005, (xa + xb) / 2], [2.257, xb]]) kasten(stahl, x - 0.012, x + 0.004, y - 0.014, y + 0.014, -1.345, -2.505, 2, 0.003);
    for (const f of [-1.36, -2.49]) for (const [y, x] of [[1.75, xa], [2.257, xb]]) {
      kasten(stahl, x - 0.03, x - 0.006, y - 0.012, y + 0.012, f + 0.012, f - 0.012, 2, 0.002);
      geoZu(chrom, mbDreh([[0.008, 0], [0.008, 0.004], [0, 0.007]], "x", 6).translate(x + 0.004, y, -f), 2);
    }
  }
  pw2Platte(A, riffel, 0.95, 1.15, 0.4235, 0.45, -0.98);
  pw2Platte(A, riffel, -1.15, -0.95, 0.4235, 0.45, -0.98);
  kasten(stahl, 0.94, 1.155, 0.382, 0.42, 0.455, -0.985, 2, 0.006);
  for (const f of [0.3, -0.27, -0.84]) kasten(schwarz, 0.6, 1.1, 0.35, 0.385, f + 0.03, f - 0.03, 2, 0.004);
  yield;
  pw2Spiegel(K, 1.205, 1.86, 1.72, [xF(1.74, 1.56) - 0.01, 1.62, 1.8], [xF(1.76, 1.46) - 0.01, 1.42, 1.82]);
  for (const s of [1]) {
    const p = F.vP(...F.ort("S", 2.52, 0.9), 0.0);
    geoZu(schwarz, mbQuader(0.016, 0.055, 0.125, 0.006).clone().translate(p[0][0] + 0.004, 0.86, -2.5), 2);
    geoZu(amber, new THREE.PlaneGeometry(0.105, 0.038).rotateY(Math.PI / 2).translate(p[0][0] + 0.0146, 0.86, -2.5), 2);
    void s;
  }
  for (const f of [1.375, -2.425]) {
    geoZu(gummi, mbQuader(0.215, 0.36, 0.012, 0.004).clone().rotateX(f > 0 ? 0.05 : -0.03).translate(0.895, 0.31, -f), 2);
    kasten(stahl, 0.79, 1.0, 0.46, 0.485, f + 0.012, f - 0.012, 2, 0.003);
  }
  yield;
  // ---- Heck: Rahmen, zwei Tueren in eigenen Gruppen, Leuchten, Trittstossstange ----
  const TH = [...mbLin(0, 3, 12), ...mbLin(3, 5, 14).slice(1)], KH = pol2Rand(F, "hinten", TH);
  pol2Falz(A, lack, KH, 0.026, 0.012);
  {
    const R = KH.map(([p, n]) => [Math.max(0, p[0] - n[0] * 0.027), p[1] - n[1] * 0.027]), um = [...R, ...R.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
    geoZu(lack, pw2Blatt(um, 2.905, 0.052, [pw2Eck(-0.795, 0.795, 0.53, 2.265, 0.03, 4)], 0.003));
    geoZu(gummi, pw2Blatt(pw2Eck(-0.805, 0.805, 0.52, 2.275, 0.03, 4), 2.9, 0.012, [pw2Eck(-0.775, 0.775, 0.55, 2.245, 0.03, 4)], 0.002));
  }
  yield;
  {
    const t = pol2LackBild(lack, tafel(1024, 180, (c, w, h) => {
      c.fillStyle = hw;
      c.fillRect(0, 0, w, h);
      if ("letterSpacing" in c) c.letterSpacing = "30px";
      pol2Text(c, "POLICE", w / 2 + 15, h / 2 + 6, 170, w * 0.8, "#eef0f2");
    }));
    geoZu(t, new THREE.PlaneGeometry(1.2, 0.21).translate(0, 2.405, 2.9595));
    yield;
  }
  for (const s of [-1, 1]) {
    const x = s * 0.888;
    geoZu(schwarz, pw2Blatt(pw2Eck(x - 0.062, x + 0.062, 0.86, 1.52, 0.02, 3), 2.95, 0.034, [], 0.005));
    for (const [m, a, b] of [[rot, 1.19, 1.5], [amber, 1.03, 1.175], [weiss, 0.88, 1.015]]) {
      geoZu(m, new THREE.ShapeGeometry(mbRundeck(0.1, b - a, 0.012), 3).translate(x, (a + b) / 2, 2.9865));
      yield;
      geoZu(schwarz, mbRahmen([0.106, b - a + 0.006, 0.014], [0.096, b - a - 0.004, 0.011], 0.006, 0, 3).rotateX(Math.PI / 2).translate(x, (a + b) / 2, 2.984));
    }
  }
  {
    kasten(schwarz, -1.03, 1.03, 0.33, 0.505, -2.95, -3.17, 1, 0.014);
    pw2Platte(A, riffel, -1.0, 1.0, 0.511, -2.965, -3.155);
    kasten(stahl, -1.005, 1.005, 0.503, 0.5075, -2.96, -3.16, 1, 0.001);
    for (const s of [-1, 1]) {
      geoZu(gummi, mbQuader(0.09, 0.13, 0.03, 0.01).clone().translate(s * 0.62, 0.42, 3.18));
      geoZu(rot, new THREE.PlaneGeometry(0.09, 0.03).translate(s * 0.92, 0.42, 3.1725));
    }
    pw2Schild(A, "GCPD 04", schwarz, 0, 0.42, 3.178);
    geoZu(stahl, mbRohr([[0.55, 0.36, 0.3], [0.62, 0.34, 0.9], [0.62, 0.33, 1.2]], 0.026, 14, 8));
    geoZu(chrom, mbStab([-0.62, 0.3, 2.6], [-0.62, 0.29, 3.1], 0.032, 14));
    geoZu(dunkel, new THREE.CircleGeometry(0.026, 14).translate(-0.62, 0.29, 3.1024));
  }
  yield;
  // ---- Dach: Reling, Lichtbalken, Lueftung, Arbeitsscheinwerfer, Antennen, Suchscheinwerfer ----
  const yR = (x, f) => F.pkt(...F.ort("O", x, f))[1];
  for (const s of [-1, 1]) {
    geoZu(schwarz, mbRohr([[s * 0.84, yR(0.84, 0.55), -0.55], [s * 0.84, 2.69, -0.47], [s * 0.84, 2.7, -0.2], [s * 0.84, 2.7, 2.3], [s * 0.84, 2.69, 2.6],
      [s * 0.84, yR(0.84, -2.7), 2.7]], 0.018, 50, 9));
    for (const f of [-0.35, -1.15, -1.95]) geoZu(schwarz, mbStab([s * 0.84, yR(0.84, f) - 0.01, -f], [s * 0.84, 2.7, -f], 0.013, 8));
  }
  yield;
  pol2Balken(K, B, { y: 2.685, f: 0.98, b: 1.6, t: 0.3, fuss: [[0.56, yR(0.56, 0.98)]] });
  geoZu(schwarz, mbPlatte(kb2Ecken([[-0.29, -0.74], [0.29, -0.74], [0.29, -1.27], [-0.29, -1.27]], 0.05, 4), 2.615, 2.705, 0.014));
  yield;
  for (let k = 0; k < 6; k++) kasten(stahl, -0.24, 0.24, 2.703, 2.713, -0.79 - k * 0.077, -0.825 - k * 0.077, 1, 0.003);
  for (const s of [-1, 1]) {
    geoZu(schwarz, mbQuader(0.21, 0.12, 0.09, 0.012).clone().translate(s * 0.55, 2.7, 2.78));
    geoZu(chrom, mbRahmen([0.2, 0.11, 0.014], [0.176, 0.086, 0.01], 0.01, 0.002, 3).rotateX(Math.PI / 2).translate(s * 0.55, 2.7, 2.824));
    yield;
    geoZu(licht, new THREE.PlaneGeometry(0.178, 0.088).translate(s * 0.55, 2.7, 2.829));
    geoZu(schwarz, mbStab([s * 0.55, 2.6, 2.78], [s * 0.55, 2.65, 2.78], 0.016, 8));
  }
  pol2Antenne(K, 0.55, yR(0.55, 0.3), -0.3, 0.78);
  pol2Antenne(K, -0.55, yR(0.55, -1.6), 1.6, 0.5);
  pol2Sucher(K, -1.09, 2.06, 1.86, [-0.94, 1.93, 1.7], 0.068);
  yield;
  for (const [x0, x1] of [[-0.08, -0.72], [0.66, 0.02]]) {
    const w = (x, y, h) => {
      const [p, n] = F.vP(...F.ort("V", Math.max(0.003, Math.abs(x)), y), h), s = Math.sign(x || 1);
      return [[s * p[0], p[1], p[2]], [s * n[0], n[1], n[2]]];
    };
    band(dunkel, mbLin(0, 1, 10).map(k => w(lerp(x0, x1, k), 1.428, 0.014)), 0.012, 1);
    band(gummi, mbLin(0, 1, 10).map(k => w(lerp(x0, x1, k), 1.428, 0.005)), 0.006, 1);
    const a = w(x0 + (x0 < 0 ? 0.0 : 0.02), 1.352, 0.012)[0], b = w(lerp(x0, x1, 0.45), 1.428, 0.022)[0];
    geoZu(schwarz, mbRohr([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - 0.012], b], 0.007, 12, 7));
    geoZu(schwarz, mbStab([a[0], a[1] - 0.01, a[2] + 0.02], [a[0], a[1] + 0.004, a[2] - 0.012], 0.016, 12));
  }
  yield;
  // ---- Fahrgestell und Boden ----
  pw2Rahmen(K, { FV, FH, r: RR, vorn: 2.8, hinten: -2.9, yt: 0.44, xt: 0.4 });
  {
    const bo = (a, z, x) => gitter(dunkel, 1, 1, (i, j) => [[lerp(-x, x, j), 0.408, -lerp(a, z, i)], [0, -1, 0]], 1, true);
    yield;
    bo(2.9, FV + 0.48, 0.95);
    bo(FV + 0.48, FV - 0.48, 0.505);
    bo(FV - 0.48, FH + 0.48, 0.985);
    bo(FH + 0.48, FH - 0.48, 0.665);
    bo(FH - 0.48, -2.94, 0.985);
  }
  // ---- Fahrerhaus ----
  const yc = 0.72;
  pw2Platte(A, teppich, -0.99, 0.99, yc, 2.05, 0.56);
  kasten(innen, 0.5, 0.99, yc, 0.9, 2.05, 1.42, 2, 0.02);
  gitter(innen, 1, 1, (i, j) => [[lerp(-0.99, 0.99, i), lerp(yc, 1.35, j), -2.03], [0, 0, 1]], 1, true);
  {
    const PR = kb2Rund([[2.07, 1.29], [1.99, 1.33], [1.88, 1.362], [1.8, 1.35], [1.775, 1.3], [1.785, 1.2], [1.83, 1.1], [1.86, 0.98]], 2, false), np = PR.length - 1;
    flaeche(innen, 12, np, (u, v) => {
      const i = Math.min(np - 1, Math.floor(v * np)), k = v * np - i;
      return [lerp(-0.96, 0.96, u), lerp(PR[i][1], PR[i + 1][1], k), -lerp(PR[i][0], PR[i + 1][0], k)];
    });
    kasten(schwarz, 0.3, 0.86, 1.12, 1.25, 1.82, 1.765, 1, 0.012);
    for (const [x, w] of [[-0.86, 0.1], [-0.12, 0.1], [0.12, 0.1], [0.86, 0.1]]) {
      kasten(schwarz, x - w / 2, x + w / 2, 1.28, 1.335, 1.82, 1.768, 1, 0.006);
      for (let k = 0; k < 4; k++) kasten(dunkel, x - w / 2 + 0.008, x + w / 2 - 0.008, 1.29 + k * 0.011, 1.2935 + k * 0.011, 1.775, 1.765, 1, 0.001);
    }
    geoZu(innen, mbPrisma([[1.9, 1.36], [1.745, 1.385], [1.735, 1.395], [1.76, 1.415], [1.88, 1.415], [1.97, 1.36]], -0.67, -0.23, 0.008));
    geoZu(schwarz, mbQuader(0.41, 0.138, 0.02, 0.004).clone().rotateX(-0.28).translate(-0.45, 1.315, -1.783));
    geoZu(pol2Uhren(), new THREE.PlaneGeometry(0.396, 0.124).rotateX(-0.28).translate(-0.45, 1.3185, -1.7705));
  }
  yield;
  pol2Sitz(A, sitz, innen, -0.45, 1.36, { y: 0.55, fuss: yc });
  pol2Sitz(A, sitz, innen, 0.45, 1.36, { y: 0.55, fuss: yc });
  yield;
  pol2Funk(K, { x: 0, f: 1.42, y0: yc, y1: 1.14 });
  const lenkung = pol2Lenkung(K, { x: -0.45, y: 1.26, f: 1.6, n: -0.62, uhr: [1.3185, 1.7705, -0.28] });
  yield;
  for (const s of [-1, 1]) {
    kissen(innen, s * 0.965, 1.2, 1.1, 0.03, 0.045, 0.26, 0.4);
    geoZu(chrom, kb2Wulst([[0, 0.98, s * 0.985, 1.34, 0.014, 0.03], [1, 0.86, s * 0.982, 1.34, 0.014, 0.026]], { n: 3, m: 10 }));
    kissen(schwarz, s * 0.975, 0.9, 1.05, 0.02, 0.09, 0.28, 0.35);
    kissen(innen, s * 0.45, 2.4, 1.36, 0.24, 0.01, 0.08, 0.4, -0.25);
  }
  for (const [x, w, y] of [[-0.5, 0.1, 0.88], [-0.32, 0.05, 0.86]]) {
    kasten(gummi, x - w / 2, x + w / 2, y - 0.045, y + 0.045, 1.97, 1.955, 1, 0.004);
    geoZu(schwarz, mbStab([x, y + 0.03, -1.97], [x, y + 0.16, -2.03], 0.008, 8));
  }
  yield;
  // ---- Laderaum: Trennwand, Boden, Baenke mit Gurten, Ausruestung ----
  pol2Trennwand(K, 0.56, [[0.985, yc + 0.02], [0.995, 1.35], [0.945, 2.44], [0.8, 2.53]], 1.5, { glas: "links" });
  pw2Platte(A, riffel, -0.99, 0.99, yc + 0.004, 0.54, -2.92);
  yield;
  for (const s of [-1, 1]) {
    kasten(innen, s > 0 ? 0.6 : -0.985, s > 0 ? 0.985 : -0.6, yc, 1.1, -0.35, -2.75, 1, 0.012);
    kissen(sitz, s * 0.79, 1.13, -1.55, 0.19, 0.045, 1.2, 0.18);
    kissen(sitz, s * 0.95, 1.48, -1.55, 0.035, 0.17, 1.2, 0.18);
    for (let k = 0; k < 4; k++) {
      const f = -0.65 - k * 0.6;
      band(gummi, [[0.915, 1.62], [0.905, 1.35], [0.86, 1.185], [0.62, 1.178]].map(([x, y], i) => [[s * x, y, -f + (i < 2 ? 0 : 0.02)], i < 2 ? [-s, 0, 0] : [0, 1, 0]]),
        0.045, 1);
      geoZu(chrom, mbQuader(0.05, 0.012, 0.055, 0.004).clone().translate(s * 0.66, 1.186, -f + 0.02));
    }
    for (let k = 0; k < 3; k++) kasten(schwarz, s > 0 ? 0.592 : -0.6, s > 0 ? 0.6 : -0.592, 0.8, 1.04, -0.42 - k * 0.78, -1.14 - k * 0.78, 1, 0.003);
  }
  yield;
  kasten(weiss, -0.09, 0.09, 2.555, 2.575, -0.4, -2.3, 1, 0.006);
  pw2Schutzschild(K, -0.25, yc + 0.01, -0.33, -0.12);
  pw2Schutzschild(K, 0.3, yc + 0.01, -0.36, -0.12);
  pw2Helm(A, bunt, 0.78, 1.24, 0.75, 0.6);
  yield;
  pw2Helm(A, bunt, 0.79, 1.24, 1.12, 0.2);
  pw2Helm(A, bunt, -0.79, 1.24, 0.72, -0.8);
  pw2Loescher(A, bunt, 0.45, yc + 0.006, 2.72);
  yield;
  pw2Kiste(A, bunt, -0.79, 1.175, 2.5, 0.3, 0.2, 0.36, 1, 2);
  pw2Kiste(A, bunt, 0.79, 1.175, 2.45, 0.32, 0.22, 0.4, 12);
  for (let k = 0; k < 3; k++) pw2Kegel(A, bunt, -0.33, yc + 0.006 + k * 0.05, 2.5, 0.95);
  yield;
  // ---- Rest buendeln, Hecktueren, Raeder ----
  for (const o of [kar, bug]) av2Dazu(A, lack, o.H, 2);
  A.S.fertig(g, m => !m.isMeshBasicMaterial && !m.transparent);
  yield;
  lenkung.bauLenk();
  const blaetter = [-1, 1].map(s => {
    const T = new THREE.Group(), x0 = 0.006, x1 = 0.79, X = (a, b) => s > 0 ? [a, b] : [-b, -a], fen = pw2Eck(...X(0.14, 0.68), 1.66, 2.14, 0.04, 4);
    T.position.set(s * 0.8, 0, 2.966);
    const p = (m, geo) => geoZu(m, geo.translate(-s * 0.8, 0, -2.966));
    p(lack, pw2Blatt(pw2Eck(...X(x0, x1), 0.535, 2.26, 0.026, 4), 2.922, 0.046, [fen], 0.006));
    p(innen, pw2Blatt(pw2Eck(...X(x0 + 0.03, x1 - 0.03), 0.57, 1.6, 0.03, 4), 2.908, 0.018, [], 0.004));
    p(gummi, pw2Blatt(pw2Eck(...X(0.13, 0.69), 1.65, 2.15, 0.045, 4), 2.962, 0.01, [pw2Eck(...X(0.158, 0.662), 1.678, 2.122, 0.035, 4)], 0.002));
    {
      const q = pw2Flaeche(fen);
      p(glas, q.translate(0, 0, 2.95));
    }
    for (let k = 0; k < 6; k++) {
      const x = s * (0.18 + k * 0.092);
      p(stahl, mbStab([x, 1.655, 2.988], [x, 2.145, 2.988], 0.0085, 8));
    }
    for (const y of [1.66, 2.14]) p(stahl, mbQuader(0.53, 0.026, 0.012, 0.003).clone().translate(s * 0.41, y, 2.986));
    for (const x of [0.16, 0.66]) for (const y of [1.66, 2.14]) p(stahl, mbQuader(0.024, 0.024, 0.024, 0.002).clone().translate(s * x, y, 2.976));
    for (const y of [0.78, 1.4, 2.06]) {
      p(schwarz, mbStab([s * 0.806, y - 0.07, 2.98], [s * 0.806, y + 0.07, 2.98], 0.017, 12));
      p(schwarz, mbQuader(0.17, 0.05, 0.012, 0.004).clone().translate(s * 0.72, y, 2.972));
      for (const x of [0.66, 0.74]) p(chrom, mbDreh([[0, 0.007], [0.008, 0.005], [0.008, 0]].reverse(), "z", 6).rotateY(Math.PI).translate(s * x, y, 2.978));
    }
    if (s > 0) {
      p(schwarz, mbQuader(0.075, 0.2, 0.014, 0.006).clone().translate(0.08, 1.3, 2.973));
      p(chrom, mbStab([0.08, 1.225, 3.0], [0.08, 1.375, 3.0], 0.011, 10));
      for (const y of [1.232, 1.368]) p(chrom, mbStab([0.08, y, 2.975], [0.08, y, 3.0], 0.009, 8));
      p(gummi, mbQuader(0.03, 1.7, 0.012, 0.003).clone().translate(-0.002, 1.4, 2.945));
    }
    p(stahl, mbStab([s * 0.05, 0.62, 2.905], [s * 0.05, 1.56, 2.905], 0.008, 7));
    A.S.fertig(T, m => !m.transparent);
    g.add(T);
    return T;
  });
  yield;
  const felge = K.std(0x15171a, { metalness: 0.55, roughness: 0.38 }, 0.55),
    wheels = pol2Raeder(K, [[-0.885, FV, RR, 0.25, true], [0.885, FV, RR, 0.25, true], [-0.885, FH, RR, 0.25, false], [0.885, FH, RR, 0.25, false]],
      { felge, kappe: chrom, kranz: { n: 8, r0: 0.45, r1: 0.88, loch: [0.66, 0.12, 0.14] } });
  yield;
  lenkung.fertig(wheels, RR);
  void silber;
  void BOG;
  return { g, wheels, beacon: pol2Blitz(g, B), tueren: k => blaetter.forEach((T, i) => { T.rotation.y = (i ? -1 : 1) * -k * 1.9; }) };
}

// Fahrwerte und Klang
const SPEC_POLIZEIVAN2 = {
  wheels: [[-0.885, -1.9], [0.885, -1.9], [-0.885, 1.9], [0.885, 1.9]], wb: 3.8, track: 1.77, pts: [-2.3, -0.8, 0.8, 2.3], R: 1.05, bodyH: 2.7, maxF: 36.1,
  acc: 9, steer: 0.62, camD: 10, camH: 1.8, seat: [-0.45, 1.76, -1.12]
};
