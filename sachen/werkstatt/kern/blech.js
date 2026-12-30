// Werkstatt – Blech schneiden: eine Haut aus Leitlinien (av2Blech) wird in Teile zerlegt, daraus kommen Scheiben, Tueren, Klappen und Radlaeufe (av2Bauteil), dazu
// Schaechte, Kanten und Boeden. Aufbauend auf kern/karosserie.js.
"use strict";

// ==== Bausatz av2 (2026-12-26) ====
const av2K = v => typeof v === "function" ? v : () => v;
const av2Minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const av2Kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const av2Ein = v => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
// Blickrichtungen fuer Ausschnitte und Lagen: [Lage im Bild, Anteil der Normale zum Betrachter]; S = Seite (f, y), O = oben (x, f), V = vorne (x, y), H = hinten (x, y); f = -z
const AV2_BLICK = { S: [p => [-p[2], p[1]], n => n[0]], O: [p => [p[0], -p[2]], n => n[1]], V: [p => [p[0], p[1]], n => -n[2]], H: [p => [p[0], p[1]], n => n[2]] };
// Blech aus Leitlinien L[j](u) -> [x, y, z], u 0 .. 1 laengs, j von unten nach oben (Aussenseite = quer x laengs). Zwischen zwei Linien ein gespanntes Feld (b = Woelbung nach aussen in m), an jeder inneren Linie eine Kante mit
// Radius r (je Linie, auch Funktion von u). mitte = letztes Feld laeuft waagrecht in die Wagenmitte. Lage t: j = genau auf der Kante, j + 0.5 = Mitte des Felds; H = Anteil der Rundung
function av2Blech(L, { r = 0.01, b = 0, mitte = false } = {}) {
  const J = L.length - 1, H = 0.14, Rr = L.map((_, j) => av2K(Array.isArray(r) ? r[j] : r)), Bb = L.map((_, j) => av2K(Array.isArray(b) ? b[j] ?? 0 : b)),
    SP = Array.from({ length: 8 }, () => ({ u: NaN, F: null }));
  let spn = 0;
  const bo = (S, w) => {
    const i = 1 - w, a = i * i, m = 2 * w * i, c = w * w;
    return [a * S.A[0] + m * S.M[0] + c * S.C[0], a * S.A[1] + m * S.M[1] + c * S.C[1], a * S.A[2] + m * S.M[2] + c * S.C[2]];
  };
  const quer = u => {
    for (let k = 0; k < 8; k++) if (SP[k].u === u) return SP[k].F;
    const e = u < 0.5 ? 1e-3 : -1e-3, P = L.map(l => l(u)), Q = L.map(l => l(u + e)), F = [];
    for (let j = 0; j < J; j++) {
      const A = P[j], C = P[j + 1], d = av2Minus(C, A), l = Math.hypot(...d) || 1e-6,
        n = av2Ein(av2Kreuz(d, [0, 1, 2].map(k => (Q[j][k] - A[k] + Q[j + 1][k] - C[k]) / e))), h = 2 * Bb[j](u);
      F.push({ A, C, M: mitte && j === J - 1 ? [A[0] / 2, C[1], (A[2] + C[2]) / 2] : [0, 1, 2].map(k => (A[k] + C[k]) / 2 + h * n[k]),
        ra: j ? Math.min(0.42, Rr[j](u) / l) : 0, re: j < J - 1 ? Math.min(0.42, Rr[j + 1](u) / l) : 0 });
    }
    const s = SP[spn = (spn + 1) & 7];
    s.u = u;
    return s.F = F;
  };
  const pkt = (u, t) => {
    const F = quer(u), j = Math.max(0, Math.min(J - 1, Math.floor(t))), v = t - j, S = F[j], ecke = (k, z) => {
      const a = bo(F[k - 1], 1 - F[k - 1].re), c = bo(F[k], F[k].ra), q = F[k].A, i = 1 - z;
      return [0, 1, 2].map(m => i * i * a[m] + 2 * i * z * q[m] + z * z * c[m]);
    };
    if (j && v < H) return ecke(j, (v + H) / (2 * H));
    if (j < J - 1 && v > 1 - H) return ecke(j + 1, (v - 1 + H) / (2 * H));
    const a0 = j ? H : 0, a1 = j < J - 1 ? 1 - H : 1;
    return bo(S, lerp(S.ra, 1 - S.re, (v - a0) / (a1 - a0)));
  };
  const nrm = (u, t) => {
    const u0 = Math.max(0, u - 5e-4), u1 = Math.min(1, u + 5e-4), t0 = Math.max(0, t - 0.008), t1 = Math.min(J, t + 0.008);
    return av2Ein(av2Kreuz(av2Minus(pkt(u, t1), pkt(u, t0)), av2Minus(pkt(u1, t), pkt(u0, t))));
  };
  // Rasterlinien quer: je Feld n Teile (Zahl oder Liste), je Kante 3
  const teile = n => {
    const T = [];
    for (let j = 0; j < J; j++) {
      const a0 = j ? j + H : 0, a1 = j < J - 1 ? j + 1 - H : J;
      T.push(...mbLin(a0, a1, Array.isArray(n) ? n[j] : n));
      if (j < J - 1) T.push(j + 1 - H / 3, j + 1 + H / 3);
    }
    return T;
  };
  const haut = (U, T) => {
    const G = U.map(u => T.map(t => [pkt(u, t), nrm(u, t)])), o = { p: [], n: [] },
      ab = (a, c) => (a[0][0] - c[0][0]) ** 2 + (a[0][1] - c[0][1]) ** 2 + (a[0][2] - c[0][2]) ** 2, tri = (a, c, d) => {
      const q = av2Kreuz(av2Minus(c[0], a[0]), av2Minus(d[0], a[0]));
      if (Math.hypot(...q) < 1e-9) return;
      o.p.push(...a[0], ...c[0], ...d[0]);
      o.n.push(...a[1], ...c[1], ...d[1]);
    };
    for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < T.length - 1; j++) {
      const a = G[i][j], c = G[i][j + 1], d = G[i + 1][j + 1], e = G[i + 1][j];
      if (ab(a, d) <= ab(c, e)) {
        tri(a, c, d);
        tri(a, d, e);
      } else {
        tri(a, c, e);
        tri(e, c, d);
      }
    }
    return o;
  };
  // Lage (u, t) zu einem Punkt im Bild (Blickrichtung art): grob aus einer Tafel (liegen dort zwei Flaechen hintereinander, gilt die vordere) oder von der letzten Lage aus, dann nachgezogen (die Ableitungen werden dabei nur ab und zu neu gerechnet)
  const Tb = {}, ort = (art, a, c) => {
    const [q, nn] = AV2_BLICK[art];
    let W = Tb[art];
    if (!W) {
      const L = [];
      for (const u of mbLin(0, 1, 60)) for (const t of mbLin(0, J, J * 4)) {
        if (nn(nrm(u, t)) < 0.03) continue;
        const p = pkt(u, t), b = q(p);
        L.push(b[0], b[1], u, t, 0.004 * AV2_ACHSE[art][5] * p[AV2_ACHSE[art][4]]);
      }
      W = Tb[art] = { L: new Float64Array(L), a: 1e9, c: 0, u: 0, t: 0 };
    }
    let u = W.u, t = W.t, e = (W.a - a) ** 2 + (W.c - c) ** 2, a1, a2, b1, b2, D = 0, p = null, r = 1e9;
    if (e > 0.0036) {
      e = 1e9;
      for (let k = 0, L = W.L; k < L.length; k += 5) {
        const d = (L[k] - a) ** 2 + (L[k + 1] - c) ** 2 - L[k + 4];
        if (d < e) {
          e = d;
          u = L[k + 2];
          t = L[k + 3];
        }
      }
    }
    for (let k = 0; k < 16; k++) {
      p = q(pkt(u, t));
      const x = a - p[0], y = c - p[1], r1 = x * x + y * y;
      if (r1 < 1e-10) break;
      if (!k || r1 > r * 0.1) {
        const e1 = u > 0.5 ? -2e-4 : 2e-4, e2 = t > J / 2 ? -2e-3 : 2e-3, pu = q(pkt(u + e1, t)), pt = q(pkt(u, t + e2));
        a1 = (pu[0] - p[0]) / e1;
        a2 = (pt[0] - p[0]) / e2;
        b1 = (pu[1] - p[1]) / e1;
        b2 = (pt[1] - p[1]) / e2;
        D = a1 * b2 - a2 * b1;
        if (Math.abs(D) < 1e-9) break;
      }
      r = r1;
      const u0 = u, t0 = t;
      u = clamp01(u + Math.max(-0.04, Math.min(0.04, (x * b2 - y * a2) / D)));
      t = Math.max(0, Math.min(J, t + Math.max(-0.25, Math.min(0.25, (a1 * y - b1 * x) / D))));
      if (Math.abs(u - u0) + Math.abs(t - t0) < 1e-7) break;
    }
    W.a = a;
    W.c = c;
    W.u = u;
    W.t = t;
    return [u, t];
  };
  const vP = (u, t, off = 0) => {
    const p = pkt(u, t), n = nrm(u, t);
    return [[p[0] + n[0] * off, p[1] + n[1] * off, p[2] + n[2] * off], n];
  }, auf = (art, P, off = 0) => P.map(([a, c]) => vP(...ort(art, a, c), off));   // Punkte [p, n] auf dem Blech zu Bildpunkten, off = Abstand nach aussen
  return { pkt, nrm, vP, ort, auf, teile, haut, J };
}
// Haut { p, n } (Dreiecke) am gewoelbten Vieleck V (Bildpunkte in Blickrichtung art) schneiden: das Innere kommt als eigene Haut zurueck, H behaelt den Rest. Die Schnittkanten sind genau, Normalen laufen weiter; wo(p) = nur dort schneiden
const AV2_ACHSE = { S: [2, -1, 1, 1, 0, 1], O: [0, 1, 2, -1, 1, 1], V: [0, 1, 1, 1, 2, -1], H: [0, 1, 1, 1, 2, 1] };   // Bildachsen: Lage a = Vorzeichen * p[Achse], b ebenso, Blick = Vorzeichen * n[Achse]
function av2Teilen(H, art, V, wo) {
  const [ia, sa, ib, sb, ic, sc] = AV2_ACHSE[art], I = { p: [], n: [] }, hp = H.p, hn = H.n;
  let fl = 0, a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
  V.forEach((a, i) => {
    const c = V[(i + 1) % V.length];
    fl += a[0] * c[1] - c[0] * a[1];
    a0 = Math.min(a0, a[0]);
    a1 = Math.max(a1, a[0]);
    b0 = Math.min(b0, a[1]);
    b1 = Math.max(b1, a[1]);
  });
  const E = V.map((a, i) => {
    const c = V[(i + 1) % V.length], x = c[0] - a[0], y = c[1] - a[1], l = (Math.hypot(x, y) || 1) * Math.sign(fl);
    return [-y / l, x / l, (y * a[0] - x * a[1]) / l];
  }), ab = (o, P) => {
    for (let i = 1; i < P.length - 1; i++) for (const s of [P[0], P[i], P[i + 1]]) {
      o.p.push(s[0], s[1], s[2]);
      o.n.push(s[3], s[4], s[5]);
    }
  }, neu = { p: [], n: [] };
  for (let i = hp.length - 9; i >= 0; i -= 9) {
    const x0 = sa * hp[i + ia], x1 = sa * hp[i + 3 + ia], x2 = sa * hp[i + 6 + ia];
    if ((x0 < a0 && x1 < a0 && x2 < a0) || (x0 > a1 && x1 > a1 && x2 > a1)) continue;
    const y0 = sb * hp[i + ib], y1 = sb * hp[i + 3 + ib], y2 = sb * hp[i + 6 + ib];
    if ((y0 < b0 && y1 < b0 && y2 < b0) || (y0 > b1 && y1 > b1 && y2 > b1)) continue;
    if (sc * (hn[i + ic] + hn[i + 3 + ic] + hn[i + 6 + ic]) < 0.03 || (wo && !wo([hp[i], hp[i + 1],
      hp[i + 2]])) || E.some(e => e[0] * x0 + e[1] * y0 + e[2] < 1e-7 && e[0] * x1 + e[1] * y1 + e[2] < 1e-7 && e[0] * x2 + e[1] * y2 + e[2] < 1e-7)) continue;
    let P = [[hp[i], hp[i + 1], hp[i + 2], hn[i], hn[i + 1], hn[i + 2], x0, y0], [hp[i + 3], hp[i + 4], hp[i + 5], hn[i + 3], hn[i + 4], hn[i + 5], x1, y1],
      [hp[i + 6], hp[i + 7], hp[i + 8], hn[i + 6], hn[i + 7], hn[i + 8], x2, y2]];
    const z = hp.length - 9;
    for (let k = 0; k < 9; k++) {
      hp[i + k] = hp[z + k];
      hn[i + k] = hn[z + k];
    }
    hp.length = hn.length = z;   // das letzte Dreieck rueckt nach (von hinten her durchgezaehlt, also schon geprueft)
    for (const e of E) {
      const D = P.map(p => {
        const d = e[0] * p[6] + e[1] * p[7] + e[2];
        return Math.abs(d) < 1e-7 ? 0 : d;
      });
      if (D.every(d => d >= 0)) continue;
      const X = [], Y = [];
      P.forEach((p, k) => {
        const m = (k + 1) % P.length, r = P[m], d0 = D[k], d1 = D[m];
        if (d0 >= 0) X.push(p);
        if (d0 <= 0) Y.push(p);
        if (d0 * d1 < 0) {
          const w = d0 / (d0 - d1), s = p.map((v, c) => v + (r[c] - v) * w);
          X.push(s);
          Y.push(s);
        }
      });
      if (Y.length > 2) ab(neu, Y);
      P = X;
      if (P.length < 3) break;
    }
    if (P.length > 2) ab(I, P);
  }
  av2Eins(H, neu);
  return I;
}
const av2Eins = (a, c) => {
  for (let i = 0; i < c.p.length; i++) {
    a.p.push(c.p[i]);
    a.n.push(c.n[i]);
  }
  return a;
};
const av2TeilenL = (H, art, L, wo) => {
  const I = { p: [], n: [] };
  for (const V of L) av2Eins(I, av2Teilen(H, art, V, wo));
  return [I, H];
};
// Vierecke zwischen zwei Kurven: Q = [[c, lo, hi], ...] entlang der ersten (quer = false) oder zweiten Bildachse; ergibt gewoelbte Vielecke fuer av2Teilen
const av2Streifen = (Q, quer = false) => Q.slice(1).map((q, i) => {
  const p = Q[i], V = [[p[0], p[1]], [q[0], q[1]], [q[0], q[2]], [p[0], p[2]]];
  return quer ? V.map(([a, c]) => [c, a]) : V;
}).filter(V => Math.abs(V[0][0] - V[2][0]) + Math.abs(V[0][1] - V[2][1]) > 1e-5);
// Bauteil: Blech F mit seiner Haut; Ausschnitte nehmen Teile heraus, Fugen werden Spalten mit dunklem Grund, Waende geben Ausschnitten Tiefe. A = Werkzeug aus kb2Auto (Sammler)
function av2Bauteil(A, F, U, T, dunkel) {
  const o = { F, H: F.haut(U, T) };
  o.raus = (art, L, wo) => av2TeilenL(o.H, art, L, wo)[0];
  o.fuge = (art, P, w = 0.006, { grund = true, zu = false, seiten = 2, wo } = {}) => {
    const N = P.length, R = P.map((p, i) => {
      const a = P[zu ? (i + N - 1) % N : Math.max(0, i - 1)], c = P[zu ? (i + 1) % N : Math.min(N - 1, i + 1)], x = c[0] - a[0], y = c[1] - a[1],
        l = Math.hypot(x, y) || 1;
      return [-y / l * w / 2, x / l * w / 2];
    });
    for (let i = 0; i < N - (zu ? 0 : 1); i++) {
      const k = (i + 1) % N, V = [[P[i][0] + R[i][0], P[i][1] + R[i][1]], [P[k][0] + R[k][0], P[k][1] + R[k][1]], [P[k][0] - R[k][0], P[k][1] - R[k][1]],
        [P[i][0] - R[i][0], P[i][1] - R[i][1]]];
      av2Teilen(o.H, art, V, wo);
    }
    if (grund) {
      const L = F.auf(art, P, -0.006);
      A.band(dunkel, L, w + 0.012, seiten, zu);
    }
  };
  o.fertig = (m, seiten = 2) => {
    av2Dazu(A, m, o.H, seiten);
    return o;
  };
  return o;
}
const av2Geo = (H, uv) => {
  const g = new THREE.BufferGeometry(), n = H.p.length / 3, U = new Float32Array(n * 2);
  if (uv) for (let i = 0; i < n; i++) {
    const c = uv([H.p[i * 3], H.p[i * 3 + 1], H.p[i * 3 + 2]]);
    U[i * 2] = c[0];
    U[i * 2 + 1] = c[1];
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(H.p, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(H.n, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(U, 2));
  g.setIndex(Array.from({ length: n }, (_, i) => i));
  return g;
};
// Haut dem Sammler geben: off = Abstand nach aussen, um = Innenseite sichtbar (Dachhimmel, Saeulen innen), uv = fn(p) in m
const av2Dazu = (A, m, H, seiten = 2, { off = 0, um = false, uv } = {}) => {
  if (!H.p.length) return;
  let q = H;
  if (off || um) {
    q = { p: H.p.map((v, i) => v + H.n[i] * off), n: um ? H.n.map(v => -v) : H.n };
    if (um) for (let i = 0; i < q.p.length; i += 9) for (const L of [q.p, q.n]) for (let k = 0; k < 3; k++) {
      const v = L[i + 3 + k];
      L[i + 3 + k] = L[i + 6 + k];
      L[i + 6 + k] = v;
    }
  }
  A.geoZu(m, av2Geo(q, uv), seiten);
};
// Punkte entlang eines Linienzugs im Abstand d (Ecken bleiben)
const av2Weg = (P, d = 0.035, zu = false) => {
  const Z = [];
  for (let i = 0; i < P.length - (zu ? 0 : 1); i++) {
    const a = P[i], c = P[(i + 1) % P.length], n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / d));
    for (let k = 0; k < n; k++) Z.push([lerp(a[0], c[0], k / n), lerp(a[1], c[1], k / n)]);
  }
  if (!zu) Z.push(P[P.length - 1]);
  return Z;
};
// Wand zwischen zwei Raumkurven P0 -> P1 (Listen gleicher Laenge); innen = Punkt, zu dem die sichtbare Seite zeigt; weiche Normalen bis grad
function av2Wand(A, m, P0, P1, { zu = true, innen, seiten = 2, n = 1, grad = 32, um = false } = {}) {
  const N = P0.length, c = innen || [0, 1, 2].map(k => P0.reduce((s, p) => s + p[k], 0) / N);
  let w = 0;
  for (let i = 0; i < N - (zu ? 0 : 1); i++) {
    const a = P0[i], q = P0[(i + 1) % N], x = av2Kreuz(av2Minus(P1[i], a), av2Minus(q, a)), d = av2Minus(c, a);
    w += x[0] * d[0] + x[1] * d[1] + x[2] * d[2];
  }
  const g = mbGitter(zu ? N : N - 1, n, (i, j) => {
    const a = P0[i % N], q = P1[i % N];
    return [0, 1, 2].map(k => lerp(a[k], q[k], j / n));
  }, (w < 0) !== um).toNonIndexed();
  g.userData.grad = grad;
  A.geoZu(m, g, seiten);
  return P1;
}
// Rand eines Ausschnitts auf dem Blech nach innen ziehen: V = Vieleck im Bild, tiefe in m (Zahl oder Funktion der Bildlage), hin = Richtung (sonst gegen die Normale), eng = Boden um diesen Anteil zur Mitte hin kleiner. Rueckgabe: [aussen, innen]
function av2Rand(A, F, m, art, V, tiefe, { hin, eng = 0, seiten = 2, d = 0.035, off = 0, zu = true, n = 1 } = {}) {
  const W = av2Weg(V, d, zu), L = F.auf(art, W, off), T = av2K(tiefe), c = [0, 1, 2].map(k => L.reduce((s, q) => s + q[0][k], 0) / L.length), P0 = L.map(q => q[0]),
    P1 = L.map(([p, nv], i) => {
    const t = T(...W[i]), h = hin || nv.map(v => -v);
    return [0, 1, 2].map(k => p[k] + h[k] * t + (c[k] - p[k]) * eng);
  });
  av2Wand(A, m, P0, P1, { zu, seiten, n });
  return [P0, P1];
}
// Boden zu einem geschlossenen Ring aus Punkten (Faecher um die Mitte), sichtbar von der Seite, in die nach zeigt
function av2Boden(A, m, P, nach, { seiten = 2, uv, tief = 0 } = {}) {
  const c = [0, 1, 2].map(k => P.reduce((s, p) => s + p[k], 0) / P.length + nach[k] * -tief), o = { p: [], n: [] };
  P.forEach((a, i) => {
    const q = P[(i + 1) % P.length], x = av2Kreuz(av2Minus(a, c), av2Minus(q, c)), s = x[0] * nach[0] + x[1] * nach[1] + x[2] * nach[2] > 0;
    o.p.push(...c, ...(s ? a : q), ...(s ? q : a));
    const e = av2Ein(s ? x : x.map(v => -v));
    o.n.push(...e, ...e, ...e);
  });
  A.geoZu(m, av2Geo(o, uv), seiten);
}
// Radlauf: abgeflachter Bogen um (f, y) mit Radius R (k = 2 rund, groesser = eckiger), von vorne unten ueber oben nach hinten unten bis zur Hoehe yu
const av2Bogen = (f, y, R, yu, k = 2.25, n = 40) => {
  const e = 2 / k, P = mbLin(-0.7, Math.PI + 0.7, n).map(a => {
    const c = Math.cos(a), s = Math.sin(a);
    return [f + R * Math.sign(c) * Math.abs(c) ** e, y + R * Math.sign(s) * Math.abs(s) ** e];
  }).filter(p => p[1] > yu);
  return [[P[0][0], yu], ...P, [P[P.length - 1][0], yu]];
};
// Wabengitter mit offenen Zellen (UV in m): man sieht in den Schacht dahinter
const AV2_NETZ = new Map();
function av2Netz(zelle = 0.022, farbe = 0x15171a) {
  const key = zelle + "|" + farbe;
  if (AV2_NETZ.has(key)) return AV2_NETZ.get(key);
  const t = canvasTex(256, 222, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = "#ffffff";
    c.lineWidth = 13;
    const R = w / 6;
    for (let i = -1; i < 6; i++) for (let j = -1; j < 5; j++) {
      c.beginPath();
      for (let k = 0; k <= 6; k++) {
        const a = k / 3 * Math.PI;
        c[k ? "lineTo" : "moveTo"]((i * 1.5 + Math.cos(a)) * R, (j + (i & 1 ? 0.5 : 0)) * h / 3 + R * Math.sin(a));
      }
      c.stroke();
    }
  });
  t.repeat.set(1 / (zelle * 3.464), 1 / (zelle * 3));
  const m = M(farbe, { map: t, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.4 });
  AV2_NETZ.set(key, m);
  return m;
}
const av2Blickbild = art => art === "S" ? p => [p[2], p[1]] : art === "O" ? p => [p[0], p[2]] : p => [p[0], p[1]];
// Aufgesetzte Lippe um einen Radlauf P (Bildpunkte S): b breit, h hoch, mit Fase; steht auf dem Blech F
function av2Lippe(A, F, m, P, { b = 0.03, h = 0.012, fase = 0.4, rein = 0.012, seiten = 2 } = {}) {
  const c = [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length], N = P.map((p, i) => {
    const a = P[Math.max(0, i - 1)], d = P[Math.min(P.length - 1, i + 1)], x = d[0] - a[0], y = d[1] - a[1], l = Math.hypot(x, y) || 1, n = [y / l, -x / l];
    return n[0] * (p[0] - c[0]) + n[1] * (p[1] - c[1]) < 0 ? [-n[0], -n[1]] : n;
  }), R = [[b, -0.002], [b * (1 - fase * 0.5), h * 0.7], [b * (1 - fase), h], [0.004, h], [-0.002, h * 0.75],
    [-0.002, -rein]].map(([d, o]) => F.auf('S', P.map((p, i) => [p[0] + N[i][0] * d, p[1] + N[i][1] * d]), 0).map(([p]) => [p[0] + o, p[1], p[2]]));
  const g = mbGitter(P.length - 1, 5, (i, j) => R[j][i]).toNonIndexed();
  g.userData.grad = 34;
  A.geoZu(m, g, seiten);
}
// Beliebiges Vieleck V (Bildpunkte) in moeglichst wenige gewoelbte Teile fuer av2Teilen zerlegen: Dreiecke, die zusammen gewoelbt bleiben, wachsen wieder zusammen
const av3Teile = V => {
  let fl = 0;
  V.forEach((a, i) => {
    const c = V[(i + 1) % V.length];
    fl += a[0] * c[1] - c[0] * a[1];
  });
  const P = fl < 0 ? V.slice().reverse() : V, T = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p[0], p[1])), []).map(t => t.slice()),
    kreuz = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[b][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[b][0]),
      rund = L => L.every((q, i) => kreuz(L[(i + L.length - 1) % L.length], q, L[(i + 1) % L.length]) > -1e-8);
  for (const t of T) if (kreuz(...t) < 0) t.reverse();
  for (let neu = true; neu;) {
    neu = false;
    aussen: for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
      const a = T[i], b = T[j];
      for (let k = 0; k < a.length; k++) {
        const p = a[k], q = a[(k + 1) % a.length], m = b.indexOf(q);
        if (m < 0 || b[(m + 1) % b.length] !== p) continue;
        const L = [...a.slice(k + 1), ...a.slice(0, k + 1)], R = [];
        for (let n = 2; n < b.length; n++) R.push(b[(m + n) % b.length]);
        const Z = [...L, ...R];
        if (rund(Z)) {
          T[i] = Z;
          T.splice(j, 1);
          neu = true;
          break aussen;
        }
      }
    }
  }
  return T.map(t => t.map(i => P[i]));
};
// Stab auf einem Blech (Lichtleiter, Zierstab): L = [[p, n], ...], b breit, h hoch, oben abgeflacht (dach = Anteil), Enden geschlossen
function av3Stab(A, m, L, b, h = 0.008, seiten = 2, dach = 0.55) {
  const N = L.length, Q = [[-0.5, 0], [-0.5, 0.55], [-dach / 2, 1], [dach / 2, 1], [0.5, 0.55], [0.5, 0]], B = av2K(b), R = L.map(([p, n], i) => {
    const a = L[Math.max(0, i - 1)][0], c = L[Math.min(N - 1, i + 1)][0], u = av2Ein(av2Kreuz(av2Minus(c, a), n)), w = B(i / (N - 1));
    return Q.map(([s, t]) => [0, 1, 2].map(k => p[k] + u[k] * s * w + n[k] * t * h));
  });
  const g = mbGitter(N - 1, 5, (i, j) => R[i][j]).toNonIndexed();
  g.userData.grad = 30;
  A.geoZu(m, g, seiten);
  for (const i of [0, N - 1]) av2Boden(A, m, R[i], av2Minus(R[i][0], R[i ? i - 1 : 1][0]), { seiten });
}
// Boden zu einem Ring P wie av2Boden, aber mit gleicher Normale ueberall (Blenden und Glaeser ohne sichtbare Faecher)
function av3Boden(A, m, P, n, { seiten = 2, uv } = {}) {
  const c = [0, 1, 2].map(k => P.reduce((s, p) => s + p[k], 0) / P.length), e = av2Ein(n), o = { p: [], n: [] };
  P.forEach((a, i) => {
    const q = P[(i + 1) % P.length], x = av2Kreuz(av2Minus(a, c), av2Minus(q, c)), s = x[0] * e[0] + x[1] * e[1] + x[2] * e[2] > 0;
    o.p.push(...c, ...(s ? a : q), ...(s ? q : a));
    o.n.push(...e, ...e, ...e);
  });
  A.geoZu(m, av2Geo(o, uv), seiten);
}
// Schacht wie av2Schacht, aber fuer beliebige Vielecke V: Kante in rand-Farbe (oder Liste [[Werkstoff, von, bis], ...] nach Eckpunkten), dahinter dunkel bis t, Gitter in der Tiefe tn. zu = false: Seite vom letzten zum ersten Punkt offen (Wagenmitte)
function av3Schacht(A, o, art, V, hin, { rand, dunkel, netz, t = 0.15, tn = 0.045, eng = 0.02, kante = 0.03, zu = true, wo, d = 0.035, seiten = 2 } = {}) {
  const I = o.raus(art, av3Teile(V), wo), nr = [0], W = [];
  V.forEach((p, i) => {
    if (!zu && i === V.length - 1) {
      W.push(p);
      return;
    }
    const c = V[(i + 1) % V.length], n = Math.max(1, Math.round(Math.hypot(c[0] - p[0], c[1] - p[1]) / d));
    for (let k = 0; k < n; k++) W.push([lerp(p[0], c[0], k / n), lerp(p[1], c[1], k / n)]);
    nr.push(W.length);
  });
  const P0 = o.F.auf(art, W).map(q => q[0]), c = [0, 1, 2].map(k => P0.reduce((s, p) => s + p[k], 0) / P0.length),
    ab = s => P0.map(p => p.map((v, k) => v + hin[k] * s + (c[k] - v) * (zu ? eng : 0))), P1 = ab(kante), P2 = ab(t), vor = hin.map(v => -v);
  for (const [m, a, b] of Array.isArray(rand) ? rand : [[rand, 0, zu ? V.length : V.length - 1]]) {
    const L = Array.from({ length: nr[b] - nr[a] + 1 }, (_, k) => (nr[a] + k) % P0.length);
    av2Wand(A, m, L.map(k => P0[k]), L.map(k => P1[k]), { zu: false, innen: c, seiten });
  }
  if (dunkel) {
    av2Wand(A, dunkel, P1, P2, { zu, seiten });
    av3Boden(A, dunkel, P2, vor, { seiten });
  }
  if (netz) av3Boden(A, netz, ab(tn), vor, { uv: av2Blickbild(art), seiten });
  return { I, P0, P1, P2 };
}
// Haut { p, n } aus fn(u, v) -> [x, y, z] mit gerechneten Normalen (zum Zuschneiden mit av2Teilen), um = Normalen umdrehen
const av3Haut = (fn, ni, nj, um = false) => {
  const e = 1e-3, G = mbLin(0, 1, ni).map(u => mbLin(0, 1, nj).map(v => {
    const n = av2Ein(av2Kreuz(av2Minus(fn(u, Math.min(1, v + e)), fn(u, Math.max(0, v - e))), av2Minus(fn(Math.min(1, u + e), v), fn(Math.max(0, u - e), v))));
    return [fn(u, v), um ? n.map(q => -q) : n];
  })), H = { p: [], n: [] }, tri = (a, b, c) => { for (const q of um ? [a, c, b] : [a, b, c]) {
    H.p.push(...q[0]);
    H.n.push(...q[1]);
  } };
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
    const a = G[i][j], b = G[i][j + 1], c = G[i + 1][j + 1], d = G[i + 1][j];
    tri(a, b, c);
    tri(a, c, d);
  }
  return H;
};
