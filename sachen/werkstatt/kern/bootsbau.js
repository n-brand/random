// Werkstatt – Bootsbau: Rumpfhaut, Zuege entlang der Laengslinien, Klampen, Sitze, Aussenborder und Strahler (bt2...), dazu die Quader der einfachen Boote (ship...).
// In den Bauplaenen gilt f = vorne (z = -f), Linien laengs sind Funktionen von f.
"use strict";

// Quader mit runden Kanten (Grundriss gerundet, oben gefast) fuer Aufbauten; Mitte unten bei (x, y, z)
function shipRBox(g, m, x, y, z, w, h, d, r = 1) {
  const sh = new THREE.Shape(), a = w / 2 - r, b = d / 2 - r;
  sh.moveTo(-a, -d / 2);
  sh.lineTo(a, -d / 2);
  sh.quadraticCurveTo(w / 2, -d / 2, w / 2, -b);
  sh.lineTo(w / 2, b);
  sh.quadraticCurveTo(w / 2, d / 2, a, d / 2);
  sh.lineTo(-a, d / 2);
  sh.quadraticCurveTo(-w / 2, d / 2, -w / 2, b);
  sh.lineTo(-w / 2, -b);
  sh.quadraticCurveTo(-w / 2, -d / 2, -a, -d / 2);
  const bv = Math.min(r * 0.5, h * 0.2), geo = new THREE.ExtrudeGeometry(sh, { depth: h - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv * 0.8,
    bevelSegments: 3, curveSegments: 6 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(x, y + bv, z);
  const o = new THREE.Mesh(geo, m);
  o.castShadow = true;
  o.receiveShadow = true;
  g.add(o);
  return o;
}
const shipMat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.2, ...o });
// ==== Bausatz bt2 (2026-12-27) ====
const bt2X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const bt2N = a => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const bt2Pot = (v, e) => Math.sign(v) * Math.abs(v) ** e;
const bt2S5 = v => {
  const t = clamp01(v);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
// Werkstoffe: Lack und Klarlack, sonstige mit Spiegelung der Landschaft, leuchtende (t = Staerke am Tag, n = nachts)
const bt2Phy = (c, o = {}, e = 0.8, name = "") => {
  const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.4, metalness: 0, envMap: mbUmgebung(), envMapIntensity: e, ...o });
  m.userData.env0 = e;
  m.userData.name = name;
  return m;
};
const bt2Std = (c, o = {}, e = 0.5, name = "") => {
  const m = mbMat(c, o, e, "aussen");
  m.userData.name = name;
  return m;
};
const bt2Glut = (c, t, n, o = {}, name = "glut") => {
  const m = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, emissive: c, emissiveIntensity: t, roughness: 0.35, ...o });
  m.userData.em = [t, n];
  m.userData.name = name;
  return m;
};
// licht(k) fuer eine Liste leuchtender Werkstoffe
const bt2Licht = L => {
  const V = L.map(m => m.userData.em.slice());
  return k => L.forEach((m, i) => {
    m.userData.em = [V[i][0] * k, V[i][1] * k];
    m.emissiveIntensity = V[i][0] * k;
  });
};
// Gitterflaeche, deren Aussenseite im Mittel nach r zeigt
function bt2Fl(ni, nj, fn, r) {
  const g = mbGitter(ni, nj, fn), N = g.attributes.normal.array;
  let s = 0;
  for (let i = 0; i < N.length; i += 3) s += N[i] * r[0] + N[i + 1] * r[1] + N[i + 2] * r[2];
  if (s < 0) bt2Wende(g);
  return g;
}
function bt2Wende(g) {
  const N = g.attributes.normal.array, I = g.index.array;
  for (let i = 0; i < N.length; i++) N[i] = -N[i];
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i];
    I[i] = I[i + 1];
    I[i + 1] = a;
  }
  return g;
}
const bt2Geo = (V, U, I) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(V, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
};
// Normalen zweier Punktreihen mitteln (Naht einer rundum geschlossenen Flaeche)
const bt2Naht = (N, a, b) => {
  const x = N[a * 3] + N[b * 3], y = N[a * 3 + 1] + N[b * 3 + 1], z = N[a * 3 + 2] + N[b * 3 + 2], l = Math.hypot(x, y, z) || 1;
  for (const k of [a, b]) {
    N[k * 3] = x / l;
    N[k * 3 + 1] = y / l;
    N[k * 3 + 2] = z / l;
  }
};
// Geschlossene Haut fn(u, a) -> [x, y, z, uv...] mit u laengs (0 .. 1, U = eigene Teilung) und a rundum (0 .. 2 Pi); die Aussenseite kommt aus dem Volumen. Die Enden laufen in einem Punkt zusammen oder liegen verdeckt
function bt2Haut(U, m, fn) {
  if (typeof U === "number") U = mbLin(0, 1, U);
  const n = U.length - 1, V = [], T = [], I = [], w = m + 1;
  let vol = 0;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const p = fn(U[i], (j % m) / m * Math.PI * 2);
    V.push(p[0], p[1], p[2]);
    T.push(p[3] ?? U[i], j === m ? 1 : p[4] ?? j / m);
  }
  let cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < V.length; i += 3) {
    cx += V[i];
    cy += V[i + 1];
    cz += V[i + 2];
  }
  const c = 3 / V.length;
  cx *= c;
  cy *= c;
  cz *= c;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const a = i * w + j, b = a + 1, k = a + w, d = k + 1;
    for (const [p, q, r] of [[a, d, b], [a, k, d]]) {
      const P = p * 3, Q = q * 3, R = r * 3, ax = V[P] - cx, ay = V[P + 1] - cy, az = V[P + 2] - cz, bx = V[Q] - cx, by = V[Q + 1] - cy, bz = V[Q + 2] - cz,
        ex = V[R] - cx, ey = V[R + 1] - cy, ez = V[R + 2] - cz;
      vol += ax * (by * ez - bz * ey) + ay * (bz * ex - bx * ez) + az * (bx * ey - by * ex);
      I.push(p, q, r);
    }
  }
  const g = bt2Geo(V, T, I);
  if (vol < 0) bt2Wende(g);
  const N = g.attributes.normal.array;
  for (let i = 0; i <= n; i++) bt2Naht(N, i * w, i * w + m);
  return g;
}
// Profil Q = [[seitlich, hoch], ...] (geschlossen) entlang der Punkte P ziehen. auf = Richtung "hoch" (oder Funktion der Nummer), zu = geschlossener Ring, weich = runder Querschnitt (sonst Kante an jeder Ecke), mass(i) = Faktoren [seitlich, hoch]
function bt2Zug(P, Q, { auf = [0, 1, 0], zu = false, weich = false, mass = null, deckel = true } = {}) {
  const n = P.length, m = Q.length, fl = q => q.reduce((s, a, j) => {
    const b = q[(j + 1) % q.length];
    return s + a[0] * b[1] - a[1] * b[0];
  }, 0);
  if (fl(Q) < 0) Q = Q.slice().reverse();
  const V = [], U = [], I = [], R = [], ab = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  let l = 0;
  for (let i = 0; i < n; i++) {
    const p = P[i], a = P[zu ? (i + n - 1) % n : Math.max(0, i - 1)], b = P[zu ? (i + 1) % n : Math.min(n - 1, i + 1)], T = bt2N([b[0] - a[0], b[1] - a[1], b[2] - a[2]]),
      s = bt2N(bt2X(T, typeof auf === "function" ? auf(i) : auf)), h = bt2X(s, T), [fa, fb] = mass ? mass(i) : [1, 1];
    if (i) l += ab(P[i - 1], p);
    const r = Q.map(([x, y]) => [p[0] + s[0] * x * fa + h[0] * y * fb, p[1] + s[1] * x * fa + h[1] * y * fb, p[2] + s[2] * x * fa + h[2] * y * fb]);
    r.l = l;
    R.push(r);
  }
  const w = weich ? m + 1 : 2 * m, N = zu ? n + 1 : n;
  for (let i = 0; i < N; i++) {
    const r = R[i % n], L = i === n ? l + ab(P[n - 1], P[0]) : r.l;
    if (weich) for (let j = 0; j <= m; j++) {
      V.push(...r[j % m]);
      U.push(L, j / m);
    } else for (let j = 0; j < m; j++) {
      V.push(...r[j], ...r[(j + 1) % m]);
      U.push(L, j / m, L, (j + 1) / m);
    }
  }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < m; j++) {
    const a = i * w + (weich ? j : 2 * j), b = a + 1, c = a + w, d = c + 1;
    I.push(a, d, b, a, c, d);
  }
  if (!zu && deckel) {
    const F = THREE.ShapeUtils.triangulateShape(Q.map(q => new THREE.Vector2(...q)), []);
    for (const [i, vorn] of [[0, true], [n - 1, false]]) {
      const o = V.length / 3;
      for (const p of R[i]) {
        V.push(...p);
        U.push(R[i].l, 0);
      }
      for (const [a, b, c] of F) {
        const pos = (Q[b][0] - Q[a][0]) * (Q[c][1] - Q[a][1]) - (Q[c][0] - Q[a][0]) * (Q[b][1] - Q[a][1]) > 0;
        pos === vorn ? I.push(o + a, o + b, o + c) : I.push(o + a, o + c, o + b);
      }
    }
  }
  const g = bt2Geo(V, U, I), G = g.attributes.normal.array;
  if (weich) for (let i = 0; i < N; i++) bt2Naht(G, i * w, i * w + m);
  if (zu) for (let j = 0; j < w; j++) bt2Naht(G, j, n * w + j);
  return g;
}
const bt2Kreis = (r, n = 8, h = r) => Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * Math.PI * 2), h * Math.sin(i / n * Math.PI * 2)]);
// Rechteck b x h mit runden Ecken (Radius r, n Teile je Ecke) als Profil
const bt2Eck = (b, h, r, n = 3) => [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].flatMap(([sx, sy, a0]) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (a0 + 90 * i / n) * Math.PI / 180;
  return [sx * (b / 2 - r) + r * Math.cos(a), sy * (h / 2 - r) + r * Math.sin(a)];
}));
// Rundstab von p nach q (r2 = Radius am Ende), gebogenes Rohr durch Punkte (n Abschnitte), weiche Kurve in gleichen Abstaenden
const bt2Quer = (p, q) => Math.abs(q[1] - p[1]) > 0.9 * Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) ? [0, 0, 1] : [0, 1, 0];
const bt2Stab = (p, q, r, seg = 8, r2 = r) => bt2Zug([p, q], bt2Kreis(1, seg), { auf: bt2Quer(p, q), weich: true, mass: i => i ? [r2, r2] : [r, r] });
const bt2Weg = (P, n, zu = false) => {
  const L = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p)), zu, "centripetal").getSpacedPoints(n).map(v => [v.x, v.y, v.z]);
  if (zu) L.pop();
  return L;
};
const bt2Rohr = (P, r, n = 20, seg = 8, o = {}) => bt2Zug(bt2Weg(P, n, o.zu), bt2Kreis(r, seg), { weich: true, ...o });
// Drehkoerper aus [Radius, Lage] von unten Mitte ueber aussen nach oben Mitte (Ringe gegen den Uhrzeiger); Knicke ueber 35 Grad bleiben scharf. achse "y" hoch, "z" nach hinten, "x" nach rechts
function bt2Dreh(P, seg = 20, achse = "y") {
  const n = P.length - 1, V = [], N = [], U = [], I = [], w = seg + 1, L = [];
  let l = 0;
  for (let i = 0; i < n; i++) {
    const r = P[i + 1][0] - P[i][0], a = P[i + 1][1] - P[i][1], q = Math.hypot(r, a) || 1;
    L.push([a / q, -r / q, q]);
  }
  const mi = (a, b) => {
    if (!a || !b || a[0] * b[0] + a[1] * b[1] < 0.82) return b || a;
    const l = Math.hypot(a[0] + b[0], a[1] + b[1]);
    return [(a[0] + b[0]) / l, (a[1] + b[1]) / l];
  }, zu = Math.hypot(P[0][0] - P[n][0], P[0][1] - P[n][1]) < 1e-6;
  for (let i = 0; i < n; i++) {
    const A = mi(i ? L[i - 1] : zu ? L[n - 1] : null, L[i]), e = i < n - 1 ? L[i + 1] : zu ? L[0] : null,
      B = e && L[i][0] * e[0] + L[i][1] * e[1] >= 0.82 ? mi(L[i], e) : L[i], o = V.length / 3;
    for (const [p, q, t] of [[P[i], A, l], [P[i + 1], B, l + L[i][2]]]) for (let j = 0; j <= seg; j++) {
      const c = Math.cos(j / seg * Math.PI * 2), s = Math.sin(j / seg * Math.PI * 2), x = p[0] * c, z = p[0] * s, y = p[1], nx = q[0] * c, ny = q[1], nz = q[0] * s;
      achse === "z" ? (V.push(x, -z, y), N.push(nx, -nz, ny)) : achse === "x" ? (V.push(y, -x, z), N.push(ny, -nx, nz)) : (V.push(x, y, z), N.push(nx, ny, nz));
      U.push(j / seg, t);
    }
    l += L[i][2];
    for (let j = 0; j < seg; j++) {
      const a = o + j, b = a + w;
      if (P[i + 1][0] > 1e-6) I.push(a, b, b + 1);
      if (P[i][0] > 1e-6) I.push(a, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(V, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}
// Quader mit Fase, Mitte im Ursprung (ohne erneutes Glaetten im Sammler)
const bt2Q = (w, h, d, b = 0.006) => {
  const g = mbQuader(w, h, d, b).clone();
  g.userData = { grad: 0 };
  return g;
};
// Punkt auf der Flaeche fn(u, v), um d nach aussen gehoben (r = Punkt -> grobe Richtung nach aussen); Leiste: Streifen der Breite w (in v) entlang der Werte U, Kanten knapp unter der Flaeche, Ruecken um d darueber
function bt2Auf(fn, u, v, d, r, e = 2e-3) {
  const p = fn(u, v), a = fn(u + e, v), b = fn(u - e, v), c = fn(u, v + e), q = fn(u, v - e);
  let n = bt2N(bt2X([a[0] - b[0], a[1] - b[1], a[2] - b[2]], [c[0] - q[0], c[1] - q[1], c[2] - q[2]]));
  if (n[0] * r[0] + n[1] * r[1] + n[2] * r[2] < 0) d = -d;
  return [p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d];
}
const bt2Leiste = (fn, U, v, w, d, r, spitz = 0) => {
  const n = U.length - 1, Q = [[-0.5, -0.0008], [-0.36, d], [0.36, d], [0.5, -0.0008]];
  return bt2Fl(n, 3, (i, j) => {
    const u = U[i], k = spitz ? Math.min(1, 0.02 + Math.min(i, n - i) / n / spitz) : 1;
    return bt2Auf(fn, u, (typeof v === "function" ? v(u) : v) + Q[j][0] * w * k, Q[j][1], r);
  }, r);
};
// Rechteck in der xy-Ebene (Blick von +z) mit Ausschnitt [u0, v0, u1, v1] aus einer Bildtafel
const bt2Tafel = (w, h, [a, b, c, d]) => {
  const g = new THREE.PlaneGeometry(w, h), U = g.attributes.uv;
  for (let i = 0; i < 4; i++) U.setXY(i, lerp(a, c, U.getX(i)), lerp(b, d, U.getY(i)));
  return g;
};
// Fledermaus als Umriss (Spannweite b), Mitte im Ursprung
const bt2Fleder = b => {
  const R = [[0, 0.075], [0.022, 0.082], [0.036, 0.15], [0.055, 0.085], [0.09, 0.06], [0.14, 0.075], [0.2, 0.13], [0.255, 0.165], [0.33, 0.155], [0.42, 0.11],
    [0.5, 0.03], [0.43, 0.045], [0.375, 0.02], [0.345, -0.045], [0.285, -0.015], [0.225, -0.035], [0.185, -0.095], [0.13, -0.06], [0.075, -0.08], [0.03, -0.13],
      [0, -0.185]];
  return [...R, ...R.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x * b, y * b]);
};
// Lederbild mit Ziernaht am Rand (v = 0): Polsterwangen
const bt2LederNaht = (garn = "#c9a14a") => canvasTex(256, 256, (c, w, h) => {
  const r = rng(41);
  c.fillStyle = "#fff";
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    const v = 205 + r() * 50;
    c.fillStyle = `rgba(${v},${v},${v},.35)`;
    c.fillRect(r() * w, r() * h, 2 + r() * 3, 1 + r() * 2);
  }
  c.fillStyle = "rgba(0,0,0,.72)";
  c.fillRect(0, h - 5, w, 5);
  for (const y of [h - 17, h - 27]) for (let x = 3; x < w; x += 16) {
    c.fillStyle = "rgba(0,0,0,.6)";
    c.fillRect(x - 1, y - 1, 12, 6);
    c.fillStyle = garn;
    c.fillRect(x, y, 10, 3.4);
  }
});
// Zeichenflaeche fuer Hoehenbilder: bleibt im Hauptspeicher, das Zuruecklesen fuer ofRelief wartet dann nicht auf die Grafikkarte (sonst ueber 100 ms)
const bt2Grau = N => {
  const c = document.createElement("canvas");
  c.width = c.height = N;
  return c.getContext("2d", { willReadFrequently: true });
};
// Rautensteppung (Kachel = 2 x 2 Rauten): Farbe mit Naehten und Relief
function bt2Raute(garn = "#c9a14a", N = 256) {
  const L = [], q = N / 2;
  for (let i = -2; i < 5; i++) L.push([i * q, 0, i * q + N, N], [i * q, 0, i * q - N, N]);
  const t = canvasTex(N, N, (c, w, h) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, w, h);
    c.lineWidth = 9;
    c.strokeStyle = "rgba(0,0,0,.35)";
    for (const [a, b, d, e] of L) {
      c.beginPath();
      c.moveTo(a, b);
      c.lineTo(d, e);
      c.stroke();
    }
    c.setLineDash([9, 5.142]);
    c.lineWidth = 3;
    c.strokeStyle = garn;
    for (const [a, b, d, e] of L) {
      c.beginPath();
      c.moveTo(a, b);
      c.lineTo(d, e);
      c.stroke();
    }
  });
  const d = bt2Grau(N);
  d.fillStyle = "#fff";
  d.fillRect(0, 0, N, N);
  d.filter = `blur(${N / 28}px)`;
  d.strokeStyle = "#000";
  d.lineWidth = N / 14;
  for (const [a, b, x, y] of L) {
    d.beginPath();
    d.moveTo(a, b);
    d.lineTo(x, y);
    d.stroke();
  }
  d.filter = "none";
  const n = ofTextur(ofRelief(d, N, N, 3)[0], [1, 1], false);
  return { map: t, normalMap: n };
}
const bt2UV = (g, a, b = 1) => {
  const U = g.attributes.uv.array;
  for (let i = 0; i < U.length; i += 2) {
    U[i] *= a;
    U[i + 1] *= b;
  }
  return g;
};
const bt2Uv = (x, y, w, h, W = 1024, H = 512) => [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H];   // Ausschnitt einer Bildtafel in Bildpunkten
// ---- Gemeinsame Bauteile ----
// Polster als geschlossener Koerper laengs einer Kurve. T = [[t, z, y, halbe Breite, Dicke, Wulst], ...] (t = Weg in m), vordere Flaeche auf der Kurve, Wulst = Seitenwangen; q = Anteil der Mittelbahn.
// Rueckgabe { mitte, seiten: [rechts, links], schale, keder: [rechts, links] }: Mittelbahn mit Steppung (Kachel 0,16 m), Wangen mit Ziernaht am Rand (v = 0), Rueckseite, Kedernaht zwischen Wange und Rueckseite
function bt2Polster(T, { n = 12, q = 0.56, kx = 5, ky = 2.6, r0 = 0.05, r1 = 0.05, m = [6, 5, 5], kachel = 0.16 } = {}) {
  const K = [1, 2, 3, 4, 5].map(i => mbSanft(T.map(z => [z[0], z[i]]))), t0 = T[0][0], t1 = T[T.length - 1][0],
    ho = v => Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, v)) ** 2)), E = [0, 0.05, 0.2, 0.5],
      N = [...E.map(e => t0 + r0 * e), ...mbLin(t0 + r0, t1 - r1, n), ...E.slice().reverse().map(e => t1 - r1 * e)];
  const p = (t, a) => {
    const e = 1e-3, z = K[0](t), y = K[1](t), d = bt2N([0, K[1](Math.min(t1, t + e)) - K[1](Math.max(t0, t - e)), K[0](Math.min(t1, t + e)) - K[0](Math.max(t0, t - e))]),
      s = Math.min(ho((t - t0) / r0), ho((t1 - t) / r1)), c = Math.cos(a), si = Math.sin(a), w = Math.max(0.004, K[2](t) - 0.8 * (t - t0 < r0 ? r0 : r1) * (1 - s)),
        D = K[3](t), g = bt2Pot(si, 2 / ky), k = Math.abs(bt2Pot(c, 2 / kx)), o = D / 2 * (g * s - 1) + (si > 0 ? K[4](t) * sst(q - 0.06, q + 0.26, k) * g * s : 0);
    return [w * bt2Pot(c, 2 / kx), y + d[2] * o, z - d[1] * o];
  };
  const aq = v => Math.acos(bt2Pot(v, kx / 2)), A = aq(q), u = -0.4, P = Math.PI, G = (k, fa, r, uv) => bt2Fl(N.length - 1, k, (i, j) => {
    const t = N[i], x = p(t, fa(j / k));
    return [...x, ...uv(t, j / k, x)];
  }, r), dz = K[0](t1) - K[0](t0), dy = K[1](t1) - K[1](t0), nv = bt2N([0, dz, -dy]);
  return { keder: [u, -P - u].map(a => bt2Zug(N.slice(1, -1).map(t => p(t, a)), bt2Kreis(0.0042, 5), { weich: true, auf: [0.3, 0.6, 0.7] })),
    mitte: G(m[0], v => aq(q * (1 - 2 * v)), nv, (t, v, x) => [t / kachel, x[0] / kachel]), schale: G(m[2], v => lerp(u, -P - u, v), nv.map(v => -v), (t, v) => [t, v]),
    seiten: [1, -1].map(s => G(m[1], v => s > 0 ? lerp(A, u, v) : lerp(P - A, P - u, v), [s * 0.9, nv[1], nv[2]], (t, v) => [t / 0.11, 0.004 + v * 0.9])) };
}
// Sportsitz (Boden auf y 0, Huefte bei z 0,09): W = { bahn, wange, schale, metall, keder (wenn vorhanden) }
function bt2Sitz(S, W, x, y, z, { fuss = true, P = null } = {}) {
  P = P || bt2SitzTeile();
  for (const q of P) {
    S.put(W.bahn, q.mitte, x, y, z);
    for (const s of q.seiten) S.put(W.wange, s, x, y, z);
    S.put(W.schale, q.schale, x, y, z);
    if (W.keder) for (const k of q.keder) S.put(W.keder, k, x, y, z);
  }
  if (fuss) {
    S.put(W.metall, bt2Dreh([[0, 0], [0.17, 0], [0.165, 0.012], [0.07, 0.03], [0.045, 0.06], [0.045, 0.29], [0.12, 0.33], [0, 0.33]], 18), x, y, z - 0.03);
    for (const s of [-1, 1]) S.put(W.metall, bt2Q(0.028, 0.022, 0.4, 0.004), x + s * 0.13, y + 0.328, z - 0.03);
  }
}
const bt2SitzTeile = () => [bt2Polster([[0, -0.3, 0.425, 0.24, 0.1, 0.025], [0.15, -0.155, 0.455, 0.25, 0.12, 0.05], [0.33, 0.03, 0.44, 0.262, 0.11, 0.07],
  [0.5, 0.2, 0.42, 0.25, 0.1, 0.06]], { n: 9 }),
    bt2Polster([[0, 0.175, 0.4, 0.225, 0.08, 0.04], [0.18, 0.225, 0.572, 0.248, 0.1, 0.08], [0.42, 0.28, 0.806, 0.272, 0.1, 0.085],
      [0.6, 0.33, 0.978, 0.235, 0.085, 0.05], [0.7, 0.352, 1.075, 0.158, 0.078, 0.02], [0.86, 0.378, 1.232, 0.132, 0.085, 0.012]], { n: 13, r0: 0.03 })];
// Propellerblatt (Achse z, Fluegel nach +y ... rundum ueber rz): R Radius, r0 Nabe, b groesste Sehne, steig Steigung, sichel Pfeilung in rad, neig Neigung nach hinten, voll = Ort der groessten Breite (0 .. 1)
function bt2Blatt({ R, r0, b, steig, sichel = 0.3, neig = 0, dick = 0.012, voll = 0.55, wurzel = 0.55, n = 10, m = 12, k = 2.2 }) {
  const U = [...mbLin(0, 0.86, n - 3), 0.94, 0.985, 1];
  return bt2Haut(U, m, (q, a) => {
    const r = lerp(r0, R, q), ph = Math.atan2(steig, 2 * Math.PI * r),
      c = b * (q < voll ? lerp(wurzel, 1, Math.sin(q / voll * Math.PI / 2)) : Math.max(0, 1 - ((q - voll) / (1 - voll)) ** k) ** (1 / k)), s = -Math.cos(a),
        th = Math.PI / 2 - sichel * q ** 1.6 + s * c * Math.cos(ph) / (2 * r), d = dick * (1 - 0.78 * q) / 2 * Math.sin(a), ct = Math.cos(th), st = Math.sin(th);
    return [r * ct + st * Math.sin(ph) * d, r * st - ct * Math.sin(ph) * d, s * c * Math.sin(ph) / 2 + Math.cos(ph) * d + neig * q];
  });
}
// Klampe laengs z, Fuss auf y
function bt2Klampe(S, m, x, y, z, ry = 0, l = 0.2) {
  S.put(m, bt2Zug(mbLin(-1, 1, 8).map(t => [0, 0.036 + 0.012 * t * t, t * l / 2]), bt2Eck(0.022, 0.017, 0.007, 2), { weich: true, mass: i => {
    const t = 1 - 0.55 * Math.abs(i / 4 - 1) ** 2;
    return [t, t];
  } }), x, y, z, 0, ry);
  for (const s of [-1, 1]) S.put(m, bt2Dreh([[0.02, 0], [0.012, 0.012], [0.01, 0.036]], 10), x + Math.sin(ry) * s * l * 0.2, y, z + Math.cos(ry) * s * l * 0.2);
  S.put(m, bt2Q(0.036, 0.005, l * 0.68, 0.002), x, y + 0.0025, z, 0, ry);
}
// Aussenborder: Lenkachse bei x 0, z 0, hinten = +z, Hoehen ab Wasserlinie (Kavitationsplatte -0,30, Propellerachse -0,49). W = { lack, matt, zier, metall }, streif = Zierbaender ja/nein. Rueckgabe { prop: [y, z] }
function* bt2Motor(S, W, { L = 1, streif = true } = {}) {
  const haube = (v, a) => {
    const c = Math.cos(a), s = Math.sin(a), wd = 0.52;
    let y, k;
    if (v < 0) {
      y = 0;
      k = 0.88;
    } else if (v < wd) {
      const q = v / wd;
      y = 0.3 * q;
      k = 0.955 + 0.045 * Math.sin(q * Math.PI / 2);
    } else {
      const p = (v - wd) / (1 - wd) * Math.PI / 2;
      y = 0.3 + 0.265 * Math.sin(p) ** 0.86;
      k = Math.max(0, Math.cos(p)) ** 0.66;
    }
    const z = (c > 0 ? 0.47 : 0.33) * L * bt2Pot(c, 0.74) * k, t = clamp01(z / 0.47 / L);
    return [0.212 * (1 - 0.26 * t * t) * bt2Pot(s, 0.72) * k, 0.5 + y * (1 - 0.24 * t ** 1.6 - 0.05 * clamp01(-z / 0.33 / L)), z + 0.13 * L];
  };
  const um = p => [p[0], 0.1, p[2] - 0.13 * L];
  S.put(W.lack, bt2Haut([-0.01, 0, 0.12, 0.28, 0.42, 0.52, 0.57, 0.62, 0.67, 0.72, 0.77, 0.82, 0.87, 0.92, 0.97, 1], 36, haube));
  // Unterschale der Haube, Dichtfuge und Schulter zum Schaft
  S.put(W.matt, bt2Haut([-0.01, 0, 0.12, 0.4, 0.7, 0.9, 1], 32, (u, a) => {
    const c = Math.cos(a), s = Math.sin(a), k = u < 0 ? 0 : lerp(0.56, 0.945, bt2S5(u * 1.15)) * (u > 0.95 ? 0.975 : 1),
      z = (c > 0 ? 0.47 : 0.33) * L * bt2Pot(c, 0.74) * k, t = clamp01(z / 0.47 / L);
    return [0.212 * (1 - 0.26 * t * t) * bt2Pot(s, 0.72) * k, lerp(0.29, 0.498, Math.max(0, u)), z + 0.13 * L];
  }));
  if (streif) for (const [v, w, d] of [[0.452, 0.052, 0.0042], [0.385, 0.014, 0.0036]]) {
    const n = 48, Q = [[-0.5, -0.0008], [-0.36, d], [0.36, d], [0.5, -0.0008]];
    S.put(W.zier, bt2Haut(mbLin(0, 3, 3), n, (u, a) => {
      const h = haube(v, a);
      return bt2Auf((x, y) => haube(y, x), a, v + Q[u][0] * w, Q[u][1], um(h));
    }));
    yield;
  }
  yield;
  // Lufteinlass hinten oben, Griffmulde, Verschluss
  for (let i = 0; i < 5; i++) {
    const v = 0.6 + i * 0.045, h = haube(v, 0), b = 0.15 * (1 - i * 0.09);
    S.put(W.matt, bt2Q(b, 0.011, 0.03, 0.003), 0, h[1], h[2] - 0.004, 0.35 + i * 0.1);
  }
  S.put(W.metall, bt2Q(0.07, 0.03, 0.012, 0.004), 0, 0.485, haube(0, Math.PI)[2] - 0.004);
  S.put(W.metall, bt2Q(0.05, 0.026, 0.012, 0.004), 0, 0.487, haube(0, 0)[2] + 0.003);
  // Schaft als schlanke Saeule, Spritzplatte, Kavitationsplatte, Getriebegehaeuse mit Finne
  const saeule = (T, m = 24, sp = 0.62) => {
    const K = [1, 2, 3, 4].map(i => mbSanft(T.map(q => [-q[0], q[i]])));
    return bt2Haut(mbLin(-T[0][0], -T[T.length - 1][0], 14), m, (t, a) => {
      const c = Math.cos(a), z = c > 0 ? K[2](t) * c : K[1](t) * c, q = c > 0 ? 1 - sp * c ** 1.5 : 1;
      return [K[3](t) * Math.sin(a) * q, -t, K[0](t) + z];
    });
  };
  S.put(W.lack, saeule([[0.33, 0.1, 0.25, 0.27, 0.125], [0.2, 0.09, 0.17, 0.2, 0.09], [0, 0.09, 0.14, 0.17, 0.072], [-0.2, 0.1, 0.135, 0.17, 0.062],
    [-0.31, 0.11, 0.14, 0.18, 0.055]]));
  S.put(W.lack, saeule([[-0.3, 0.12, 0.15, 0.17, 0.05], [-0.38, 0.12, 0.13, 0.15, 0.04], [-0.47, 0.11, 0.14, 0.14, 0.036]], 20));
  yield;
  const platte = (y, zv, zh, b, d) => S.put(W.matt,
    bt2Zug([[0, y - d / 2, 0], [0, y + d / 2, 0]], [[-0.35, zv], [0.35, zv], [0.8, zv + 0.08], [1, zv + 0.2], [0.94, zh - 0.05], [0.62, zh], [-0.62, zh],
      [-0.94, zh - 0.05], [-1, zv + 0.2], [-0.8, zv + 0.08]].map(([x, z]) => [x * b, z]), { auf: [0, 0, 1] }));
  platte(-0.12, -0.07, 0.36, 0.1, 0.01);
  platte(-0.3, -0.06, 0.42, 0.135, 0.013);
  S.put(W.lack, bt2Dreh([[0, -0.21], [0.02, -0.2], [0.043, -0.165], [0.058, -0.11], [0.064, -0.03], [0.062, 0.08], [0.056, 0.17], [0.052, 0.21], [0.045, 0.212],
    [0, 0.212]], 20, "z"), 0, -0.49, 0.11);
  S.put(W.lack, bt2Haut(mbLin(0, 1, 5), 12, (u, a) => {
    const c = Math.cos(a), l = lerp(0.15, 0.07, u ** 1.4);
    return [0.012 * (1 - 0.6 * u) * Math.sin(a) * (c > 0 ? 1 - 0.7 * c : 1), -0.53 - 0.2 * Math.sin(u * Math.PI / 2), 0.1 + 0.085 * u + l * c];
  }));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) S.put(W.matt, bt2Q(0.004, 0.008, 0.05, 0.001), s * 0.0385, -0.4 - i * 0.017, 0.03, 0, s * 0.12);
  return { prop: [-0.49, 0.375] };
}
// Propeller des Aussenborders: drei Blaetter, dreh = 1 rechts-, -1 linksdrehend
function bt2Schraube(S, m, R, dreh = 1, N = 3) {
  let b = bt2Blatt({ R, r0: 0.05, b: R * 1.02, steig: R * 2.5, sichel: 0.34, neig: 0.03, dick: 0.013 });
  if (dreh < 0) b = S.spiegel(b);
  for (let i = 0; i < N; i++) S.put(m, b, 0, 0, 0.005, 0, 0, i / N * Math.PI * 2);
  S.put(m, bt2Dreh([[0, -0.052], [0.05, -0.052], [0.053, -0.04], [0.052, 0.05], [0.044, 0.062], [0.03, 0.055], [0, 0.055]], 18, "z"));
  S.put(m, bt2Dreh([[0, 0.05], [0.02, 0.05], [0.018, 0.082], [0, 0.088]], 12, "z"));
}
// Halterung am Spiegel (bleibt stehen, wenn der Motor lenkt): Spiegel bei z = zs, Lenkachse bei z = 0
function bt2Halter(S, W, x, zs, z, y = 0.3) {
  for (const s of [-1, 1]) S.put(W.matt, bt2Zug([[x + s * 0.088 - 0.011, 0, z], [x + s * 0.088 + 0.011, 0, z]],
    [[zs - 0.03, y + 0.05], [zs + 0.05, y + 0.06], [-0.02, y + 0.03], [-0.02, y - 0.04], [zs + 0.05, y - 0.32], [zs + 0.002, y - 0.4], [zs + 0.002, y + 0.012],
      [zs - 0.03, y + 0.012]].map(([a, b]) => [a, b]), { auf: [0, 1, 0] }));
  S.put(W.metall, bt2Stab([x - 0.125, y + 0.025, z - 0.025], [x + 0.125, y + 0.025, z - 0.025], 0.02, 12));
  for (const s of [-1, 1]) S.put(W.metall, bt2Stab([x + s * 0.05, y - 0.3, z + zs + 0.05], [x + s * 0.045, y - 0.1, z - 0.02], 0.014, 10));
}
// Matte: ebenes Vieleck P = [[x, z], ...] auf Hoehe y, Dicke d, Bild in Metern (kachel)
function bt2Matte(S, m, P, y, d, kachel = 0.24) {
  S.put(m, bt2Zug([[0, y, 0], [0, y + d, 0]], P, { auf: [0, 0, 1], deckel: false }));
  const F = THREE.ShapeUtils.triangulateShape(P.map(q => new THREE.Vector2(...q)), []), V = [], U = [], I = [];
  for (const [x, z] of P) {
    V.push(x, y + d, z);
    U.push(x / kachel, z / kachel);
  }
  for (const [a, b, c] of F) (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[c][0] - P[a][0]) * (P[b][1] - P[a][1]) < 0 ? I.push(a, b, c) : I.push(a, c, b);
  S.put(m, bt2Geo(V, U, I));
}
const bt2AnB = (S, m, geo, p, n) => S.beide(m, kb2Achse(geo, p, [p[0] + n[0], p[1] + n[1], p[2] + n[2]]));
// Scheinwerfer mit Kuehlrippen, Blick nach -z, Mitte im Ursprung
function bt2Strahler(S, W, x, y, z, r, rx = 0, ry = 0) {
  S.put(W.matt, bt2Dreh([[0, -r * 0.5], [r * 0.9, -r * 0.5], [r, -r * 0.35], [r, r * 0.25], [r * 0.82, r * 0.32], [r * 0.82, r * 0.42], [r * 0.95, r * 0.46],
    [r * 0.95, r * 0.58], [r * 0.72, r * 0.64], [r * 0.72, r * 0.74], [r * 0.82, r * 0.78], [r * 0.8, r * 0.9], [r * 0.4, r * 1.1], [0, r * 1.1]], 22, "z"), x, y, z, rx,
      ry);
  S.put(W.metall, bt2Dreh([[r * 0.86, -r * 0.6], [r * 1.02, -r * 0.6], [r * 1.02, -r * 0.42], [r * 0.86, -r * 0.42], [r * 0.86, -r * 0.6]], 22, "z"), x, y, z, rx, ry);
  S.put(W.weiss, bt2Dreh([[0, -r * 0.57], [r * 0.5, -r * 0.55], [r * 0.86, -r * 0.48], [r * 0.86, -r * 0.44], [0, -r * 0.44]], 22, "z"), x, y, z, rx, ry);
}
// Seekarte: Kueste, Tiefenlinien, Kurs und Radarstrahl
function bt2Karte(c, x, y, w, h, seed = 9) {
  const r = rng(seed);
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.translate(x, y);
  c.fillStyle = "#06202e";
  c.fillRect(0, 0, w, h);
  for (let k = 0; k < 3; k++) {
    c.fillStyle = ["#0a2f40", "#123f4c", "#6b5a34"][k];
    c.beginPath();
    c.moveTo(w, 0);
    for (let i = 0; i <= 14; i++) c.lineTo(w * (0.52 + k * 0.1 + 0.09 * Math.sin(i * 1.3 + k * 0.4) + r() * 0.03), h * i / 14);
    c.lineTo(w, h);
    c.fill();
  }
  c.strokeStyle = "rgba(120,200,220,.25)";
  c.lineWidth = 1;
  for (let i = 1; i < 8; i++) {
    c.beginPath();
    c.moveTo(w * i / 8, 0);
    c.lineTo(w * i / 8, h);
    c.moveTo(0, h * i / 6);
    c.lineTo(w, h * i / 6);
    c.stroke();
  }
  c.strokeStyle = "#ff9d3c";
  c.lineWidth = 3;
  c.setLineDash([12, 7]);
  c.beginPath();
  c.moveTo(w * 0.24, h * 0.95);
  c.quadraticCurveTo(w * 0.3, h * 0.5, w * 0.48, h * 0.18);
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = "#fff";
  c.beginPath();
  c.moveTo(w * 0.27, h * 0.6);
  c.lineTo(w * 0.247, h * 0.7);
  c.lineTo(w * 0.293, h * 0.7);
  c.fill();
  c.strokeStyle = "rgba(90,255,170,.7)";
  c.lineWidth = 1.5;
  for (const q of [0.12, 0.24]) {
    c.beginPath();
    c.arc(w * 0.27, h * 0.65, w * q, 0, 7);
    c.stroke();
  }
  c.fillStyle = "rgba(4,12,18,.8)";
  c.fillRect(0, 0, w, h * 0.12);
  c.fillStyle = "#cfe8f0";
  c.font = `600 ${h * 0.075}px 'Segoe UI', Arial, sans-serif`;
  c.textBaseline = "middle";
  c.fillText("GOTHAM BAY   40°41' N   74°02' W", w * 0.03, h * 0.065);
  c.restore();
}
