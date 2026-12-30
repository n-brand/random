// Werkstatt – Bausatz fuer glatte Karosserien: Kurven, Spiegelung und Grundkoerper (mb...), dazu Autos aus einer einzigen Spline-Flaeche (kb2...).
// Laedt erst mit dem ersten feinen Fahrzeug (FEIN in liste.js). Gleiche Namen wie im Batverse, hier nur das, was die Fahrzeuge der Liste brauchen.
// Koordinaten: x rechts, y hoch, vorne = -z. In den Bauplaenen heisst f = vorne (z = -f).
"use strict";

// ---------- Kurven ----------
// Kubischer B-Spline mit festen Enden (n Punkte, Parameter u 0 .. n - 3): schreibt die 4 Gewichte nach N, Rueckgabe = erster beteiligter Punkt.
// Flaechen daraus sind kruemmungsstetig (keine Kanten in den Spiegelungen).
function mbBasis(u, n, N) {
  const k = Math.max(0, Math.min(n - 4, Math.floor(u))), e = n - 3;
  N[0] = 1;
  for (let j = 1; j <= 3; j++) {
    let sv = 0;
    for (let r = 0; r < j; r++) { const R = Math.min(e, k + r + 1) - u, L = u - Math.max(0, k + 1 - j + r), t = N[r] / (R + L); N[r] = sv + R * t; sv = L * t; }
    N[j] = sv;
  }
  return k;
}
// Natuerlicher kubischer Spline durch Stuetzpunkte [[x, y] ...] (x steigend oder fallend)
function mbKurve(T) {
  const P = T.slice().sort((a, b) => a[0] - b[0]), n = P.length, h = [], a = [], c = new Array(n).fill(0), l = [1], mu = [0], z = [0], b = [], d = [];
  for (let i = 0; i < n - 1; i++) h[i] = P[i + 1][0] - P[i][0];
  for (let i = 1; i < n - 1; i++) {
    a[i] = 3 * ((P[i + 1][1] - P[i][1]) / h[i] - (P[i][1] - P[i - 1][1]) / h[i - 1]);
    l[i] = 2 * (P[i + 1][0] - P[i - 1][0]) - h[i - 1] * mu[i - 1]; mu[i] = h[i] / l[i]; z[i] = (a[i] - h[i - 1] * z[i - 1]) / l[i];
  }
  for (let i = n - 2; i >= 0; i--) {
    c[i] = (z[i] || 0) - (mu[i] || 0) * c[i + 1]; b[i] = (P[i + 1][1] - P[i][1]) / h[i] - h[i] * (c[i + 1] + 2 * c[i]) / 3;
    d[i] = (c[i + 1] - c[i]) / (3 * h[i]);
  }
  return x => {
    let i = 0; while (i < n - 2 && x > P[i + 1][0]) i++;
    const t = Math.max(P[0][0], Math.min(P[n - 1][0], x)) - P[i][0];
    return P[i][1] + t * (b[i] + t * (c[i] + t * d[i]));
  };
}
// Weiche Kurve ohne Ueberschwingen durch [[x, y] ...] mit steigendem x (monotone kubische Hermite-Stuecke)
function mbSanft(P) {
  const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d[i] = (P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]); m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    const a = P[i][0] - P[i - 1][0], b = P[i + 1][0] - P[i][0];
    m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (a + b) / ((2 * b + a) / d[i - 1] + (b + 2 * a) / d[i]);
  }
  return x => {
    let i = 0; while (i < n - 2 && x > P[i + 1][0]) i++;
    const h = P[i + 1][0] - P[i][0], t = Math.max(0, Math.min(1, (x - P[i][0]) / h)), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * P[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}
// Nullstelle einer monotonen Funktion durch Halbieren
const mbNull = (fn, a, b, k = 20) => {
  const sa = Math.sign(fn(a)) || 1; for (let i = 0; i < k; i++) { const m = (a + b) / 2; if (Math.sign(fn(m)) === sa) a = m; else b = m; }
  return (a + b) / 2;
};
// n + 1 Werte gleichmaessig von a bis b
const mbLin = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

// ---------- Spiegelung ----------
// Kleine gemalte Umgebung fuer Lack, Chrom und Glas: ohne sie wirkt Metall stumpf. "aussen" = Himmel, Wolken, Waldrand, Kies; "studio" = neutrales Licht von oben mit hellen Flaechen,
// faerbt Metall nicht blau. Je Art einmal gebaut, dann fuer alle
const MB_ENV = {};
function mbUmgebung(art = "aussen") {
  if (MB_ENV[art]) return MB_ENV[art]; const W = 512, H = 256, r = rng(77);
  const studio = g => {
    const v = g.createLinearGradient(0, 0, 0, H);
    for (const [k, farbe] of [[0, "#d9d8d4"], [0.3, "#9a9b9c"], [0.5, "#5d5f61"], [0.56, "#4a4947"], [1, "#262524"]]) v.addColorStop(k, farbe);
    g.fillStyle = v; g.fillRect(0, 0, W, H); g.filter = "blur(4px)";
    for (const [x, y, w, h, a] of [[40, 34, 96, 46, 1], [196, 26, 60, 60, 0.95], [318, 38, 110, 40, 1], [462, 30, 40, 64, 0.9], [120, 96, 36, 22, 0.7], [270, 100, 44, 16, 0.6], [410, 98, 30, 22, 0.7]]) {
      g.fillStyle = `rgba(255,253,248,${a})`; g.fillRect(x, y, w, h);
    }
    g.filter = "none";
  };
  const t = canvasTex(W, H, art === "studio" ? studio : g => {
    let v = g.createLinearGradient(0, 0, 0, H / 2); v.addColorStop(0, "#2f67a8"); v.addColorStop(0.5, "#79b0df");
    v.addColorStop(0.86, "#d9e9f6"); v.addColorStop(1, "#fbf6ea"); g.fillStyle = v; g.fillRect(0, 0, W, H / 2 + 1);
    g.filter = "blur(5px)";
    for (let i = 0; i < 22; i++) {
      g.fillStyle = "rgba(255,255,255," + (0.25 + r() * 0.5) + ")"; g.beginPath();
      g.ellipse(r() * W, 30 + r() * 65, 20 + r() * 55, 3 + r() * 8, 0, 0, 7); g.fill();
    }
    g.filter = "none"; v = g.createLinearGradient(0, H / 2, 0, H); v.addColorStop(0, "#2a3823"); v.addColorStop(0.12, "#4a5a36");
    v.addColorStop(0.4, "#8b8268"); v.addColorStop(1, "#6b6350"); g.fillStyle = v; g.fillRect(0, H / 2, W, H / 2);
    // Waldrand, weich (Zacken saehe man im Lack)
    g.filter = "blur(2px)"; g.fillStyle = "#24351f"; g.beginPath(); g.moveTo(0, H / 2 + 3);
    for (let x = 0; x <= W; x += 4) g.lineTo(x, H / 2 - 5 - 2.5 * Math.sin(x * 0.0491) - 1.5 * Math.sin(x * 0.1473 + 1));
    g.lineTo(W, H / 2 + 3); g.fill(); g.filter = "none";
  });
  t.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(renderer);
  MB_ENV[art] = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose(); return MB_ENV[art];
}

// ---------- Grundkoerper ----------
const mbY = new THREE.Vector3(0, 1, 0);
// Normalen ohne Laenge (duenne Lippen, an denen sich Ober- und Unterseite aufheben) werden zu weissen Flecken: dort gilt die Richtung der Flaeche.
// Mit Index bekommen die betroffenen Ecken eigene Punkte, die andere Seite behaelt ihre
function mbNormalenHeil(o) {
  const I = o.index, A = o.attributes, N = A.normal.array, P = A.position.array, leer = i => !(N[i * 3] ** 2 + N[i * 3 + 1] ** 2 + N[i * 3 + 2] ** 2 > 1e-6),
    n = N.length / 3;
  let i = 0; while (i < n && !leer(i)) i++; if (i === n) return o;
  const F = (a, b, c) => {
    const q = (k, j) => P[k * 3 + j] - P[a * 3 + j], x = q(b, 1) * q(c, 2) - q(b, 2) * q(c, 1), y = q(b, 2) * q(c, 0) - q(b, 0) * q(c, 2),
      z = q(b, 0) * q(c, 1) - q(b, 1) * q(c, 0), l = Math.hypot(x, y, z);
    return l > 1e-12 ? [x / l, y / l, z / l] : [0, 1, 0];
  };
  if (!I) { for (; i < n; i++) if (leer(i)) { const t = i - i % 3; N.set(F(t, t + 1, t + 2), i * 3); } return o; }
  const L = Array.from(I.array), dazu = [], nor = [];
  for (let t = 0; t < L.length; t += 3) {
    const T = [L[t], L[t + 1], L[t + 2]]; if (!T.some(leer)) continue; const f = F(...T);
    T.forEach((k, j) => { if (leer(k)) { L[t + j] = n + dazu.length; dazu.push(k); nor.push(...f); } });
  }
  for (const k in A) {
    const a = A[k], w = a.itemSize, z = new a.array.constructor((n + dazu.length) * w);
    z.set(a.array);
    dazu.forEach((q, j) => { for (let c = 0; c < w; c++) z[(n + j) * w + c] = k === "normal" ? nor[j * 3 + c] : a.array[q * w + c]; });
    o.setAttribute(k, new THREE.BufferAttribute(z, w, a.normalized));
  }
  o.setIndex(L); return o;
}
// Konvexer Koerper aus ebenen Flaechen (je 3 und mehr Punkte [x, y, z] der Reihe nach); die Aussenseite wird vom Schwerpunkt aus bestimmt
function mbVielflach(flaechen, mitte) {
  if (!mitte) {
    let n = 0; mitte = [0, 0, 0]; for (const F of flaechen) for (const p of F) { n++; for (let k = 0; k < 3; k++) mitte[k] += p[k]; }
    mitte = mitte.map(v => v / n);
  }
  const pos = [];
  for (const F of flaechen) {
    const [a, b] = F, c = F[2], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const aus = (uy * vz - uz * vy) * (a[0] - mitte[0]) + (uz * vx - ux * vz) * (a[1] - mitte[1]) + (ux * vy - uy * vx) * (a[2] - mitte[2]) >= 0;
    for (let i = 1; i < F.length - 1; i++) aus ? pos.push(...a, ...F[i], ...F[i + 1]) : pos.push(...a, ...F[i + 1], ...F[i]);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals(); return geo;
}
// Quader mit gefasten Kanten (b = Fase): die Kanten fangen Licht, wirkt aus Metall statt aus Pappe. Gleiche Groessen werden nur einmal gerechnet
const MB_Q = new Map();
function mbQuader(w, h, d, b = 0.012) {
  const key = [w, h, d, b].map(v => v.toFixed(4)).join(); let g = MB_Q.get(key); if (g) return g;
  b = Math.min(b, w * 0.45, h * 0.45, d * 0.45); const H = [w / 2, h / 2, d / 2], F = [];
  const p = (ax, s, u, v) => { const a1 = (ax + 1) % 3, a2 = (ax + 2) % 3, q = [0, 0, 0]; q[ax] = s * H[ax]; q[a1] = u * (H[a1] - b); q[a2] = v * (H[a2] - b); return q; };
  // Kante zwischen den Seiten ax/s und a1/t
  for (let ax = 0; ax < 3; ax++)
    for (const s of [-1, 1]) {
      F.push([p(ax, s, -1, -1), p(ax, s, 1, -1), p(ax, s, 1, 1), p(ax, s, -1, 1)]);
      const a1 = (ax + 1) % 3; for (const t of [-1, 1]) F.push([p(ax, s, t, -1), p(ax, s, t, 1), p(a1, t, 1, s), p(a1, t, -1, s)]);
    }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) F.push([p(0, x, y, z), p(1, y, z, x), p(2, z, x, y)]);
  g = mbVielflach(F, [0, 0, 0]); MB_Q.set(key, g); return g;
}
// Profil in (vorne, hoch) quer ueber x0 .. x1, mit Fase und Durchbruechen
function mbPrisma(pts, x0, x1, b = 0.012, loecher = []) {
  const sh = new THREE.Shape(); pts.forEach(([f, y], i) => i ? sh.lineTo(f, y) : sh.moveTo(f, y));
  for (const L of loecher) { const q = new THREE.Path(); L.forEach(([f, y], i) => i ? q.lineTo(f, y) : q.moveTo(f, y)); sh.holes.push(q); }
  return new THREE.ExtrudeGeometry(sh, { depth: x1 - x0 - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1 }).translate(
    0, 0, x0 + b
  ).rotateY(Math.PI / 2);
}
// Drehkoerper aus [Radius, Lage entlang der Achse]; achse "x" (nach rechts), "y" (hoch), "z" (Lage = vorne)
function mbDreh(P, achse = "y", seg = 24) {
  const o = new THREE.LatheGeometry(P.map(([r, a]) => new THREE.Vector2(r, a)), seg);
  return achse === "x" ? o.rotateZ(-Math.PI / 2) : achse === "z" ? o.rotateX(-Math.PI / 2) : o;
}
// Gitter aus Punkten fn(i, j) -> [x, y, z, u, v] als glatte Flaeche (gemeinsame Punkte, weiche Normalen); um = andere Seite sichtbar
function mbGitter(ni, nj, fn, um = false) {
  const P = [], U = [], I = [], w = nj + 1;
  for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { const p = fn(i, j); P.push(p[0], p[1], p[2]); U.push(p[3] ?? i / ni, p[4] ?? j / nj); }
  for (let i = 0; i < ni; i++)
    for (let j = 0; j < nj; j++) { const a = i * w + j, b = a + w; um ? I.push(a, b + 1, a + 1, a, b, b + 1) : I.push(a, a + 1, b + 1, a, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}

// ---------- Weiche Normalen, Netze, Sammler ----------
// Normalen neu: Flaechen, die sich mit hoechstens `grad` Grad treffen, gehen weich ineinander ueber, schaerfere Kanten bleiben scharf (nach Flaeche gewichtet, grosse
// Flaechen bleiben eben).
// Fuer Strang-, Dreh- und Quaderteile: Fasen fangen Licht, runde Umrisse zeigen keine Facetten
function kb2Weich(geo, grad = 38) {
  const o = geo.index ? geo.toNonIndexed() : geo.clone(), P0 = o.attributes.position.array, U0 = o.attributes.uv && o.attributes.uv.array, n0 = P0.length / 3,
    P = new Float32Array(n0 * 3), U = new Float32Array(n0 * 2), F = new Float32Array(n0), E = new Map(), c = Math.cos(grad * Math.PI / 180), KZ = 16000, KW = 32001,
    q = v => Math.round(v * 4000) + KZ;
  let n = 0;
  for (let i = 0; i < n0; i += 3) {
    // Dreiecke ohne Flaeche (Pole, Kappen) fallen weg
    const a = i * 3, ux = P0[a + 3] - P0[a], uy = P0[a + 4] - P0[a + 1], uz = P0[a + 5] - P0[a + 2], vx = P0[a + 6] - P0[a], vy = P0[a + 7] - P0[a + 1],
      vz = P0[a + 8] - P0[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    if (x * x + y * y + z * z < 1e-18) continue;
    F[n] = x; F[n + 1] = y; F[n + 2] = z; for (let k = 0; k < 9; k++) P[n * 3 + k] = P0[a + k];
    if (U0) for (let k = 0; k < 6; k++) U[n * 2 + k] = U0[i * 2 + k]; n += 3;
  }
  const N = new Float32Array(n * 3);
  const K = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const k = K[i] = q(P[i * 3]) + KW * (q(P[i * 3 + 1]) + KW * q(P[i * 3 + 2])), L = E.get(k);
    if (L) L.push(i - i % 3); else E.set(k, [i - i % 3]);
  }
  for (let i = 0; i < n; i++) {
    const t = i - i % 3, L = E.get(K[i]), l = Math.hypot(F[t], F[t + 1], F[t + 2]);
    let x = 0, y = 0, z = 0;
    for (const s of L) {
      const m = Math.hypot(F[s], F[s + 1], F[s + 2]);
      if (F[s] * F[t] + F[s + 1] * F[t + 1] + F[s + 2] * F[t + 2] >= c * m * l) { x += F[s]; y += F[s + 1]; z += F[s + 2]; }
    }
    const r = Math.hypot(x, y, z) || 1; N[i * 3] = x / r; N[i * 3 + 1] = y / r; N[i * 3 + 2] = z / r;
  }
  const r = new THREE.BufferGeometry(); r.setAttribute("position", new THREE.BufferAttribute(P.slice(0, n * 3), 3));
  r.setAttribute("normal", new THREE.BufferAttribute(N, 3)); r.setAttribute("uv", new THREE.BufferAttribute(U.slice(0, n * 2), 2));
  return r;
}
// B-Spline-Flaeche aus einem Netz C[i][j] = [x, y, f] (i laengs, j rundum): Punkt [x, y, z] zu (u, v) in 0 .. 1
function kb2Netz(C) {
  const n = C.length, m = C[0].length, A = [0, 0, 0, 0], B = [0, 0, 0, 0];
  return (u, v) => {
    const a = mbBasis(u * (n - 3), n, A), b = mbBasis(v * (m - 3), m, B);
    let x = 0, y = 0, f = 0;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const w = A[i] * B[j], p = C[a + i][b + j]; x += w * p[0]; y += w * p[1]; f += w * p[2]; }
    return [x, y, -f];
  };
}
// Ecken eines Linienzugs abrunden (Chaikin); zu = geschlossen
const kb2Rund = (P, n = 2, zu = true) => {
  for (let k = 0; k < n; k++) {
    const Z = [];
    P.forEach((a, i) => {
      if (!zu && i === P.length - 1) { Z.push(a); return; } const b = P[(i + 1) % P.length]; if (!zu && !i) Z.push(a);
      Z.push(a.map((v, c) => v * 0.75 + b[c] * 0.25), a.map((v, c) => v * 0.25 + b[c] * 0.75));
    });
    P = Z;
  }
  return P;
};
// Ecken eines geschlossenen Vielecks mit festem Radius r abrunden (n Teile je Ecke): technische Formen wie Endplatten, Halter
const kb2Ecken = (P, r = 0.02, n = 3) => P.flatMap((b, i) => {
  const a = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]),
    ka = Math.min(0.48, r / la), kc = Math.min(0.48, r / lc), p = [lerp(b[0], a[0], ka), lerp(b[1], a[1], ka)], q = [lerp(b[0], c[0], kc), lerp(b[1], c[1], kc)];
  return mbLin(0, 1, n).map(u => [0, 1].map(k => (1 - u) ** 2 * p[k] + 2 * u * (1 - u) * b[k] + u * u * q[k]));
});
// Sammler: put(material, geometrie, x, y, z, rx, ry, rz) legt ein Teil ab, beide(...) zusaetzlich gespiegelt links, fertig(gruppe) macht je Material ein Netz.
// Geometrien ohne Index bekommen weiche Normalen (kb2Weich, Winkel aus geo.userData.grad), Drehkoerper ebenso; Gitter und Rohre behalten ihre
function kb2Sammler() {
  const T = new Map(), M4 = new THREE.Matrix4(), Qn = new THREE.Quaternion(), Eu = new THREE.Euler(), Po = new THREE.Vector3(), Ei = new THREE.Vector3(1, 1, 1);
  const nimm = (m, geo) => { let L = T.get(m); if (!L) T.set(m, L = []); L.push(geo); return geo; };
  const rein = geo => {
    const eck = !geo.index || geo.type === "LatheGeometry" || geo.type === "CylinderGeometry" || geo.userData.grad;
    const o = eck && geo.userData.grad !== 0 ? kb2Weich(geo, geo.userData.grad || 38) : geo.clone();
    for (const k of Object.keys(o.attributes)) if (!["position", "normal", "uv"].includes(k)) o.deleteAttribute(k);
    const n = o.attributes.position.count;
    if (!o.attributes.uv) o.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    if (!o.index) o.setIndex(Array.from({ length: n }, (_, i) => i)); o.clearGroups(); return o;
  };
  const spiegel = geo => {
    const o = geo.clone(), P = o.attributes.position, N = o.attributes.normal, I = o.index;
    for (let i = 0; i < P.count; i++) { P.setX(i, -P.getX(i)); N.setX(i, -N.getX(i)); }
    for (let i = 0; i < I.count; i += 3) { const a = I.getX(i + 1); I.setX(i + 1, I.getX(i + 2)); I.setX(i + 2, a); }
    return o;
  };
  const put = (m, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => nimm(
    m, rein(geo).applyMatrix4(M4.compose(Po.set(x, y, z), Qn.setFromEuler(Eu.set(rx, ry, rz)), Ei))
  );
  const beide = (...a) => { const o = put(...a); nimm(a[0], spiegel(o)); return o; };
  const fertig = (par, schatten = () => true) => {
    const out = [];
    for (const [m, L] of T) {
      const o = new THREE.Mesh(mbNormalenHeil(mergeGeometries(L, false)), m);
      o.castShadow = !m.transparent && schatten(m); o.receiveShadow = !m.transparent && !m.isMeshBasicMaterial; par.add(o); out.push(o);
    }
    T.clear(); return out;
  };
  return { put, beide, nimm, spiegel, fertig, T };
}
// Koerper entlang eines Wegs: T = [[t, f, x, y, Breite, Hoehe], ...] (t steigend), Querschnitt Superellipse (Exponent k) quer zu f, Enden geschlossen
function kb2Wulst(T, { n = 20, m = 20, k = 2.6 } = {}) {
  const K = [1, 2, 3, 4, 5].map(i => mbSanft(T.map(q => [q[0], q[i]]))), t0 = T[0][0], t1 = T[T.length - 1][0], e = 2 / k, pot = v => Math.sign(v) * Math.abs(v) ** e;
  const p = (t, a, r = 1) => [K[1](t) + K[3](t) / 2 * pot(Math.cos(a)) * r, K[2](t) + K[4](t) / 2 * pot(Math.sin(a)) * r, -K[0](t)], w = j => j / m * Math.PI * 2,
    vor = K[0](t1) > K[0](t0);
  const o = mergeGeometries([
    mbGitter(n, m, (i, j) => p(lerp(t0, t1, i / n), w(j)), !!vor), mbGitter(1, m, (i, j) => p(t0, w(j), 1 - i), !vor), mbGitter(1, m, (i, j) => p(t1, w(j), 1 - i), !!vor)
  ].map(g => g.toNonIndexed()));
  o.userData.grad = 45; return o;
}

// ---------- Karosserie ----------
// Karosserie als B-Spline-Flaeche : ST = Umriss von oben [[f, x], ...] von vorne Mitte ueber die rechte Seite nach hinten Mitte, PF / PR = vorderer / hinterer Pol auf
// der
// Mittellinie (dort laufen die Stationen von Bug und Heck zusammen), linien(i, fE) = Punkte je Station von der Unterkante bis Mitte oben: [y, d] = d vom Umriss nach
// innen (senkrecht zum Umriss), danach
// [y, q, 1] = Anteil q auf dem Weg vom letzten solchen Punkt zum Pol (y auch als Funktion von f). s laeuft um den Wagen (0 .. sM), t von unten nach oben (0 .. tM);
// Punkte als [x, y, f]
function kb2Flaeche(ST, PF, PR, linien) {
  const n = ST.length, R = ST.map(([fB, xB], i) => linien(i, Math.max(PR, Math.min(PF, fB)))), m = R[0].length, C = new Float64Array(n * m * 3);
  R.forEach((L, i) => {
    const [fB, xB] = ST[i], v = ST[Math.max(0, i - 1)], h = ST[Math.min(n - 1, i + 1)], l = Math.hypot(h[0] - v[0], h[1] - v[1]),
      nf = i === 0 ? -1 : i === n - 1 ? 1 : (v[1] - h[1]) / l, nx = i === 0 || i === n - 1 ? 0 : (h[0] - v[0]) / l, fE = Math.max(PR, Math.min(PF, fB));
    let f8 = fB, x8 = xB;
    L.forEach(([y, d, pol], j) => {
      const o = (i * m + j) * 3; let f, x;
      if (pol) { f = lerp(f8, fE, d); x = lerp(x8, 0, d); } else { f8 = f = fB + nf * d; x8 = x = Math.max(0, xB + nx * d); }
      C[o] = x; C[o + 1] = typeof y === "function" ? y(f) : y; C[o + 2] = f;
    });
  });
  // die Linien der letzten 8 Stationen werden gemerkt, sonst rechnet jede Suche alles neu
  const Ns = [0, 0, 0, 0], Nt = [0, 0, 0, 0], sM = n - 3, tM = m - 3, SP = Array.from({ length: 8 }, () => ({ s: NaN, P: new Float64Array(m * 3) }));
  let spn = 0;
  const spalte = s => {
    for (let k = 0; k < 8; k++) if (SP[k].s === s) return SP[k].P;
    const e = SP[spn = (spn + 1) & 7], P = e.P, a = mbBasis(s, n, Ns);
    e.s = s; P.fill(0);
    for (let i = 0; i < 4; i++) { const w = Ns[i], o = (a + i) * m * 3; for (let k = 0; k < m * 3; k++) P[k] += w * C[o + k]; }
    return P;
  };
  const pkt = (s, t) => {
    const P = spalte(s), b = mbBasis(t, m, Nt) * 3;
    return [
      Nt[0] * P[b] + Nt[1] * P[b + 3] + Nt[2] * P[b + 6] + Nt[3] * P[b + 9], Nt[0] * P[b + 1] + Nt[1] * P[b + 4] + Nt[2] * P[b + 7] + Nt[3] * P[b + 10],
      Nt[0] * P[b + 2] + Nt[1] * P[b + 5] + Nt[2] * P[b + 8] + Nt[3] * P[b + 11]
    ];
  };
  // Normale (x, y, z) nach aussen; an den Polen (alle Linien laufen zusammen) etwas daneben messen
  const nrm = (s, t) => {
    t = Math.min(t, tM - 0.03);
    const e = 2e-3, s0 = Math.max(0, s - e), s1 = Math.min(sM, s + e), t0 = Math.max(0, t - e), t1 = Math.min(tM, t + e), a = pkt(s0, t), b = pkt(s1, t), c = pkt(s, t0),
      d = pkt(s, t1), ax = b[0] - a[0], ay = b[1] - a[1], az = a[2] - b[2], bx = d[0] - c[0], by = d[1] - c[1], bz = c[2] - d[2];
    let x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax;
    const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l];
  };
  const tY = (s, y, a = 0, b = tM) => pkt(s, a)[1] >= y ? a : mbNull(t => pkt(s, t)[1] - y, a, b), sF = (f, t, a = 1, b = sM - 1) => mbNull(s => pkt(s, t)[2] - f, a, b);
  // Stelle auf der Flanke zu (f, y)
  const stelle = (f, y, n = 3) => { let t = 3, s = sM * 0.45; for (let k = 0; k < n; k++) { s = sF(f, t); t = tY(s, y, 0, tM); } return [s, t]; };
  // Stelle oben zu (f, x)
  const tX = (s, x) => mbNull(q => pkt(s, q)[0] - x, 3.2, tM, 18),
    oben = (f, x) => { const s = mbNull(q => pkt(q, tX(q, x))[2] - f, 0.6, sM - 0.6, 20); return [s, tX(s, x)]; };
  return { pkt, nrm, tY, sF, stelle, tX, oben, sM, tM };
}
// Werkzeug fuer Autos auf einer solchen Flaeche: Gitter, Linien, Felder, Rumpf mit Radlaeufen und Radhaeusern, Polster; alles in einem Sammler (je Material ein Netz)
function kb2Auto(F) {
  const { pkt, nrm, tY, sF, stelle, sM, tM } = F, S = kb2Sammler(), nimm = S.nimm;
  const roh = (pos, nor, uv, idx) => {
    const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    o.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    o.setIndex(idx); return o;
  };
  // Gitter aus fn(i, j) -> [p, n, uv] (p, n als [x, y, z]); Dreiecke ohne Flaeche fallen weg. seiten 2 = auch gespiegelt links
  const gitter = (m, ni, nj, fn, seiten = 2, um = false) => {
    const P = [], NN = [], UV = [], w = nj + 1;
    for (let i = 0; i <= ni; i++)
      for (let j = 0; j <= nj; j++) {
        const [p, q, u] = fn(i, j); P.push(p[0], p[1], p[2]); NN.push(q[0], q[1], q[2]); u ? UV.push(u[0], u[1]) : UV.push(i / ni, j / nj);
      }
    const A = (a, b, c) => {
      const ax = P[b * 3] - P[a * 3], ay = P[b * 3 + 1] - P[a * 3 + 1], az = P[b * 3 + 2] - P[a * 3 + 2], bx = P[c * 3] - P[a * 3], by = P[c * 3 + 1] - P[a * 3 + 1],
        bz = P[c * 3 + 2] - P[a * 3 + 2];
      return Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) > 1e-8;
    };
    const R = [], Lk = [], tri = (a, b, c) => { if (!A(a, b, c)) return; um ? R.push(a, c, b) : R.push(a, b, c); um ? Lk.push(a, b, c) : Lk.push(a, c, b); };
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const a = i * w + j, b = a + w; tri(a, a + 1, b + 1); tri(a, b + 1, b); }
    if (!R.length) return; nimm(m, roh(P, NN, UV, R));
    if (seiten === 2) nimm(m, roh(P.map((v, k) => k % 3 ? v : -v), NN.map((v, k) => k % 3 ? v : -v), UV, Lk));
  };
  // Flaeche aus fn(u, v) -> [x, y, z] mit gerechneten Normalen (u, v in 0 .. 1); um = Normale umdrehen, seiten 2 = gespiegelt dazu
  const flaeche = (m, ni, nj, fn, { um = false, seiten = 1, off = 0, uv } = {}) => gitter(m, ni, nj, (i, j) => {
    const u = i / ni, v = j / nj, e = 1.5e-3, a = fn(Math.max(0, u - e), v), b = fn(Math.min(1, u + e), v), c = fn(u, Math.max(0, v - e)), d = fn(u, Math.min(1, v + e)),
      p = fn(u, v), ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = d[0] - c[0], by = d[1] - c[1], bz = d[2] - c[2];
    let x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax;
    const l = (Math.hypot(x, y, z) || 1) * (um ? -1 : 1); x /= l; y /= l; z /= l;
    return [[p[0] + x * off, p[1] + y * off, p[2] + z * off], [x, y, z], uv ? uv(u, v) : [u, v]];
  }, seiten, um);
  // UV = Lage auf der Flaeche (s rund 0,28 m, t rund 0,1 m je Einheit)
  const vP = (s, t, off = 0) => { const p = pkt(s, t), q = nrm(s, t); return [[p[0] + q[0] * off, p[1] + q[1] * off, -p[2] + q[2] * off], q, [s, t]]; };
  const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    ein = v => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
  // Band der Breite b (Zahl oder Funktion von 0 .. 1) entlang von Punkten [p, n]; zu = geschlossener Ring
  const band = (m, L, b, seiten = 2, zu = false) => {
    const N = L.length, B = typeof b === "function" ? b : () => b;
    gitter(m, zu ? N : N - 1, 1, (i, j) => {
      const k = i % N, a = L[zu ? (k + N - 1) % N : Math.max(0, k - 1)][0], c = L[zu ? (k + 1) % N : Math.min(N - 1, k + 1)][0], [p, q] = L[k],
        u = ein(kreuz([c[0] - a[0], c[1] - a[1], c[2] - a[2]], q)), h = (j - 0.5) * B(k / (N - 1));
      return [[p[0] + u[0] * h, p[1] + u[1] * h, p[2] + u[2] * h], q];
    }, seiten);
  };
  const linie = (m, ST, b, off, seiten = 2, zu = false) => band(m, ST.map(([s, t]) => vP(s, t, off)), b, seiten, zu);
  // Station vorne bzw. hinten zur halben Breite x auf Hoehe y; Stelle zu (s, y)
  const vX = (x, y) => mbNull(s => pkt(s, tY(s, y, 0, tM - 3))[0] - x, 0, sM * 0.2), hX = (x, y) => mbNull(s => pkt(s, tY(s, y, 0, tM - 3))[0] - x, sM * 0.79, sM),
    st = (s, y) => [s, tY(s, y, 0, tM - 2)];
  // Feld mit runden Ecken (Radius r) zwischen den Stationen s0 .. s1 und den Hoehen y0 .. y1 (auch Funktionen von u 0 .. 1); Rueckgabe: Rand als Ring; lage = UV nach
  // der Flaeche (Wabengitter)
  const feld = (m, s0, s1, y0, y1, off, r = 0.015, ni = 18, seiten = 2, lage = false) => {
    const Y0 = typeof y0 === "function" ? y0 : () => y0, Y1 = typeof y1 === "function" ? y1 : () => y1, pa = vP(...st(s0, Y0(0)))[0], pb = vP(...st(s1, Y0(1)))[0],
      len = Math.hypot(pa[0] - pb[0], pa[2] - pb[2]) || 1;
    const c0 = s0 <= 0 ? 0 : 1, c1 = s1 >= sM ? 0 : 1,
      P = (u, v) => {
        const lo = Y0(u), hi = Y1(u), e = Math.min(v, 1 - v) * (hi - lo), in_ = e < r ? (r - Math.sqrt(Math.max(0, r * r - (r - e) ** 2))) / len : 0;
        return st(s0 + (s1 - s0) * (in_ * c0 + u * (1 - in_ * (c0 + c1))), lo + (hi - lo) * v);
      };
    const V = [0, 0.05, 0.14, 0.3, 0.5, 0.7, 0.86, 0.95, 1];
    if (m) gitter(m, ni, V.length - 1, (i, j) => { const [p, q, w] = vP(...P(i / ni, V[j]), off); return [p, q, lage ? w : [i / ni, V[j]]]; }, seiten);
    const R = []; for (let i = 0; i <= ni; i++) R.push(P(i / ni, 0)); for (const v of V.slice(1, -1)) R.push(P(1, v));
    for (let i = ni; i >= 0; i--) R.push(P(i / ni, 1)); for (const v of V.slice(1, -1).reverse()) R.push(P(0, v)); return R;
  };
  // Rumpf in Abschnitten entlang s: raeder = [[f, y, R], [f, y, R]] vorne und hinten als Kreise ausgeschnitten, kante(f) = halbe Breite der Kabinenoeffnung (0 = zu),
  // baender = [[t0, t1, Teile, Material vorn, Mitte, hinten], ...],
  // wahl(s, t, m) = anderes Material fuer ein Feld (null laesst es offen), sx / tx = zusaetzliche Rasterlinien fuer saubere Raender. Dazu Radhaeuser (Regel "Radhaus
  // geschlossen": Kante nach innen, dunkle Schale
  // und Wand bis zum Wagenboden, xi = Lage der Wand) und Unterboden auf y0
  const rumpf = ({ raeder, kante = () => 0, baender, kanteM, dunkel, xi = 0.6, y0 = 0.17, lippe = 0.03, n = [14, 26, 14, 36, 26, 16], boden = true, wahl, sx = [], tx = [], mitteS, bug = 2.2, heck = 2.6 }) => {
    const X2 = Array.isArray(xi) ? xi : [xi, xi], Y0 = Array.isArray(y0) ? y0 : [y0, y0],
      bogen = ([fw, yw, R]) => {
        const L = [];
        for (let k = 0; k <= 40; k++) { const a = k / 40 * Math.PI, [s, t] = stelle(fw + R * Math.cos(a), yw + R * Math.sin(a)); L.push({ s, t0: t }); }
        return L;
      },
      [bV, bH] = raeder.map(bogen), sV0 = bV[0].s, sV1 = bV[40].s, sH0 = bH[0].s, sH1 = bH[40].s;
    const dazu = (V, E, d) => {
      const W = V.slice();
      for (const e of E) {
        if (e <= V[0] + 1e-6 || e >= V[V.length - 1] - 1e-6) continue; let k = 0;
        W.forEach((v, i) => { if (Math.abs(v - e) < Math.abs(W[k] - e)) k = i; });
        if (Math.abs(W[k] - e) < d && k > 0 && k < W.length - 1) W[k] = e; else W.push(e); W.sort((p, q) => p - q);
      }
      return W;
    };
    const innen = L => L.map(q => { const f = pkt(q.s, tM - 3)[2], x = kante(f); return { ...q, t1: x > 0 ? mbNull(t => pkt(q.s, t)[0] - (x - 0.012), 3.2, tM) : tM }; }),
      S_ = V => dazu(V, sx, 0.03).map(s => ({ s })), sm = mitteS ?? (sV1 + sH0) / 2;
    const segs = [
      { L: innen(S_([...mbLin(0, bug, n[0]), ...mbLin(bug, sV0, n[1]).slice(1)])), k: 0 }, { L: innen(bV), k: 0 }, { L: innen(S_(mbLin(sV1, sm, n[2]))), k: 0 },
      { L: innen(S_(mbLin(sm, sH0, n[3]))), k: 1 }, { L: innen(bH), k: 2 },
      { L: innen(S_([...mbLin(sH1, sM - heck, n[4]), ...mbLin(sM - heck, sM, n[5]).slice(1)])), k: 2 }
    ];
    for (const { L, k } of segs)
      for (const [t0, t1, nt, ...M3] of baender) {
        const T = dazu(mbLin(t0, t1, nt), tx, 0.06), m = M3[k] || M3[0], N = L.length - 1, V = L.map(q => T.map(t => vP(q.s, Math.max(q.t0 || 0, Math.min(q.t1, t)))));
        if (!wahl) { gitter(m, N, T.length - 1, (i, j) => V[i][j]); continue; }
        for (let j = 0; j < T.length - 1; j++)
          for (let a = 0; a < N;) {
            const W = i => wahl((L[i].s + L[i + 1].s) / 2, (T[j] + T[j + 1]) / 2, m), mA = W(a);
            let b = a + 1; while (b < N && W(b) === mA) b++; if (mA) { const a0 = a; gitter(mA, b - a, 1, (i, q) => V[a0 + i][j + q]); }
            a = b;
          }
      }
    [bV, bH].forEach((L, r) => {
      // unterhalb der Achse folgt die Kante der Flanke
      const ende = (q, w) => mbLin(0, q.t0, 5).slice(0, -1).map(t => ({ s: q.s, t0: t, w })),
        K = [...ende(L[0], 0), ...L.map((q, k) => ({ ...q, w: k / 40 * Math.PI })), ...ende(L[40], Math.PI).reverse()], X = X2[r],
        N = i => [0, -Math.sin(K[i].w), Math.cos(K[i].w)];
      gitter(kanteM, K.length - 1, 1, (i, j) => { const p = pkt(K[i].s, K[i].t0); return [[p[0] - j * lippe, p[1], -p[2]], N(i)]; }, 2, true);
      gitter(dunkel, K.length - 1, 2, (i, j) => { const p = pkt(K[i].s, K[i].t0), x = p[0] - lippe; return [[x + (X - x) * j / 2, p[1], -p[2]], N(i)]; }, 2, true);
      gitter(dunkel, K.length - 1, 1, (i, j) => { const p = pkt(K[i].s, K[i].t0); return [[X, j ? Y0[r] : p[1], -p[2]], [1, 0, 0]]; }, 2, true);
    });
    if (boden) {
      for (const k of [0, 2, 3, 5]) {
        const L = segs[k].L, r = k > 3 ? 1 : 0, X = X2[r];
        gitter(dunkel, L.length - 1, 1, (i, j) => {
          const p = pkt(L[i].s, 0), mi = p[0] < X && j;
          return [
            [
              j ? Math.min(X, p[0]) : p[0], p[1],
              mi && (k === 0 || k === 5) ? -(k ? Math.max(p[2], raeder[1][0] - raeder[1][2]) : Math.min(p[2], raeder[0][0] + raeder[0][2])) : -p[2]
            ],
            [0, -1, 0]
          ];
        }, 2, true);
      }
      const X = Math.max(...X2), fa = raeder[0][0] + raeder[0][2] + 0.02, fb = raeder[1][0] - raeder[1][2] - 0.02;
      gitter(dunkel, 1, 1, (i, j) => [[X * (1 - 2 * j), Y0[i], -(i ? fb : fa)], [0, -1, 0]], 1, true);
    }
    return { segs, sV0, sV1, sH0, sH1 };
  };
  // Fertige Geometrie dazu (seiten 2 = auch links), Polster (Superellipsoid; e klein = kantiger, rx > 0 = Lehne nach hinten bzw. Sitzkante vorne hoch), Kasten,
  // Drehteil um die Radachse
  const geoZu = (m, geo, seiten = 1) => { (seiten === 2 ? S.beide : S.put)(m, geo); return geo; };
  const kissen = (m, x, y, f, a, b, c, e = 0.5, rx = 0, seiten = 1, ry = 0) => {
    const o = new THREE.SphereGeometry(1, 18, 11), P = o.attributes.position, k = v => Math.sign(v) * Math.abs(v) ** e;
    for (let i = 0; i < P.count; i++) P.setXYZ(i, a * k(P.getX(i)), b * k(P.getY(i)), c * k(P.getZ(i))); o.computeVertexNormals();
    return geoZu(m, o.rotateX(rx).rotateY(ry).translate(x, y, -f), seiten);
  };
  const kasten = (m, x0, x1, y0, y1, f0, f1, seiten = 1, b = 0.004) => geoZu(
    m, mbQuader(x1 - x0, y1 - y0, Math.abs(f0 - f1), b).clone().translate((x0 + x1) / 2, (y0 + y1) / 2, -(f0 + f1) / 2), seiten
  );
  const tafel = (w, h, malen) => { const t = canvasTex(w, h, malen); t.repeat.set(1, 1); return t; },
    dreh = (m, P, n = 40, w = 30) => { const o = mbDreh(P, "x", n); o.userData.grad = w; return S.put(m, o); };
  return { S, gitter, flaeche, vP, band, linie, vX, hX, st, feld, rumpf, geoZu, kissen, kasten, tafel, dreh, ein, kreuz, nimm };
}

// ---------- Reifen ----------
// Reifen aus addWheel innen kuerzen: die Flanke reicht dort bis 0,6 r und steht sonst vor Felgenhorn und Speichen
const kb2Flanke = (w, Ri) => {
  const P = w.spin.children[0].geometry.attributes.position;
  for (let i = 0; i < P.count; i++) { const q = Math.hypot(P.getY(i), P.getZ(i)); if (q < Ri) P.setXYZ(i, P.getX(i), P.getY(i) * Ri / q, P.getZ(i) * Ri / q); }
};
// Autoreifen: Laengsrillen, Querprofil auf der Schulter und Schrift auf der Flanke als Relief; ein Material fuer alle
let KB2_REIFEN = null;
function kb2Reifen() {
  if (KB2_REIFEN) return KB2_REIFEN;
  const t = canvasTex(2048, 1024, (c, w, h) => {
    c.fillStyle = "#c4c4c4"; c.fillRect(0, 0, w, h); const a = h * 7 / 15, b = h * 8 / 15; c.fillStyle = "#1a1a1a";
    for (const u of [0.14, 0.38, 0.62, 0.86]) c.fillRect(0, a + (b - a) * u - 2.6, w, 5.2); c.strokeStyle = "#2a2a2a"; c.lineWidth = 2.4;
    for (let k = 0; k < 96; k++) {
      const x = k / 96 * w;
      for (const [y0, y1, d] of [[a, a + (b - a) * 0.14, 5], [a + (b - a) * 0.38, a + (b - a) * 0.62, -6], [b - (b - a) * 0.14, b, 5]]) { c.beginPath(); c.moveTo(x, y0); c.lineTo(x + d, y1); c.stroke(); }
      c.lineWidth = 3.4;
      for (const [y0, y1] of [[a - h * 0.105, a], [b, b + h * 0.105]]) { c.beginPath(); c.moveTo(x + (y0 < a ? 7 : 5), y0); c.lineTo(x + (y0 < a ? 0 : 12), y1); c.stroke(); }
      c.lineWidth = 2.4;
    }
    c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "800 19px system-ui, sans-serif";
    for (let k = 0; k < 3; k++)
      for (const y of [0.112, 0.888]) {
        c.save(); c.translate(w * (k + 0.5) / 3, h * y); if (y < 0.5) c.rotate(Math.PI); c.scale(1.25, 3);
        c.fillText("GOTHAM GRAND TOURING", 0, 0); c.restore();
      }
  });
  KB2_REIFEN = M(0x18181a, { roughness: 0.92, map: t, bumpMap: t, bumpScale: 0.8 }); return KB2_REIFEN;
}
// Rundkoerper zwischen zwei Punkten: Geometrie mit Achse y ab 0 auf die Strecke p -> q legen
const kb2Achse = (geo, p, q) => {
  const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), o = geo.clone();
  o.userData = geo.userData;
  return o.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(mbY, d.normalize())).translate(p[0], p[1], p[2]);
};
