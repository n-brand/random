// U-Boot 2: 16 m lang, zwei schraege Panzerglasfenster wie Augen, beleuchtete Zentrale, Ruderblaetter wie Fledermausfluegel. Lage: Wasserlinie auf y 0, vorne = -z (f =
// vorne, z = -f), x rechts. licht(k): 1 an (Vorgabe), 0 aus. Bausatz: kern/bootsbau.js.
// Aus dem Batverse hierher umgezogen (Nicolas 2026-12-31).
"use strict";

// ==== U-Boot 2 ==== 16 m, Drehkoerper mit Radius 1,5 um die z-Achse, oben ein flacher Laufsteg, Bugkuppel mit zwei schraegen Panzerglasfenstern (wie Augen), dahinter die beleuchtete Zentrale
// Innenraum: Licht einmal in die Punktfarben gerechnet (L = Lampen [x, y, z, rot, gruen, blau]), ein Netz ohne Beleuchtung; er leuchtet auch bei Nacht und unter Wasser und braucht keine Lampen der Szene. S = Sammler, dessen Schluessel { color, hell } sind
function* bt2Backen(S, L, grund) {
  const G = [];
  for (const [m, T] of S.T) {
    yield;
    const o = mbNormalenHeil(mergeGeometries(T, false)), P = o.attributes.position.array, N = o.attributes.normal.array, C = new Float32Array(P.length),
      f = [m.color.r, m.color.g, m.color.b];
    for (let i = 0; i < P.length; i += 3) {
      const s = [grund[0], grund[1], grund[2]];
      for (const l of L) {
        const x = l[0] - P[i], y = l[1] - P[i + 1], z = l[2] - P[i + 2], q = x * x + y * y + z * z,
          k = Math.max(0, (x * N[i] + y * N[i + 1] + z * N[i + 2]) / Math.sqrt(q) * 0.75 + 0.25) / (q + 0.22);
        s[0] += l[3] * k;
        s[1] += l[4] * k;
        s[2] += l[5] * k;
      }
      for (let k = 0; k < 3; k++) C[i + k] = f[k] * (m.hell ? m.hell : s[k]);
    }
    o.setAttribute("color", new THREE.BufferAttribute(C, 3));
    G.push(o);
  }
  S.T.clear();
  return mergeGeometries(G, false);
}
// Schallschluckende Kacheln (2,4 x 2,4 m, je 0,6 x 0,4 m): kaum verschieden dunkel, haarfeine Fugen, Wasserlaeufe
function bt2Kacheln(N = 512) {
  const nx = 4, ny = 6, qx = N / nx, qy = N / ny, r = rng(29), Z = Array.from({ length: nx * ny }, () => r()), fugen = (c, b, f) => {
    c.fillStyle = f;
    for (let j = 0; j <= ny; j++) c.fillRect(0, j * qy - b / 2, N, b);
    for (let i = 0; i <= nx; i++) c.fillRect(i * qx - b / 2, 0, b, N);
  }, feld = (c, f) => {
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      c.fillStyle = f(Z[j * nx + i]);
      c.fillRect(i * qx, j * qy, qx, qy);
    }
  };
  const t = canvasTex(N, N, (c, w, h) => {
    feld(c, z => {
      const v = 218 + 26 * z | 0;
      return `rgb(${v},${v},${v + 3})`;
    });
    for (let i = 0; i < 320; i++) {
      c.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${r() * 0.045})`;
      c.fillRect(r() * w, r() * h, 1 + r() * 3, 20 + r() * 110);
    }
    fugen(c, 1.8, "rgba(40,43,48,.7)");
  });
  const d = bt2Grau(N / 2);
  d.scale(0.5, 0.5);
  feld(d, z => {
    const v = 184 + 14 * z | 0;
    return `rgb(${v},${v},${v})`;
  });
  fugen(d, 4, "#5a5a5a");
  return { map: t, normalMap: ofTextur(ofRelief(d, N / 2, N / 2, 1.5)[0], [1, 1], false) };
}
function* buildUBoot2T() {
  const g = new THREE.Group(), teile = {}, S = kb2Sammler(), { put, beide } = S, Pi = Math.PI, kachel = bt2Kacheln();
  yield;
  const tafel = canvasTex(1024, 512, (c, w, h) => {
    c.fillStyle = "#02060a";
    c.fillRect(0, 0, w, h);
    bt2Karte(c, 0, 0, 512, 320, 31);
    c.save();
    c.translate(512, 0);
    c.fillStyle = "#03110f";
    c.fillRect(0, 0, 256, 256);
    c.strokeStyle = "rgba(80,255,190,.6)";
    c.lineWidth = 2;
    for (const r of [36, 72, 108]) {
      c.beginPath();
      c.arc(128, 128, r, 0, 7);
      c.stroke();
    }
    const s = c.createRadialGradient(128, 128, 0, 128, 128, 110);
    s.addColorStop(0, "rgba(80,255,190,.7)");
    s.addColorStop(1, "rgba(80,255,190,.15)");
    c.fillStyle = s;
    c.beginPath();
    c.moveTo(128, 128);
    c.arc(128, 128, 108, -1.3, -0.5);
    c.fill();
    c.fillStyle = "#c8ffe8";
    for (const [x, y] of [[170, 80], [84, 170], [150, 190], [60, 100]]) c.fillRect(x, y, 7, 7);
    c.restore();
    c.fillStyle = "#04101a";
    c.fillRect(768, 0, 256, 256);
    const r = rng(8);
    for (let k = 0; k < 3; k++) {
      c.strokeStyle = ["#5cc8ff", "#ffb14a", "#ff6a55"][k];
      c.lineWidth = 3;
      c.beginPath();
      for (let i = 0; i <= 32; i++) c.lineTo(772 + i * 7.7, 60 + k * 76 + (r() - 0.5) * 34 + 12 * Math.sin(i * 0.5 + k));
      c.stroke();
    }
    c.fillStyle = "#050d14";
    c.fillRect(512, 256, 512, 256);
    c.font = "600 24px 'Segoe UI', Arial, sans-serif";
    [["TIEFE", 0.35], ["TRIMM", 0.5], ["BATTERIE", 0.86], ["LUFT", 0.92], ["DRUCK", 0.4], ["FAHRT", 0.12]].forEach(([a, v], i) => {
      const y = 284 + i * 37;
      c.fillStyle = "#9fc9dd";
      c.fillText(a, 530, y + 8);
      c.fillStyle = "#12303f";
      c.fillRect(690, y - 10, 300, 18);
      c.fillStyle = v > 0.8 ? "#59f0a8" : "#5cc8ff";
      c.fillRect(690, y - 10, 300 * v, 18);
    });
    for (let i = 0; i < 150; i++) {
      c.fillStyle = ["#5cc8ff", "#ffb14a", "#ff5a48", "#dfefff", "#1b3442"][r() * 5 | 0];
      c.fillRect(8 + (i % 25) * 20, 336 + (i / 25 | 0) * 28, 11, 11);
    }
  });
  yield;
  const W = { haut: bt2Std(0x24272b, { ...kachel, metalness: 0.3, roughness: 0.56 }, 0.7, "haut"),
    satin: bt2Phy(0x101215, { metalness: 0.55, roughness: 0.36, clearcoat: 0.4, clearcoatRoughness: 0.2 }, 0.85, "satin"),
      matt: bt2Std(0x15171a, { metalness: 0.4, roughness: 0.6 }, 0.45, "matt"), tief: bt2Std(0x030405, { roughness: 0.9 }, 0.1, "tief"),
        metall: bt2Std(0x9ba2a9, { metalness: 1, roughness: 0.3 }, 0.9, "stahl"), bronze: bt2Std(0x8a5f36, { metalness: 1, roughness: 0.3 }, 0.95, "bronze"),
          zier: bt2Std(0x6d757d, { metalness: 0.85, roughness: 0.36 }, 0.85, "zier"),
    glas: bt2Phy(0x0f1c22, { roughness: 0.02, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false, clearcoat: 1 }, 1.25, "glas"),
      bild: new THREE.MeshBasicMaterial({ map: tafel }), weiss: bt2Glut(0xe8f1ff, 3.4, 6, {}, "weiss"), rot: bt2Glut(0xff1c0c, 2.2, 4, {}, "rot"),
        gelb: bt2Glut(0xffa63c, 2.4, 4.2, {}, "gelb") };
  W.bild.userData.name = "bild";
  yield;

  // ---- Rumpf ab z -4,4: Radius rz(z), Laufsteg oben (Buckel b), hu(z, p, d) = Punkt mit p = Winkel ab oben (rechts positiv)
  const rz = z => z < 1.8 ? 1.5 : 0.24 + 1.26 * Math.max(0, 1 - ((z - 1.8) / 5.75) ** 1.9) ** 1.15, a1 = 0.262,
    b = p => p < a1 ? 1.62 / Math.cos(p) - 1.5 : 0.177 * (1 - bt2S5((p - a1) / 0.135)), Bz = z => sst(-4.3, -3.4, z) * (1 - sst(3.6, 6.2, z)), hu = (z, p, d = 0) => {
    const R = rz(z) + Bz(z) * b(Math.abs(p)) + d;
    return [R * Math.sin(p), R * Math.cos(p), z];
  }, huU = (z, p, d = 0) => [...hu(z, p, d), z / 2.4, p * 1.5 / 2.4];
  const PH = [0, 0.09, 0.18, a1 - 0.012, a1 + 0.012, a1 + 0.04, a1 + 0.068, a1 + 0.095, a1 + 0.12, 0.41, 0.5, ...mbLin(0.62, Pi, 19)],
    ZL = [...mbLin(-4.4, -3.4, 9), ...mbLin(-3.1, 1.7, 15), ...mbLin(1.95, 7.55, 25)];
  beide(W.haut, bt2Fl(ZL.length - 1, PH.length - 1, (i, j) => huU(ZL[i], PH[j]), [1, 0, 0]));
  yield;
  put(W.satin, bt2Dreh([[0.248, 7.5], [0.25, 7.56], [0.225, 7.7], [0.205, 7.87], [0.12, 7.88]], 32, "z"));
  const reif = (z, w, h, m = W.haut, N = 64) => put(m, bt2Haut([-1, -0.5, 0.5, 1], N, (v, a) => {
    const p = a > Pi ? a - 2 * Pi : a;
    return [...hu(z + v * w, p, Math.abs(v) > 0.9 ? -0.002 : h)];
  }));
  for (const z of [-2.7, -0.75, 1.3, 3.1, 4.8]) reif(z, 0.013, 0.008, W.matt);
  reif(-4.4, 0.06, 0.012, W.satin);
  reif(6.05, 0.02, 0.008, W.matt);
  yield;
  // Flutschlitze am Steg und an den Flanken, Schlingerkiele, Opferanoden
  const schlitz = (z, p, l, h) => {
    const Q = kb2Ecken([[-l / 2, -h / 2], [l / 2, -h / 2], [l / 2, h / 2], [-l / 2, h / 2]], h * 0.49, 3), R = rz(z) + 0.1,
      P = Q.map(([a, c]) => hu(z + a, p + c / R, 0.0042)), M = hu(z, p, 0.0042);
    beide(W.tief, bt2Fl(1, P.length, (i, j) => i ? M : P[j % P.length], [1, 1, 0]));
  };
  for (let i = 0; i < 27; i++) {
    const z = -3.35 + i * 0.272;
    if (z < 3.9) schlitz(z, a1 + 0.066, 0.17, 0.05);
  }
  for (let i = 0; i < 9; i++) schlitz(-3.55 + i * 0.3, 1.16, 0.2, 0.062);
  for (let i = 0; i < 6; i++) schlitz(2.3 + i * 0.3, 1.16, 0.2, 0.062);
  beide(W.haut, bt2Haut(mbLin(0, 1, 20), 8, (u, a) => {
    const z = lerp(-2.4, 2.6, u), h = 0.17 * Math.min(1, Math.sin(u * Pi) * 2.2), p = 2.2, q = hu(z, p, -0.02 + (h + 0.02) * (0.5 + 0.5 * Math.cos(a))),
      t = 0.018 * Math.sin(a);
    return [q[0] + Math.cos(p) * t, q[1] - Math.sin(p) * t, z, z / 2.4, 0.5];
  }));
  yield;
  yield* bt2UBug({ S, W, g, teile });
  yield* bt2UTurm({ S, W, g, hu, huU, Bz });
  const heck = yield* bt2UHeck({ S, W, g, rz });
  S.fertig(g);
  const lampen = bt2Licht([W.weiss, W.rot, W.gelb]), innen = teile.innen;
  return { g, prop: heck.prop, ruder: w => {
    for (const r of heck.ruder) r.rotation.y = -w * 0.48;
    for (const r of teile.steuer) r.rotation.z = w * 0.9;
  }, schraube: dw => { heck.prop.rotation.z += dw; }, licht: k => {
    lampen(k);
    innen.color.setScalar(0.03 + 0.97 * k);
    W.bild.color.setScalar(k);
  } };
}
// Heck: Kreuzleitwerk mit beweglichen Seitenrudern, Ring mit Leitschaufeln, Schraube mit sieben sichelfoermigen Blaettern
function* bt2UHeck({ S, W, g, rz }) {
  const { put, beide } = S, Pi = Math.PI, prof = c => 1.45 * (Math.sqrt(c) * 0.99 - 0.42 * c - 0.57 * c * c) , U = [0, 0.3, 0.6, 0.85, 0.95, 0.99, 1];
  // Flosse quer zur Achse e (oben, unten, rechts, links): von Radius r0 bis r1, Vorderkante v(s), Hinterkante h(s), Dicke d(s)
  const flosse = (r0, r1, v, h, d, stumpf = 0) => bt2Haut(U, 26, (s, a) => {
    const e = s > 0.9 ? Math.sqrt(Math.max(0, 1 - ((s - 0.9) / 0.1) ** 2)) : 1, c = (1 - Math.cos(a)) / 2, z0 = v(s), z1 = h(s),
      z = lerp(lerp(z0, z1, 0.5), lerp(z0, z1, c), 0.6 + 0.4 * e);
    return [d(s) * Math.max(stumpf * (c > 0.5 ? 1 : 0) * Math.abs(Math.sin(a)) ** 0.2, prof(c)) * Math.sign(Math.sin(a)) * e, lerp(r0, r1, s), z, z / 2.4, s * 0.6];
  });
  const fest = flosse(0.2, 1.46, s => lerp(5.35, 6.3, s), s => lerp(6.78, 6.74, s), s => lerp(0.085, 0.05, s), 0.55),
    klappe = flosse(0.54, 1.45, s => lerp(-0.02, -0.01, s), s => lerp(0.6, 0.5, s), s => lerp(0.06, 0.034, s));
  for (const a of [0, Pi / 2, Pi, -Pi / 2]) put(W.haut, fest, 0, 0, 0, 0, 0, a);
  const ruder = [];
  for (const a of [0, Pi]) {
    const R = new THREE.Group(), T = kb2Sammler();
    R.position.z = 6.8;
    T.put(W.haut, klappe, 0, 0, 0, 0, 0, a);
    T.put(W.metall, bt2Stab([0, a ? -1.52 : 0.5, 0.02], [0, a ? -0.5 : 1.52, 0.02], 0.016, 8));
    T.fertig(R);
    g.add(R);
    ruder.push(R);
  }
  for (const s of [-1, 1]) put(W.haut, klappe, 0, 0, 6.8, 0, 0, s * Pi / 2);
  put(W.rot, bt2Dreh([[0.02, 0], [0.028, 0.016], [0.022, 0.04], [0, 0.048]], 12), 0, 1.455, 6.5);
  for (const s of [-1, 1]) put(W.rot, bt2Dreh([[0.014, 0], [0.02, 0.012], [0.014, 0.03], [0, 0.034]], 10), s * 1.452, 0, 6.5, 0, 0, -s * Pi / 2);
  yield;
  // Ring als Fluegelprofil gedreht, Leitschaufeln davor
  {
    const P = [];
    for (let i = 0; i <= 24; i++) {
      const a = i / 24 * 2 * Pi, c = (1 - Math.cos(a)) / 2, y = prof(c) * 0.042 * Math.sign(Math.sin(a));
      P.push([0.805 + y - (c - 0.4) * 0.035, 7.7 + c * 0.64]);
    }
    P[24] = P[0].slice();
    put(W.haut, bt2UV(bt2Dreh(P, 56, "z"), 2.2, 0.5));
    put(W.zier, bt2Dreh([[0.862, 7.86], [0.866, 7.86], [0.866, 7.9], [0.862, 7.9]].map(([r, z]) => [r - 0.004, z]), 56, "z"));
    const L = bt2Haut([0, 0.5, 1], 12, (s, a) => {
      const c = Math.cos(a), q = lerp(0.1, 0.14, s);
      return [0.012 * Math.sin(a) + 0.03 * c * (1 - s), lerp(0.18, 0.79, s), 7.8 + q * c * 0.75];
    });
    for (let i = 0; i < 9; i++) put(W.satin, L, 0, 0, 0, 0, 0, i / 9 * 2 * Pi + 0.2);
  }
  const prop = new THREE.Group(), T = kb2Sammler(),
    B = bt2Blatt({ R: 0.735, r0: 0.17, b: 0.33, steig: 1.15, sichel: 0.95, neig: 0.05, dick: 0.05, voll: 0.62, wurzel: 0.5, n: 13, m: 14, k: 2 });
  prop.position.z = 8.1;
  for (let i = 0; i < 7; i++) T.put(W.bronze, B, 0, 0, 0, 0, 0, i / 7 * 2 * Pi);
  T.put(W.bronze, bt2Dreh([[0, -0.2], [0.19, -0.2], [0.2, -0.17], [0.198, 0.08], [0.18, 0.16], [0.13, 0.25], [0.06, 0.31], [0, 0.325]], 28, "z"));
  T.fertig(prop);
  g.add(prop);
  yield;
  return { prop, ruder };
}
// Bugkuppel: dom(X, Y, d) = Punkt zu einer Stelle der Scheibe (Abstand zur Mitte 0 = Spitze, 1 = Uebergang zum Rumpf bei z -4,4), fd(x, y) = Stelle zu Koordinaten von vorne gesehen. Jede Seite ist ein Netz aus Strahlen um das Fenster
function* bt2UBug({ S, W, g, teile }) {
  const { put, beide } = S, Pi = Math.PI, pr = q => {
    const s = Math.sin(q), c = Math.max(1e-4, Math.cos(q)), n = bt2N([3.6 * 0.8696 * c ** -0.1304 * s, 0, -1.5 * 0.9524 * Math.max(1e-4, s) ** -0.0476 * c]);
    return [1.5 * s ** 0.9524, -4.4 - 3.6 * c ** 0.8696, n[0], n[2]];
  };
  const nor = (X, Y) => {
    const l = Math.hypot(X, Y) || 1, [, , a, b] = pr(Math.min(1, l) * Pi / 2);
    return [X / l * a, Y / l * a, b];
  }, dom = (X, Y, d = 0) => {
    const l = Math.hypot(X, Y), k = l || 1, [r, z, a, b] = pr(Math.min(1, l) * Pi / 2);
    return [X / k * (r + a * d), Y / k * (r + a * d), z + b * d];
  }, fd = (x, y) => {
    const r = Math.hypot(x, y) || 1e-6, q = Math.asin(Math.min(1, (r / 1.5) ** 1.05)) * 2 / Pi;
    return [q * x / r, q * y / r];
  };
  const BO = [0];
  for (let i = 1; i <= 60; i++) {
    const a = pr((1 - (i - 1) / 60) * Pi / 2), b = pr((1 - i / 60) * Pi / 2);
    BO.push(BO[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1]));
  }
  const uv = (X, Y) => {
    const l = Math.min(1, Math.hypot(X, Y)), q = (1 - l) * 60, i = Math.min(59, Math.floor(q));
    return [(-4.4 - lerp(BO[i], BO[i + 1], q - i)) / 2.4, (Pi / 2 - Math.atan2(Y, X)) * 1.5 / 2.4];
  };
  // Flaeche auf der Kuppel mit Normalen aus der Rechnung; aussen = -1 zeigt nach innen
  const netz = (N, M, fn, d, aus = 1) => {
    const o = bt2Fl(N, M, (i, j) => {
      const [X, Y] = fn(i, j);
      return [...dom(X, Y, d), ...uv(X, Y)];
    }, [0, 0, -aus]), G = o.attributes.normal;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
      const [X, Y] = fn(i, j), n = nor(X, Y);
      G.setXYZ(i * (M + 1) + j, n[0] * aus, n[1] * aus, n[2] * aus);
    }
    const I = o.index.array, P = o.attributes.position.array;
    for (let t = 0; t < I.length; t += 3) {
      const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3],
        n = bt2X([P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]]),
          m = [G.array[a], G.array[a + 1], G.array[a + 2]];
      if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) {
        const x = I[t + 1];
        I[t + 1] = I[t + 2];
        I[t + 2] = x;
      }
    }
    return o;
  };
  // Umriss des rechten Fensters (von vorne gesehen), Strahlen um seine Mitte
  const E = kb2Rund([[0.11, 0.0], [0.4, -0.08], [0.8, 0.02], [1.17, 0.28], [1.38, 0.68], [1.13, 0.93], [0.86, 0.82], [0.46, 0.56], [0.11, 0.33]].map(p => fd(...p)), 3),
    cx = E.reduce((s, p) => s + p[0], 0) / E.length, cy = E.reduce((s, p) => s + p[1], 0) / E.length,
      FI = [...mbLin(-Pi, Pi, 76).slice(0, -1), Math.atan2(1 - cy, -cx), Math.atan2(-1 - cy, -cx)].sort((a, b) => a - b);
  FI.push(FI[0] + 2 * Pi);
  const N = FI.length - 1;
  const strahl = a => {
    const x = Math.cos(a), y = Math.sin(a);
    let t = 0;
    for (let i = 0; i < E.length; i++) {
      const p = E[i], q = E[(i + 1) % E.length], ex = q[0] - p[0], ey = q[1] - p[1], de = x * ey - y * ex;
      if (Math.abs(de) < 1e-12) continue;
      const u = ((p[0] - cx) * ey - (p[1] - cy) * ex) / de, v = ((p[0] - cx) * y - (p[1] - cy) * x) / de;
      if (u > 0 && v >= -1e-9 && v <= 1 + 1e-9) t = Math.max(t, u);
    }
    const b = cx * x + cy * y, k = -b + Math.sqrt(b * b + 1 - cx * cx - cy * cy);
    return [t, x < 0 ? Math.min(k, -cx / x) : k, x, y];
  }, ST = FI.map(strahl), auf = (i, t) => {
    const [, , x, y] = ST[i];
    return [Math.max(0, cx + x * t), cy + y * t];
  };
  beide(W.haut, netz(N, 12, (i, j) => auf(i, lerp(ST[i][0], ST[i][1], (j / 12) ** 1.15)), 0));
  yield;
  beide(W.glas, netz(N, 4, (i, j) => auf(i, ST[i][0] * 0.998 * j / 4), -0.022));
  const rand = mbLin(0, 1, 68).slice(0, -1).map(t => {
    const a = strahl(-Pi + t * 2 * Pi);
    return [cx + a[2] * a[0], cy + a[3] * a[0]];
  });
  // Rahmen mit Bolzen, Laibung, schwere Braue darueber, Mittelrippe
  beide(W.satin, bt2Zug(rand.map(p => dom(...p, 0)), [[-0.05, -0.012], [-0.05, 0.016], [-0.034, 0.032], [0.026, 0.032], [0.042, 0.012], [0.042, -0.03]],
    { zu: true, auf: i => nor(...rand[i]) }));
  beide(W.matt, bt2Fl(rand.length, 1, (i, j) => dom(...rand[i % rand.length], j ? -0.17 : 0.005), [0, 0, -1]));
  {
    const D = bt2Dreh([[0.0125, 0], [0.0125, 0.006], [0.007, 0.009], [0, 0.009]], 8);
    for (let i = 0; i < rand.length; i += 3) {
      const [x, y] = rand[i], k = 1 + 0.004 / Math.hypot(x - cx, y - cy);
      bt2AnB(S, W.metall, D, dom(cx + (x - cx) * k, cy + (y - cy) * k, 0.031), nor(x, y));
    }
  }
  {
    const P = [[0.05, 0.385], [0.22, 0.495], [0.46, 0.665], [0.7, 0.84], [0.92, 0.975], [1.13, 1.02], [1.3, 0.92], [1.42, 0.7]].map(p => fd(...p)),
      L = bt2Weg(P.map(p => [p[0], p[1], 0]), 30);
    beide(W.haut, bt2UV(bt2Zug(L.map(p => dom(p[0], p[1], 0)), [[-0.085, -0.02], [-0.07, 0.05], [-0.035, 0.066], [0.05, 0.035], [0.1, -0.02]],
      { auf: i => nor(L[i][0], L[i][1]), mass: i => {
      const t = i / 30, k = Math.min(1, 0.45 + t * 2.5, 0.12 + (1 - t) * 2.2);
      return [k, k];
    } }), 0.42, 0.1));
    beide(W.weiss, bt2Zug(L.slice(3, 24).map(p => dom(p[0], p[1], 0)), [[-0.067, 0.05], [-0.065, 0.0575], [-0.044, 0.0685], [-0.038, 0.064]],
      { auf: i => nor(L[i + 3][0], L[i + 3][1]), mass: i => {
      const k = Math.min(1, 0.45 + (i + 3) / 30 * 2.5);
      return [k, k];
    } }));
  }   // Lichtband unter der Kante der Braue
  {
    const L = mbLin(1, -0.62, 40);
    put(W.satin, bt2Zug(L.map(y => dom(1e-5, y, 0)), [[-0.062, -0.02], [-0.045, 0.024], [-0.02, 0.036], [0.02, 0.036], [0.045, 0.024], [0.062, -0.02]],
      { auf: i => nor(1e-5, L[i]), mass: i => {
      const k = Math.min(1, i / 6 + 0.1, (40 - i) / 12 + 0.1);
      return [k, k];
    } }));
  }
  yield;
  // Vier Torpedoklappen, Suchscheinwerfer
  for (const [x, y] of [[0.4, -0.46], [0.86, -0.4]]) {
    const kl = (m, L, D) => {
      const o = bt2Fl(28, L.length - 1, (i, j) => {
        const a = i / 28 * 2 * Pi, p = fd(x + L[j] * Math.cos(a), y + L[j] * Math.sin(a));
        return dom(...p, D[j]);
      }, [0, 0, -1]);
      beide(m, o);
    };
    kl(W.satin, [0, 0.07, 0.15, 0.163, 0.168], [0.019, 0.019, 0.019, 0.015, -0.004]);
    kl(W.tief, [0.164, 0.186], [0.006, 0.006]);
    kl(W.matt, [0.183, 0.186, 0.214, 0.219], [-0.004, 0.014, 0.014, -0.004]);
    const p = fd(x, y + 0.2);
    bt2AnB(S, W.metall, bt2Q(0.12, 0.05, 0.03, 0.006), dom(...p, 0.012), nor(...p));
  }
  for (const s of [-1, 1]) {
    const x = s * 0.6, y = -0.25, p = dom(...fd(x, y));
    bt2Strahler(S, W, x, y - 0.02, p[2] - 0.07, 0.095, -0.05, s * -0.06);
    put(W.haut, bt2Haut([0, 0.1, 0.35, 0.7, 1], 16, (t, a) => {
      const r = 0.094 * Math.sqrt(Math.max(0, 1 - t ** 2));
      return [x * (1 + 0.1 * t) + r * Math.cos(a), y - 0.02 - 0.04 * t + r * Math.sin(a), p[2] + t * 0.5];
    }));
  }
  yield;
  // ---- Zentrale: Innenschale, Boden, Schott mit runder Tuer, Pulte, Sitze, Deckentafel, Leitungen; Licht eingerechnet
  const I = kb2Sammler(), F = (c, hell = 0) => ({ color: new THREE.Color(c), hell }), C = { wand: F(0x3e454c), boden: F(0x2a2d31), pult: F(0x343a40), dunkel: F(0x15181b),
    bahn: F(0x5c4a38), wange: F(0x30281f), schale: F(0x26292d), metall: F(0x596067), lampe: F(0xfff1dc, 1.9), rotL: F(0xff2a14, 1.6), blau: F(0x7fd4ff, 1.1),
      gelbL: F(0xffb04a, 1.2) }, inn = z => {
    const c = clamp01((-4.4 - z) / 3.6) ** 1.15, q = Math.acos(Math.min(1, c));
    return Math.max(0.05, pr(q)[0] - 0.17);
  };
  {
    const o = netz(N, 7, (i, j) => auf(i, lerp(ST[i][0], ST[i][1], j / 7)), -0.17, -1);
    I.put(C.wand, o);
    I.nimm(C.wand, I.spiegel(o));
  }
  const BO1 = -0.92, hb = z => Math.sqrt(Math.max(0.0004, inn(z) ** 2 - BO1 ** 2));
  I.put(C.boden, bt2Fl(14, 10, (i, j) => {
    const z = lerp(-6.75, -4.55, i / 14);
    return [(j / 5 - 1) * hb(z), BO1, z];
  }, [0, 1, 0]));
  I.put(C.wand, bt2Fl(5, 40, (i, j) => {
    const a = j / 20 * Pi, r = 1.34 * i / 5;
    return [r * Math.cos(a), r * Math.sin(a), -4.56];
  }, [0, 0, -1]));
  {
    const t = [0, -0.14, -4.56];
    I.put(C.pult, bt2Dreh([[0.5, -0.05], [0.57, -0.05], [0.57, 0.0], [0.5, 0.0]].map(([r, z]) => [r, z]), 32, "z"), ...t);
    I.put(C.metall, bt2Dreh([[0, -0.09], [0.36, -0.07], [0.48, -0.035], [0.49, 0], [0, 0]], 32, "z"), ...t);
    I.put(C.dunkel, bt2Zug(Array.from({ length: 24 }, (_, i) => [0.17 * Math.cos(i / 12 * Pi), 0.17 * Math.sin(i / 12 * Pi), -0.14]), bt2Kreis(0.013, 6),
      { zu: true, weich: true, auf: [0, 0, 1] }), ...t);
    for (let i = 0; i < 3; i++) I.put(C.dunkel, bt2Stab([-0.17 * Math.cos(i * Pi / 3), -0.17 * Math.sin(i * Pi / 3), -0.14],
      [0.17 * Math.cos(i * Pi / 3), 0.17 * Math.sin(i * Pi / 3), -0.14], 0.009, 6), ...t);
    I.put(C.rotL, bt2Dreh([[0, -0.07], [0.04, -0.06], [0.05, 0], [0, 0]], 14, "z"), 0, 0.62, -4.56);
    for (let i = 0; i < 12; i++) I.put(C.pult, bt2Q(0.05, 0.03, 0.03, 0.006), 0.6 * Math.cos(i / 6 * Pi), -0.14 + 0.6 * Math.sin(i / 6 * Pi), -4.575, 0, 0, i / 6 * Pi);
  }
  yield;
  const P = bt2SitzTeile();
  yield;
  for (const s of [-1, 1]) {
    put(W.bild, bt2Tafel(0.52, 0.33, s < 0 ? bt2Uv(0, 0, 512, 320) : bt2Uv(512, 256, 512, 256)), s * 0.9, 0.36, -4.66, 0, Pi + s * 0.25, 0);
    I.put(C.dunkel, bt2Q(0.57, 0.38, 0.05, 0.012), s * 0.9, 0.36, -4.625, 0, s * 0.25, 0);
    put(W.bild, bt2Tafel(0.24, 0.24, s < 0 ? bt2Uv(512, 0, 256, 256) : bt2Uv(768, 0, 256, 256)), s * 0.86, 0.0, -4.66, 0, Pi + s * 0.25, 0);
    I.put(C.dunkel, bt2Q(0.28, 0.28, 0.05, 0.01), s * 0.86, 0.0, -4.625, 0, s * 0.25, 0);
    I.put(C.pult, bt2Q(0.34, 0.62, 1.05, 0.03), s * 0.98, -0.63, -5.25, 0, s * 0.04, 0);
    put(W.bild, bt2Tafel(0.9, 0.2, bt2Uv(0, 328, 512, 176)), s * 0.985, -0.255, -5.25, -Pi / 2, 0, s * Pi / 2);
    I.put(C.dunkel, bt2Q(0.05, 0.3, 0.8, 0.01), s * 1.13, 0.0, -5.25, 0, s * 0.03, s * 0.14);
    put(W.bild, bt2Tafel(0.7, 0.22, bt2Uv(512, 256, 512, 256)), s * 1.095, 0.0, -5.25, 0, -s * Pi / 2, 0);
    I.put(C.lampe, bt2Q(0.07, 0.02, 1.5, 0.006), s * 0.42, 1.135, -5.45);
    for (const y of [0.98, 1.05]) I.put(C.metall, bt2Stab([s * (0.86 - (y - 0.98) * 1.2), y - 0.02, -4.56], [s * (0.66 - (y - 0.98) * 1.2), y - 0.02, -6.3], 0.018, 6));
    yield;
    bt2Sitz(I, C, s * 0.47, BO1, -6.02, { P });
    yield;
  }
  I.put(C.dunkel, bt2Q(0.62, 0.05, 0.9, 0.012), 0, 1.13, -5.5);
  put(W.bild, bt2Tafel(0.56, 0.5, bt2Uv(0, 328, 512, 176)), 0, 1.1, -5.7, Pi / 2, 0, 0);
  yield;
  for (const a of [-0.95, -0.48, 0, 0.48, 0.95]) {
    const r = 0.93, x = r * Math.sin(a), z = -5.98 - r * Math.cos(a);
    I.put(C.pult, bt2Q(0.42, 0.5, 0.26, 0.02), x, -0.66, z, 0, -a, 0);
    I.put(C.dunkel, bt2Q(0.38, 0.025, 0.24, 0.006), x, -0.4, z, 0.25, -a, 0);
    I.put(C.dunkel, bt2Q(0.36, 0.2, 0.025, 0.008), x * 1.06, -0.27, z - 0.07 * Math.cos(a), -0.3, -a, 0);
    put(W.bild, bt2Tafel(0.33, 0.17, a ? bt2Uv(512, 256, 512, 256) : bt2Uv(0, 0, 512, 320)), x * 1.045, -0.268, z - 0.054 * Math.cos(a), -0.3, -a, 0);
    for (let i = 0; i < 4; i++) I.put([C.blau, C.gelbL, C.rotL, C.blau][i], bt2Q(0.02, 0.008, 0.02, 0.002), x + (i - 1.5) * 0.07 * Math.cos(a), -0.383,
      z + 0.05 + (i - 1.5) * 0.07 * Math.sin(a));
  }
  // Steuerhoerner (drehen mit dem Ruder)
  const st = [];
  for (const s of [-1, 1]) {
    const H = new THREE.Group(), T = kb2Sammler();
    H.position.set(s * 0.47, -0.1, -6.52);
    H.rotation.x = -0.35;
    const D = new THREE.Group();
    H.add(D);
    T.put(W.zier, bt2Rohr([[-0.13, 0.09, 0.02], [-0.15, 0.0, 0.01], [-0.1, -0.05, 0], [0, -0.03, 0], [0.1, -0.05, 0], [0.15, 0.0, 0.01], [0.13, 0.09, 0.02]], 0.014, 22,
      7));
    T.put(W.zier, bt2Dreh([[0, -0.03], [0.035, -0.03], [0.035, 0.012], [0, 0.015]], 14, "z"), 0, -0.02, 0);
    T.fertig(D);
    g.add(H);
    st.push(D);
    I.put(C.dunkel, bt2Stab([s * 0.47, -0.12, -6.54], [s * 0.47, -0.4, -6.72], 0.022, 8));
  }
  teile.steuer = st;
  yield;
  {
    const L = [[0.42, 1.02, -6.0, 1, 0.92, 0.78], [-0.42, 1.02, -6.0, 1, 0.92, 0.78], [0.42, 1.02, -5.0, 0.8, 0.72, 0.6], [-0.42, 1.02, -5.0, 0.8, 0.72, 0.6],
      [0, 0.0, -6.7, 0.1, 0.32, 0.42], [0.8, 0.2, -4.95, 0.12, 0.3, 0.38], [-0.8, 0.2, -4.95, 0.12, 0.3, 0.38], [0, 0.5, -4.8, 0.3, 0.04, 0.02]],
        o = yield* bt2Backen(I, L, [0.1, 0.11, 0.13]), m = new THREE.MeshBasicMaterial({ vertexColors: true }), n = new THREE.Mesh(o, m);
    m.userData.name = "zentrale";
    g.add(n);
    teile.innen = m;
    yield;
  }
}
// Turm als Fluegelprofil mit weichem Fuss, Tiefenruder als spitze Fledermausfluegel, Bruecke, Luke, Sehrohr, Schnorchel, Funkmast, Leitern, Handlaeufe, Klampen, Lichter
function* bt2UTurm({ S, W, g, hu }) {
  const { put, beide } = S, Pi = Math.PI, pn = c => (1.45 * Math.max(0, Math.sqrt(c) * 0.99 - 0.42 * c - 0.57 * c * c) / 0.531) ** 0.82, YT = 3.2,
    fuss = y => Math.exp(-Math.max(0, y - 1.56) / 0.15), t01 = y => (y - 1.45) / (YT - 1.45), LE = y => lerp(-3.05, -2.32, t01(y)) - 0.55 * fuss(y),
      TE = y => lerp(0.75, 0.42, t01(y)) + 0.95 * fuss(y), hw = y => lerp(0.45, 0.365, t01(y)) + 0.15 * fuss(y);
  // tu(y, c, s, d): Punkt auf der Turmwand, c = Lage zwischen Vorderkante (0) und Hinterkante (1), s = Seite; cz(y, z) = c zu z
  const tu = (y, c, s = 1, d = 0) => [s * (hw(y) * pn(c) + d), y, lerp(LE(y), TE(y), c)], cz = (y, z) => clamp01((z - LE(y)) / (TE(y) - LE(y)));
  {
    const Y = [1.2, 1.4, 1.56, 1.6, 1.65, 1.71, 1.78, 1.88, 2.02, 2.3, 2.6, 2.9, 3.1, YT], n = Y.length - 1,
      U = [...Y.map((_, i) => i), n + 0.25, n + 0.5, n + 0.75, n + 1, n + 1.5, n + 2];
    put(W.haut, bt2Haut(U, 52, (u, a) => {
      const y0 = Y[Math.min(n, u)], c = (1 - Math.cos(a)) / 2, p = tu(y0, c, Math.sin(a) >= 0 ? 1 : -1);
      if (Math.abs(Math.sin(a)) < 1e-9) p[0] = 0;
      const m = (LE(YT) + TE(YT)) / 2;
      if (u > n) {
        const q = Math.min(1, u - n) * Pi / 2, e = u > n + 1 ? (u - n - 1) : 0, k = (1 - 0.13 * (1 - Math.cos(q))) * (1 - e),
          kz = (1 - 0.02 * (1 - Math.cos(q))) * (1 - e);
        p[0] *= k;
        p[2] = m + (p[2] - m) * kz;
        p[1] = YT + 0.045 * Math.sin(q);
      }
      return [...p, p[2] / 2.4, p[1] / 2.4];
    }));
  }
  yield;
  const YO = YT + 0.045;
  // Fensterschlitze vorne (bernstein), Fledermaus, Kanten- und Schweissnaht
  for (const s of [1, -1]) {
    const w = (c, y) => tu(y, c, s), r = [s, 0, -0.6], U = mbLin(0.02, 0.2, 14), y = c => 2.79 + 0.75 * c;
    put(W.satin, bt2Leiste(w, U, y, 0.1, 0.006, r, 0.12));
    put(W.gelb, bt2Leiste(w, U.slice(1, -1), y, 0.045, 0.011, r, 0.15));
    put(W.matt, bt2Leiste(w, mbLin(0.004, 0.99, 40), 1.98, 0.014, 0.007, [s, 0, 0]));
    const o = new THREE.ShapeGeometry(new THREE.Shape(bt2Fleder(0.86).map(p => new THREE.Vector2(...p)))), q = o.attributes.position;
    o.deleteAttribute("normal");
    for (let i = 0; i < q.count; i++) {
      const Y = 2.7 + q.getY(i), z = -1.02 - s * q.getX(i);
      q.setXYZ(i, ...tu(Y, cz(Y, z), s, 0.0045));
    }
    o.computeVertexNormals();
    o.userData.grad = 0;
    put(W.zier, o);
  }
  // Tiefenruder
  {
    const xs = s => lerp(0.26, 1.72, s), vk = s => -2.36 + 0.98 * s ** 1.3, hk = s => {
      const q = Math.min(2.9999, s * 3) % 1;
      return lerp(-0.98, -1.2, s) - 0.2 * (s < 1 ? Math.sin(q * Pi) ** 0.8 : 0);
    }, yw = s => 2.2 + 0.1 * Math.sin(s * Pi * 0.75), pf = c => 1.45 * Math.max(0, Math.sqrt(c) * 0.99 - 0.42 * c - 0.57 * c * c), T = s => lerp(0.085, 0.022, s),
      fl = (s, c, o) => [xs(s), yw(s) + o * T(s) * pf(c), lerp(vk(s), hk(s), c)],
        U = [0, ...[1, 2, 3].flatMap(k => [0.04, 0.12, 0.25, 0.4, 0.5, 0.6, 0.75, 0.88, 0.96, 1].map(q => (k - 1 + q) / 3))];
    U.push(1.0001);
    beide(W.haut, bt2Haut(U, 22, (s, a) => {
      const e = s > 1;
      s = Math.min(1, s);
      const c = (1 - Math.cos(a)) / 2, p = fl(s, e ? lerp(0.4, 0.6, c) : c, e ? 0 : Math.sin(a) >= 0 ? 1 : -1);
      return [...p, p[2] / 2.4, p[0] / 2.4];
    }));
    for (const o of [1, -1]) for (const k of [1 / 3, 2 / 3, 1]) beide(W.satin, bt2Zug(mbLin(0, 1, 12).map(t => {
      const p = fl(k * (0.06 + 0.94 * t), lerp(0.16, 0.97, t ** 0.9), o);
      p[1] += o * 0.002;
      return p;
    }), bt2Kreis(0.011, 6), { weich: true, mass: i => [1.2 - i * 0.06, 0.8 - i * 0.04] }));
    beide(W.satin, bt2Dreh([[0.12, 0], [0.12, 0.03], [0.09, 0.05], [0, 0.05]], 24, "x"), tu(2.2, cz(2.2, -1.85))[0] - 0.02, 2.2, -1.85);
    beide(W.rot, bt2Q(0.03, 0.02, 0.05, 0.006), 1.715, 2.27, -1.33);
  }
  yield;
  // ---- Turmdach: Bruecke mit Suell und kleiner Scheibe, Luke mit Handrad, Reling
  {
    const zB = -1.76, ov = (r, k = 1) => Array.from({ length: 32 }, (_, i) => {
      const a = i / 16 * Pi;
      return [0.25 * r * Math.cos(a) * (1 - 0.12 * Math.sin(-a) * k), zB + 0.4 * r * Math.sin(a)];
    });
    put(W.satin, bt2Zug(ov(1).map(([x, z]) => [x, YO, z]), [[-0.018, -0.02], [-0.018, 0.075], [-0.006, 0.088], [0.012, 0.088], [0.022, 0.07], [0.022, -0.02]],
      { zu: true }));
    bt2Matte(S, W.tief, ov(0.97), YO - 0.004, 0.008);
    put(W.metall, bt2Q(0.24, 0.02, 0.12, 0.006), 0, YO + 0.02, zB - 0.24);
    put(W.gelb, bt2Q(0.18, 0.006, 0.03, 0.002), 0, YO + 0.033, zB - 0.25);
    put(W.metall, bt2Stab([0, YO, zB - 0.02], [0, YO + 0.17, zB - 0.02], 0.012, 8));
    put(W.matt, bt2Dreh([[0, 0.16], [0.05, 0.165], [0.055, 0.18], [0.04, 0.2], [0, 0.205]], 16), 0, YO, zB - 0.02);
    const A = mbLin(-1.25, 1.25, 20), P = (a, t) => [0.25 * Math.sin(a) * (1 - 0.1 * t), YO + 0.085 + 0.17 * t, zB - 0.4 * Math.cos(a) + 0.09 * t];
    put(W.glas, bt2Fl(20, 2, (i, j) => P(A[i], j / 2), [0, 0.2, -1]));
    put(W.metall, bt2Zug(A.map(a => P(a, 1)), bt2Kreis(0.007, 6), { weich: true }));
    for (const a of [-1.25, 0, 1.25]) put(W.metall, bt2Stab(P(a, 0), P(a, 1), 0.006, 6));
  }
  const luke = (x, y, z, r) => {
    put(W.satin, bt2Dreh([[r + 0.04, -0.03], [r + 0.04, 0.02], [r + 0.02, 0.032], [r, 0.032]], 32), x, y, z);
    put(W.haut, bt2Dreh([[r - 0.006, 0.02], [r - 0.006, 0.042], [r - 0.03, 0.055], [0.06, 0.066], [0, 0.066]], 32), x, y, z);
    put(W.metall, bt2Zug(Array.from({ length: 20 }, (_, i) => [r * 0.42 * Math.cos(i / 10 * Pi), 0.105, r * 0.42 * Math.sin(i / 10 * Pi)]), bt2Kreis(0.009, 6),
      { zu: true, weich: true }), x, y, z);
    for (const a of [0, 1.05, 2.1]) put(W.metall,
      bt2Stab([-r * 0.42 * Math.cos(a), 0.103, -r * 0.42 * Math.sin(a)], [r * 0.42 * Math.cos(a), 0.103, r * 0.42 * Math.sin(a)], 0.006, 6), x, y, z);
    put(W.metall, bt2Stab([0, 0.06, 0], [0, 0.11, 0], 0.016, 8), x, y, z);
    put(W.metall, bt2Q(0.12, 0.05, 0.07, 0.01), x, y + 0.035, z + r + 0.02);
  };
  luke(0, YO, -1.0, 0.235);
  for (const z of [-3.86, 2.7]) luke(0, hu(z, 0)[1], z, 0.27);
  // Sehrohr, Schnorchel, Funkmast
  {
    const h = (x, z, r, k = 2.2) => put(W.satin, bt2Haut([0, 0.6, 1, 1.0001], 20, (t, a) => {
      const e = t > 1 ? 0 : 1, q = lerp(1.35, 1, t);
      return [x + r * q * Math.cos(a) * e, YO - 0.01 + 0.2 * Math.min(1, t), z + r * q * (Math.sin(a) > 0 ? k : 1) * Math.sin(a) * e];
    }));
    h(0, -0.68, 0.085);
    put(W.metall, bt2Stab([0, YO, -0.68], [0, 3.86, -0.68], 0.048, 16));
    put(W.satin, bt2Haut([0, 0.08, 0.5, 0.92, 1], 20, (t, a) => {
      const e = t === 0 || t === 1 ? 0.6 : 1;
      return [0.062 * Math.cos(a) * e, 3.83 + 0.26 * t, -0.69 + 0.075 * Math.sin(a) * e];
    }));
    put(W.satin, bt2Dreh([[0, 0], [0.037, 0], [0.036, 0.006], [0, 0.007]], 16), 0, 4.09, -0.69);
    put(W.glas, bt2Dreh([[0, -0.004], [0.03, 0], [0.03, 0.02]], 16, "z"), 0, 3.99, -0.772);
    put(W.gelb, bt2Q(0.045, 0.045, 0.006, 0.002), 0, 3.99, -0.764);
    h(0, -0.27, 0.1);
    put(W.satin, bt2Stab([0, YO, -0.27], [0, 3.62, -0.27], 0.062, 16));
    put(W.matt, bt2Dreh([[0.062, 0], [0.1, 0.03], [0.108, 0.07], [0.1, 0.13], [0.07, 0.165], [0, 0.175]], 22), 0, 3.6, -0.27);
    for (let i = 0; i < 3; i++) put(W.metall, bt2Dreh([[0.106, 0.045 + i * 0.026], [0.112, 0.048 + i * 0.026], [0.112, 0.054 + i * 0.026], [0.104, 0.057 + i * 0.026]],
      22), 0, 3.6, -0.27);
    put(W.matt, bt2Stab([0, YO - 0.03, 0.06], [0, 3.7, 0.06], 0.022, 10, 0.016));
    put(W.metall, bt2Stab([0, 3.7, 0.06], [0, 4.3, 0.06], 0.008, 6, 0.003));
    for (const [y, l] of [[3.5, 0.2], [3.62, 0.15]]) put(W.metall, bt2Stab([-l, y, 0.06], [l, y, 0.06], 0.007, 6));
    put(W.weiss, bt2Dreh([[0.016, 0], [0.024, 0.012], [0.022, 0.034], [0, 0.044]], 12), 0, 3.7, 0.06);
  }
  yield;
  // ---- Leitern beidseits vom Wasser bis aufs Dach, Handlaeufe um den Turm, Reling, Klampen, kleine Lichter
  for (const s of [-1, 1]) {
    const z = -0.62, tr = (a, b, aus) => put(W.metall, bt2Rohr([a, aus(a), aus(b), b], 0.0105, 10, 6));
    for (let y = 1.86; y < 3.15; y += 0.25) {
      const f = zz => tu(y, cz(y, zz), s, -0.006);
      tr(f(z - 0.14), f(z + 0.14), p => [p[0] + s * 0.075, p[1], p[2]]);
    }
    for (let p = 0.52; p < 1.5; p += 0.165) {
      const f = zz => hu(zz, s * p, -0.006);
      tr(f(z - 0.14), f(z + 0.14), q => [q[0] + Math.sin(s * p) * 0.075, q[1] + Math.cos(p) * 0.075, q[2]]);
    }
    yield;
  }
  for (const [y, a, e] of [[2.03, 0.05, 0.93], [3.03, 0.06, 0.9]]) {
    const c = mbLin(a, e, 16), P = [...c.map(v => tu(y, v, 1, 0.045)), [0, y, lerp(LE(y), TE(y), 1) + 0.05], ...c.slice().reverse().map(v => tu(y, v, -1, 0.045)),
      [0, y, LE(y) - 0.05]], L = bt2Weg(P, 90, true);
    if (y < 2.5) { put(W.metall, bt2Zug(L, bt2Kreis(0.011, 6), { zu: true, weich: true })); } else {
      const Q = L.filter(p => p[2] > -1.55);
      const i0 = Q.findIndex((p, i) => i && Math.hypot(p[0] - Q[i - 1][0], p[2] - Q[i - 1][2]) > 0.4), O = i0 > 0 ? [...Q.slice(i0), ...Q.slice(0, i0)] : Q;
      put(W.metall, bt2Zug(O, bt2Kreis(0.011, 6), { weich: true }));
    }
    for (const v of [0.12, 0.3, 0.5, 0.7, 0.86]) if (y < 2.5 || v > 0.4) for (const s of [-1, 1]) put(W.metall,
      bt2Stab(tu(y, v, s, -0.01), tu(y, v, s, 0.045), 0.008, 6));
  }
  for (const s of [-1, 1]) {
    for (const [a, e] of [[1.5, 5.0]]) {
      const L = mbLin(a, e, 14), p = 0.225 * s, o = (z, d) => hu(z, p * (1 + 0), d);
      put(W.metall, bt2Rohr([o(a, 0), o(a + 0.06, 0.24), ...L.slice(1, -1).map(z => o(z, 0.3)), o(e - 0.06, 0.24), o(e, 0)], 0.0105, 50, 6));
      for (const z of [2.2, 2.9, 3.6, 4.3]) put(W.metall, bt2Stab(o(z, -0.005), o(z, 0.3), 0.008, 6));
    }
    {
      const o = (z, d) => hu(z, 0.215 * s, d);
      put(W.metall, bt2Rohr([o(-4.25, 0), o(-4.2, 0.2), o(-3.95, 0.25), o(-3.6, 0.25), o(-3.5, 0.2), o(-3.46, 0)], 0.0105, 20, 6));
    }
    for (const z of [-3.62, 1.72, 4.75]) {
      const p = hu(z, s * 0.13);
      bt2Klampe(S, W.metall, p[0], p[1] - 0.004, z, 0, 0.24);
    }
    const p = tu(2.42, 0.9, s);
    put(W.rot, bt2Q(0.02, 0.03, 0.05, 0.006), p[0] + s * 0.004, p[1], p[2]);
    for (const z of [-0.95, -0.29]) {
      const q = tu(1.74, cz(1.74, z), s, 0.006);
      put(W.weiss, bt2Q(0.012, 0.018, 0.09, 0.004), ...q);
    }
  }
  put(W.weiss, bt2Dreh([[0.016, 0], [0.026, 0.014], [0.022, 0.04], [0, 0.05]], 12), 0, YO, -2.22);
  put(W.metall, bt2Rohr([[0, 1.36, -4.62], [0, 1.3, -4.8], [0, 1.4, -4.86], [0, 1.45, -4.76]], 0.014, 10, 7));
}
