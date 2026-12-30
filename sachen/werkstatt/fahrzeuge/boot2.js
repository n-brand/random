// Boot 2: Einsatz-Schlauchboot mit Aluminiumrumpf, Geraetetraeger mit Radar und Scheinwerfern, zwei gefederten Sitzen. Lage: Wasserlinie auf y 0, vorne = -z (f =
// vorne, z = -f), x rechts. licht(k): 1 an (Vorgabe), 0 aus. Bausatz: kern/bootsbau.js.
// Aus dem Batverse hierher umgezogen (Nicolas 2026-12-31).
"use strict";

// Teil mit Achse y an die Stelle p setzen, Achse in Richtung n
const bt2An = (S, m, geo, p, n) => S.put(m, kb2Achse(geo, p, [p[0] + n[0], p[1] + n[1], p[2] + n[2]]));
// Rutschfester Belag: eingefraeste Rauten, Farbe und Relief
function bt2Belag(grund = "#17181a", linie = "#34373b") {
  const N = 256, z = (c, w, h, f, l, b) => {
    c.fillStyle = f;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = l;
    c.lineWidth = b;
    for (let i = -4; i <= 8; i++) {
      const q = i * w / 4;
      c.beginPath();
      c.moveTo(q, 0);
      c.lineTo(q + w / 2, h);
      c.moveTo(q, 0);
      c.lineTo(q - w / 2, h);
      c.stroke();
    }
  };
  const t = canvasTex(N, N, (c, w, h) => {
    z(c, w, h, grund, linie, 3);
    const r = rng(3);
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = `rgba(255,255,255,${r() * 0.05})`;
      c.fillRect(r() * w, r() * h, 2, 2);
    }
  });
  const d = bt2Grau(N);
  z(d, N, N, "#d0d0d0", "#202020", 5);
  return { map: t, normalMap: ofTextur(ofRelief(d, N, N, 2.2)[0], [1, 1], false) };
}
// ==== Boot 2 ==== Festrumpf-Schlauchboot: Aluminiumrumpf mit tiefem V, zwei Stufen, Schlauchkragen, Steuerkonsole, zwei gefederte Sitze, Geraetetraeger, Aussenborder
function* buildBoot2T() {
  const g = new THREE.Group(), teile = {}, S = kb2Sammler(), { put, beide } = S, Pi = Math.PI, naht = bt2LederNaht("#8b939b");
  yield;
  const raute = bt2Raute("#7d858d");
  yield;
  const belag = bt2Belag("#1c1e21", "#5c6168");
  yield;
  const tafel = canvasTex(1024, 512, (c, w, h) => {
    c.fillStyle = "#040506";
    c.fillRect(0, 0, w, h);
    bt2Karte(c, 0, 0, 512, 340, 23);
    c.save();
    c.translate(512, 0);
    c.fillStyle = "#07090b";
    c.fillRect(0, 0, 512, 340);
    c.strokeStyle = "rgba(255,70,50,.55)";
    c.lineWidth = 2;
    for (const r of [45, 90, 135]) {
      c.beginPath();
      c.arc(170, 178, r, 0, 7);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(35, 178);
    c.lineTo(305, 178);
    c.moveTo(170, 43);
    c.lineTo(170, 313);
    c.stroke();
    const s = c.createLinearGradient(170, 178, 280, 90);
    s.addColorStop(0, "rgba(255,80,50,0)");
    s.addColorStop(1, "rgba(255,80,50,.75)");
    c.fillStyle = s;
    c.beginPath();
    c.moveTo(170, 178);
    c.arc(170, 178, 135, -1.15, -0.45);
    c.fill();
    c.fillStyle = "#ff6a4a";
    for (const [x, y] of [[212, 120], [120, 235], [236, 190], [98, 132]]) c.fillRect(x, y, 8, 8);
    c.font = "600 26px 'Segoe UI', Arial, sans-serif";
    c.fillStyle = "#e8d9d4";
    [["KN", "00.0"], ["U/MIN", "0700"], ["TANK", "86 %"], ["TIEFE", "14.2 m"], ["KURS", "312°"]].forEach(([a, b], i) => {
      c.fillStyle = "#a07268";
      c.fillText(a, 330, 60 + i * 56);
      c.fillStyle = "#ffe9e2";
      c.fillText(b, 420, 60 + i * 56);
    });
    c.restore();
  });
  yield;
  const W = { schlauch: bt2Std(0x222427, { roughness: 0.6, bumpMap: mbTex("stoff", 1, 1), bumpScale: 0.25 }, 0.42, "schlauch"),
    gummi: bt2Std(0x0c0d0e, { roughness: 0.82 }, 0.25, "gummi"), band: bt2Std(0x5a6067, { roughness: 0.6 }, 0.5, "band"),
      alu: bt2Std(0xa3abb3, { metalness: 0.62, roughness: 0.42, bumpMap: mbTex("buerste", 1, 1), bumpScale: 0.35 }, 0.85, "alu"),
        satin: bt2Phy(0x14161a, { metalness: 0.5, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.25 }, 0.7, "satin"),
    lack: bt2Phy(0x08090b, { metalness: 0.35, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.1 }, 0.8, "lack"),
      matt: bt2Std(0x17181b, { metalness: 0.35, roughness: 0.6 }, 0.4, "matt"), zier: bt2Std(0x9aa1a8, { metalness: 0.95, roughness: 0.28 }, 0.95, "zier"),
        metall: bt2Std(0xb9bec4, { metalness: 1, roughness: 0.24 }, 0.95, "stahl"), belag: bt2Std(0xffffff, { ...belag, roughness: 0.85 }, 0.3, "belag"),
          seil: bt2Std(0x4a4e52, { roughness: 0.9 }, 0.3, "seil"), feuer: bt2Phy(0x7a0f10, { roughness: 0.35, clearcoat: 0.8 }, 0.6, "feuer"),
            kiste: bt2Std(0x3d4248, { roughness: 0.58 }, 0.45, "kiste"),
    wange: bt2Std(0x26282c, { map: naht, bumpMap: mbTex("leder", 1, 2), bumpScale: 0.5, roughness: 0.55 }, 0.45, "leder"),
      bahn: bt2Std(0x303338, { ...raute, roughness: 0.6 }, 0.4, "steppung"),
        glas: bt2Phy(0x12171a, { roughness: 0.04, transparent: true, opacity: 0.46, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 }, 1.1, "glas"),
          bild: bt2Std(0x020202, { emissive: 0xffffff, emissiveMap: tafel, emissiveIntensity: 0.9, roughness: 0.14 }, 0.5, "bild"),
    weiss: bt2Glut(0xe8f1ff, 3.2, 5, {}, "weiss"), rot: bt2Glut(0xff2010, 1.8, 3.2, {}, "rot"), gruen: bt2Glut(0x18ff5a, 1.5, 2.8, {}, "gruen") };
  W.schale = W.satin;
  W.keder = W.zier;
  W.bild.userData.em = [0.9, 0.85];
  yield;

  // ---- Schlauchkragen: Mittellinie vom rechten Heck um den Bug nach links hinten; tr(u, a, d) = Punkt auf dem Schlauch (a = 0 aussen, Pi / 2 oben), tn = Richtung nach aussen, uz(z) = Stelle rechts zu z
  const PR = [[0.905, 0.435, 2.98], [0.9, 0.43, 2.4], [0.895, 0.42, 1.2], [0.893, 0.42, 0], [0.872, 0.43, -1], [0.785, 0.465, -1.8], [0.575, 0.54, -2.5],
    [0.28, 0.63, -3.08], [0, 0.675, -3.355]], R0 = bt2Weg([...PR, ...PR.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z])], 128), n = 128,
      rad = z => z > 2.3 ? lerp(0.23, 0.08, clamp01((z - 2.3) / 0.68) ** 1.2) : lerp(0.23, 0.205, sst(-1.5, -3.2, z));
  const FR = R0.map((p, i) => {
    const a = R0[Math.max(0, i - 1)], b = R0[Math.min(n, i + 1)], T = bt2N([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), s = bt2N(bt2X(T, [0, 1, 0]));
    return { p, s, h: bt2X(s, T), r: rad(p[2]) };
  }), mix = (u, f) => {
    const i = Math.max(0, Math.min(n - 1, Math.floor(u))), t = u - i;
    return f(FR[i], FR[i + 1], t);
  };
  const tn = (u, a) => mix(u, (A, B, t) => [0, 1, 2].map(k => lerp(A.s[k], B.s[k], t) * Math.cos(a) + lerp(A.h[k], B.h[k], t) * Math.sin(a))),
    tr = (u, a, d = 0) => mix(u, (A, B, t) => {
    const q = tn(u, a), r = lerp(A.r, B.r, t) + d;
    return [0, 1, 2].map(k => lerp(A.p[k], B.p[k], t) + q[k] * r);
  }), uz = z => {
    let i = 0;
    while (i < n / 2 - 1 && R0[i + 1][2] > z) i++;
    return Math.min(n / 2, i + clamp01((R0[i][2] - z) / (R0[i][2] - R0[i + 1][2] || 1)));
  }, dm = R0.reduce((s, p, i) => i ? s + Math.hypot(...p.map((v, k) => v - R0[i - 1][k])) : 0, 0) / n;
  put(W.schlauch, bt2UV(bt2Zug(R0, bt2Kreis(1, 28), { weich: true, auf: i => FR[i].h, mass: i => [FR[i].r, FR[i].r] }), 4, 6));
  yield;
  // Nahtbaender quer, Scheuerleiste, Zierband, Trittflaechen, Kegelkappen
  const ring = (u, w, d, m = W.schlauch) => put(m, bt2UV(bt2Haut([-1, -0.86, 0.86, 1], 28, (v, a) => tr(u + v * w / dm / 2, a, Math.abs(v) > 0.9 ? -0.0006 : d)), 1, 6));
  for (const z of [2.28, 1.35, 0.3, -0.75, -1.7, -2.5]) {
    const u = uz(z);
    ring(u, 0.045, 0.0028);
    ring(n - u, 0.045, 0.0028);
  }
  ring(n / 2, 0.05, 0.0028);
  for (const u of [uz(2.62), uz(2.8)]) {
    ring(u, 0.02, 0.006, W.gummi);
    ring(n - u, 0.02, 0.006, W.gummi);
  }
  for (const u of [0, n]) bt2An(S, W.gummi, bt2Dreh([[0.088, -0.03], [0.088, 0.006], [0.07, 0.02], [0, 0.024]], 20), R0[u], [0, 0, 1]);
  yield;
  const lang = (m, u0, u1, a, Q, k = 1) => {
    const L = mbLin(u0, u1, Math.round((u1 - u0) / k));
    put(m, bt2Zug(L.map(u => tr(u, a, 0)), Q, { auf: i => bt2N(bt2X(tn(L[i], a), bt2N(tr(L[i] + 0.5, a).map((v, c) => v - tr(L[i] - 0.5, a)[c])))) }));
  }, us = uz(2.42);
  lang(W.gummi, us, n - us, -0.1, [[-0.006, -0.056], [0.013, -0.05], [0.024, -0.034], [0.015, -0.026], [0.015, -0.014], [0.026, -0.007], [0.026, 0.007], [0.015, 0.014],
    [0.015, 0.026], [0.024, 0.034], [0.013, 0.05], [-0.006, 0.056]]);
  yield;
  lang(W.band, us, n - us, 0.42, [[-0.004, -0.017], [0.0045, -0.013], [0.0045, 0.013], [-0.004, 0.017]]);
  lang(W.band, us, n - us, -0.55, [[-0.004, -0.011], [0.0045, -0.008], [0.0045, 0.008], [-0.004, 0.011]]);
  {
    const a = uz(-2.15), b = uz(-3.08), Q = (h, d) => [[-0.003, -h], [d, -h * 0.75], [d, h * 0.75], [-0.003, h]];
    for (const [x, y] of [[a, b], [n - b, n - a]]) {
      lang(W.gummi, x - 0.4, y + 0.4, 0.23, Q(0.021, 0.004));
      lang(W.weiss, x, y, 0.23, Q(0.011, 0.0085));
    }
  }   // Lichtschlitze am Bug
  yield;
  for (const [z0, z1] of [[1.95, 1.5], [0.75, 0.05], [-0.95, -1.45]]) {
    const a = uz(z0), b = uz(z1), G = bt2Fl(8, 6, (i, j) => {
      const u = lerp(a, b, [0, 0.012, 0.16, 0.33, 0.5, 0.67, 0.84, 0.988, 1][i]), q = lerp(1.12, 2.02, [0, 0.025, 0.25, 0.5, 0.75, 0.975, 1][j]),
        e = i === 0 || i === 8 || j === 0 || j === 6;
      return [...tr(u, q, e ? -0.0006 : 0.007), (u - a) * dm / 0.24, q * 0.23 / 0.24];
    }, [0, 1, 0]);
    put(W.belag, G);
    S.nimm(W.belag, S.spiegel(G));
  }
  // Halteleine mit Augen, Handgriffe, Ventile
  {
    const L = [], N = 17, u0 = uz(2.1), u1 = n - u0, D = bt2Dreh([[0.034, 0], [0.032, 0.005], [0.016, 0.007], [0.014, 0.016], [0, 0.018]], 14);
    for (let i = 0; i <= N; i++) {
      const u = lerp(u0, u1, i / N), a = 0.82;
      L.push(tr(u, a, 0.017));
      bt2An(S, W.gummi, D, tr(u, a, -0.001), tn(u, a));
      if (i < N) for (const t of [0.3, 0.7]) L.push(tr(u + (u1 - u0) / N * t, 0.7, 0.016));
    }
    put(W.seil, bt2Rohr(L, 0.0075, 150, 5));
  }
  yield;
  for (const z of [1.72, -0.35, -2.2]) {
    const u = uz(z), w = 0.075 / dm;
    beide(W.gummi, bt2Rohr([tr(u - w * 1.5, 1.62, 0), tr(u - w, 1.62, 0.036), tr(u, 1.62, 0.046), tr(u + w, 1.62, 0.036), tr(u + w * 1.5, 1.62, 0)], 0.0125, 14, 8));
    for (const s of [-1, 1]) bt2AnB(S, W.gummi, bt2Dreh([[0.034, 0], [0.03, 0.006], [0, 0.008]], 14), tr(u + s * w * 1.45, 1.62, -0.001), tn(u, 1.62));
  }
  for (const z of [2.12, -1.9]) bt2AnB(S, W.band, bt2Dreh([[0.03, 0], [0.03, 0.004], [0.022, 0.007], [0.021, 0.003], [0.013, 0.003], [0.012, 0.009], [0, 0.0095]], 18),
    tr(uz(z), 2.35, -0.001), tn(uz(z), 2.35));

  yield;
  // ---- Aluminiumrumpf: Kiel, Kimm, Bordwand bis unter den Schlauch, zwei Stufen, Spritzleisten, Schweissnaehte
  const ZS = -2.36, kiel = mbSanft([[-2.6, -0.42], [0.7, -0.42], [1.5, -0.395], [2.1, -0.3], [2.6, -0.09], [2.95, 0.15], [3.3, 0.478]]),
    kX = mbKurve([[-2.6, 0.77], [0, 0.772], [1, 0.72], [1.8, 0.565], [2.4, 0.35], [2.9, 0.14], [3.3, 0.004]]),
      kY = mbKurve([[-2.6, 0.02], [0, 0.03], [1, 0.075], [1.8, 0.175], [2.4, 0.3], [2.9, 0.41], [3.3, 0.492]]),
        boden = (f, t, h = 0) => [kX(f) * t, lerp(kiel(f), kY(f), t) + h * (1 - t ** 3), -f], S1 = t => 0.55 - 0.25 * t, S2 = t => -0.95 - 0.25 * t;
  for (const [a, b, h, N] of [[S1, () => 3.3, 0, 26], [S2, S1, 0.032, 8], [() => ZS, S2, 0.06, 8]]) {
    beide(W.alu, bt2Fl(N, 6, (i, j) => {
      const t = j / 6, f = lerp(a(t), b(t), h ? i / N : 1 - (1 - i / N) ** 1.4);
      return [...boden(f, t, h), f * 1.2, t * 2];
    }, [0.4, -1, 0]));
    if (!h || a === S2) beide(W.matt, bt2Fl(6, 1, (i, j) => boden(a(i / 6), i / 6, h + j * 0.032), [0, 0, 1]));
    for (const t of [0.4, 0.74]) beide(W.alu, bt2Zug(mbLin(a(t) + 0.02, h ? b(t) - 0.02 : 2.55, h ? 6 : 14).map(f => boden(f, t, h)),
      [[0.003, 0.01], [-0.04, 0.024], [0.003, -0.022]], { mass: i => {
      const k = h ? 1 : Math.min(1, (14 - i) / 6 + 0.05);
      return [k, k];
    } }));
  }
  {
    const F = mbLin(ZS, 3.3, 40), ob = f => tr(uz(-f), lerp(-1.98, -1.45, sst(2.5, 3.25, f)), -0.004);
    beide(W.alu, bt2Fl(40, 4, (i, j) => {
      const f = F[i], a = [kX(f), kY(f), -f], b = ob(f), t = j / 4;
      return [lerp(a[0], b[0], t) + 0.018 * 4 * t * (1 - t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), f * 1.2, t];
    }, [1, 0, 0]));
    beide(W.alu, bt2Zug(F.filter(f => f < 3.2).map(f => [kX(f) + 0.002, kY(f), -f]), bt2Kreis(0.0065, 5), { weich: true }));
    for (const f of [-1.7, -0.6, 0.5, 1.5]) {
      const a = [kX(f), kY(f), -f], b = ob(f);
      beide(W.alu, bt2Zug([0, 0.35, 0.7, 1].map(t => [lerp(a[0], b[0], t) + 0.0185 * 4 * t * (1 - t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]), bt2Kreis(0.0045, 5),
        { weich: true, auf: [0, 0, 1] }));
    }
    // Spiegel mit Ausschnitt fuer den Motor, Abflussklappen, Schleppaugen, Bugauge
    beide(W.alu, bt2Fl(8, 3, (i, j) => {
      const x = i / 8 * 0.8, t = Math.min(1, x / kX(ZS));
      return [x, lerp(lerp(kiel(ZS), kY(ZS), t) + 0.06 * (1 - t ** 3), x > 0.45 ? 0.4 : 0.36, j / 3), -ZS, x, j / 3];
    }, [0, 0, 1]));
    beide(W.alu, bt2Q(0.42, 0.24, 0.05, 0.012), 0.54, 0.39, -ZS - 0.026);
    put(W.alu, bt2Q(0.7, 0.13, 0.05, 0.01), 0, 0.3, -ZS - 0.026);
    beide(W.gummi, bt2Q(0.12, 0.07, 0.012, 0.004), 0.56, 0.16, -ZS + 0.006);
    beide(W.metall, bt2Rohr([[0.6, -0.1, -ZS - 0.01], [0.6, -0.1, -ZS + 0.045], [0.6, -0.04, -ZS + 0.045], [0.6, -0.04, -ZS - 0.01]], 0.0085, 10, 7));
    put(W.metall, bt2Rohr([[0, 0.02, -2.72], [0, 0.0, -2.86], [0, 0.075, -2.95], [0, 0.13, -2.88]], 0.011, 12, 8));
  }
  yield;
  // ---- Deck, Bugplattform mit Ankerkasten, Belag
  const dx = f => mix(uz(-f), (A, B, t) => lerp(A.p[0], B.p[0], t)) - 0.13, DY = 0.25, BY = 0.475, bx = f => Math.max(0.02, dx(f) - 0.02 + 0.1 * sst(2.3, 2.8, f));
  beide(W.matt, bt2Fl(16, 2, (i, j) => {
    const f = lerp(ZS, 2.05, i / 16);
    return [dx(f) * j / 2, DY, -f];
  }, [0, 1, 0]));
  beide(W.satin, bt2Fl(14, 3, (i, j) => {
    const f = lerp(1.9, 3.31, i / 14);
    return [bx(f) * j / 3, BY, -f];
  }, [0, 1, 0]));
  beide(W.satin, bt2Fl(3, 1, (i, j) => [bx(1.9) * i / 3, lerp(DY, BY, j), -1.9], [0, 0, 1]));
  put(W.metall, bt2Zug([[-bx(1.9), BY - 0.002, -1.898], [bx(1.9), BY - 0.002, -1.898]], bt2Kreis(0.008, 6), { weich: true }));
  {
    const eck = (P, r = 0.05) => kb2Ecken(P, r, 3);
    bt2Matte(S, W.belag, eck([[-0.62, -1.84], [0.62, -1.84], [0.67, -0.52], [-0.67, -0.52]]), DY + 0.001, 0.007);
    for (const s of [-1, 1]) bt2Matte(S, W.belag, eck([[s * 0.37, -0.46], [s * 0.68, -0.46], [s * 0.7, 2.02], [s * 0.37, 2.02]]), DY + 0.001, 0.007);
    bt2Matte(S, W.belag, eck([[-0.33, 0.36], [0.33, 0.36], [0.33, 0.6], [-0.33, 0.6]], 0.03), DY + 0.001, 0.007);
    bt2Matte(S, W.belag, eck([[-0.5, -1.98], [0.5, -1.98], [0.36, -2.4], [-0.36, -2.4]]), BY + 0.001, 0.007);
    put(W.metall, bt2Zug(eck([[-0.2, -2.46], [0.2, -2.46], [0.13, -2.72], [-0.13, -2.72]], 0.03).map(([x, z]) => [x, BY + 0.003, z]),
      [[-0.004, -0.003], [0.004, -0.003], [0.003, 0.003], [-0.003, 0.003]], { zu: true }));
    put(W.satin, bt2Q(0.42, 0.13, 0.012, 0.004), 0, 0.36, -1.893);
    put(W.metall, bt2Q(0.05, 0.02, 0.014, 0.004), 0, 0.4, -1.885);
  }
  yield;
  yield* bt2BootAufbau({ S, W, g, teile, DY, BY, ZS, tr, uz, n });
  // ---- Aussenborder
  const M = new THREE.Group(), P = new THREE.Group(), z = 2.52;
  {
    const A = kb2Sammler(), B = kb2Sammler();
    M.position.set(0, 0, z);
    const { prop } = yield* bt2Motor(A, W, { L: 0.84 });
    yield;
    A.fertig(M);
    P.position.set(0, prop[0], prop[1] - 0.05);
    bt2Schraube(B, W.metall, 0.172, 1, 4);
    B.fertig(P);
    M.add(P);
    g.add(M);
    bt2Halter(S, W, 0, -ZS - z - 0.05, z);
    for (const s of [-1, 1]) put(W.gummi, bt2Rohr([[s * 0.05, 0.4, z - 0.14], [s * 0.12, 0.45, z - 0.22], [s * 0.2, 0.4, z - 0.27], [s * 0.24, 0.27, z - 0.3]], 0.018, 12,
      7));
  }
  yield;
  S.fertig(g);
  const licht = bt2Licht([W.weiss, W.rot, W.gruen, W.bild]), steuer = teile.rad;
  return { g, ruder: w => {
    M.rotation.y = -w * 0.45;
    steuer.rotation.z = w * 1.9;
  }, schraube: dw => { P.rotation.z += dw; }, licht };
}
// Aufbau von Boot 2: Steuerkonsole mit Scheibe, Steuerrad (teile.rad) und zwei Bildschirmen, gefederte Sitze, Geraetetraeger, Kiste, Anker, Paddel, Klampen, Tau
function* bt2BootAufbau({ S, W, g, teile, DY, BY, ZS, tr, uz, n }) {
  const { put, beide } = S, Pi = Math.PI, yt = z => z > 0.08 ? 1.22 - (z - 0.08) * 1.4545 : 1.22 - (0.08 - z) * 0.3, wm = t => lerp(0.3, 0.335, t),
    zv = t => lerp(-0.38, -0.29, t ** 1.3), zh = t => lerp(0.24, 0.3, t);
  // ---- Konsole: Mantel, Deckplatte mit Knick (Ablage vorne, Pult hinten), Fussleiste
  put(W.satin, bt2Haut([0, 0.15, 0.4, 0.7, 0.92, 1], 48, (t, a) => {
    const m = (zv(t) + zh(t)) / 2, h = (zh(t) - zv(t)) / 2, z = m + h * bt2Pot(Math.sin(a), 0.24);
    return [wm(t) * bt2Pot(Math.cos(a), 0.24), lerp(DY, yt(z), t), z];
  }));
  {
    const m = (zv(1) + zh(1)) / 2, h = (zh(1) - zv(1)) / 2 * 0.985, X = z => wm(1) * 0.985 * Math.max(0, 1 - Math.abs((z - m) / h) ** 8.33) ** 0.12,
      G = (L, r) => put(W.matt, bt2Fl(L.length - 1, 8, (i, j) => {
      const z = L[i], q = j / 4 - 1, e = Math.abs(q) > 0.99 || L[i] <= m - h + 1e-6 || L[i] >= m + h - 1e-6;
      return [X(z) * (Math.abs(q) > 0.99 ? q : q * 1.3), yt(z) + (e ? -0.01 : 0.007), z];
    }, r));
    G([-1, -0.995, -0.97, -0.9, -0.7, -0.4, 0].map(v => v ? m + (v < 0 ? h : 0.075) * v : 0.08), [0, 1, -0.2]);
    G([0.08, 0.14, 0.2, 0.25, m + h * 0.97, m + h * 0.995, m + h], [0, 0.6, 0.8]);
  }
  put(W.gummi, bt2Zug(Array.from({ length: 28 }, (_, i) => {
    const a = i / 28 * Pi * 2;
    return [0.306 * bt2Pot(Math.cos(a), 0.24), DY + 0.03, -0.07 + 0.317 * bt2Pot(Math.sin(a), 0.24)];
  }), [[-0.004, -0.03], [0.008, -0.03], [0.008, 0.026], [0.002, 0.034], [-0.004, 0.034]], { zu: true }));
  yield;
  // Pult: pk(x, v, d) = Stelle auf der schraegen Flaeche (v nach oben, d davor)
  const th = 0.602, pk = (x, v, d = 0.007) => [x, 1.06 + 0.824 * v + 0.5665 * d, 0.19 - 0.5665 * v + 0.824 * d],
    auf = (m, geo, x, v, d) => put(m, geo, ...pk(x, v, d), -th, 0, 0);
  for (const [x, uv] of [[-0.148, bt2Uv(0, 0, 512, 340)], [0.148, bt2Uv(512, 0, 512, 340)]]) {
    auf(W.lack, bt2Q(0.28, 0.194, 0.024, 0.008), x, 0.072, 0.014);
    auf(W.bild, bt2Tafel(0.252, 0.166, uv), x, 0.072, 0.0275);
    for (let i = 0; i < 5; i++) auf(W.zier, bt2Q(0.018, 0.006, 0.004, 0.001), x - 0.05 + i * 0.025, -0.019, 0.0265);
  }
  for (let i = 0; i < 8; i++) {
    const x = (i < 4 ? -0.27 : 0.15) + (i % 4) * 0.04;
    auf(W.zier, bt2Dreh([[0.0125, -0.003], [0.0125, 0.003], [0.007, 0.006], [0, 0.006]], 10, "z"), x, -0.095, 0.008);
    put(W.matt, bt2Stab(pk(x, -0.095, 0.01), pk(x, -0.095 + (i % 3 ? 0.008 : -0.008), 0.034), 0.0035, 6, 0.005));
  }
  auf(W.rot, bt2Dreh([[0.012, 0], [0.012, 0.006], [0, 0.01]], 12, "z"), 0.25, -0.145, 0.008);
  {
    const y = yt(-0.02) + 0.006;
    put(W.metall, bt2Dreh([[0.045, 0], [0.043, 0.012], [0.034, 0.018]], 18), 0, y, -0.03);
    put(W.lack, bt2Dreh([[0.034, 0.016], [0.032, 0.032], [0.02, 0.045], [0, 0.05]], 18), 0, y, -0.03);
  }
  // Steuerrad mit Drehknauf, Saeule
  {
    const p = pk(0, -0.09, 0.15), R = new THREE.Group(), D = new THREE.Group(), T = kb2Sammler(),
      Kr = r => Array.from({ length: 36 }, (_, i) => [r * Math.cos(i / 18 * Pi), r * Math.sin(i / 18 * Pi), 0]);
    R.position.set(...p);
    R.rotation.x = -th;
    R.add(D);
    g.add(R);
    teile.rad = D;
    T.put(W.gummi, bt2Zug(Kr(0.165), bt2Kreis(0.015, 8), { zu: true, weich: true, auf: [0, 0, 1] }));
    for (const a of [Pi / 2, Pi / 2 + 2.1, Pi / 2 - 2.1]) T.put(W.metall,
      bt2Zug(mbLin(0.03, 0.157, 4).map((r, i) => [r * Math.cos(a), r * Math.sin(a), -0.014 + i * 0.0035]), bt2Eck(0.034, 0.007, 0.003, 1),
        { auf: [0, 0, 1], mass: i => [1.1 - i * 0.13, 1] }));
    T.put(W.matt, bt2Dreh([[0, -0.03], [0.036, -0.03], [0.042, -0.012], [0.04, 0.004], [0.028, 0.012], [0, 0.013]], 20, "z"));
    T.put(W.matt, bt2Dreh([[0.012, 0.01], [0.01, 0.022], [0.018, 0.03], [0.02, 0.045], [0.012, 0.056], [0, 0.057]], 12, "z"), 0.115, 0.115, 0);
    T.fertig(D);
    put(W.matt, bt2Stab(pk(0, -0.09, 0.13), pk(0, -0.09, 0), 0.03, 14, 0.042));
  }
  // Gashebel rechts, Feuerloescher links, Fledermaus vorne, Haltebuegel, Scheibe
  {
    put(W.satin, bt2Q(0.07, 0.15, 0.13, 0.015), 0.352, 0.94, 0.17);
    put(W.metall, bt2Dreh([[0.03, -0.01], [0.03, 0.01], [0.022, 0.016], [0, 0.017]], 16, "x"), 0.392, 0.985, 0.17);
    put(W.metall, bt2Stab([0.402, 0.985, 0.17], [0.405, 1.13, 0.13], 0.0085, 8, 0.007));
    put(W.gummi, bt2Stab([0.36, 1.135, 0.129], [0.45, 1.135, 0.129], 0.015, 10));
    put(W.feuer, bt2Dreh([[0, 0], [0.05, 0], [0.056, 0.012], [0.056, 0.27], [0.045, 0.31], [0.02, 0.33], [0, 0.33]], 20), -0.395, 0.42, -0.06);
    put(W.matt, bt2Dreh([[0.02, 0.325], [0.02, 0.36], [0, 0.365]], 12), -0.395, 0.42, -0.06);
    put(W.matt, bt2Q(0.016, 0.014, 0.1, 0.003), -0.395, 0.79, -0.04);
    for (const y of [0.5, 0.66]) put(W.metall, bt2Dreh([[0.0575, y], [0.0585, y], [0.0585, y + 0.02], [0.0575, y + 0.02]], 20), -0.395, 0, -0.06);
    put(W.matt, bt2Q(0.03, 0.25, 0.05, 0.004), -0.338, 0.58, -0.06);
    const o = new THREE.ExtrudeGeometry(new THREE.Shape(bt2Fleder(0.42).map(p => new THREE.Vector2(...p))), { depth: 0.008, bevelEnabled: false });
    o.userData.grad = 0;
    put(W.band, o, 0, 0.74, -0.3275, -0.09, Pi, 0);
    put(W.satin, bt2Q(0.36, 0.2, 0.01, 0.004), 0, 0.44, -0.362, -0.06);
    put(W.metall, bt2Q(0.06, 0.018, 0.012, 0.004), 0, 0.52, -0.364, -0.06);
    put(W.metall, bt2Rohr([[0.352, 0.72, -0.05], [0.366, 0.8, -0.05], [0.368, 1.2, -0.035], [0.35, 1.42, -0.02], [0.27, 1.5, -0.07], [0, 1.52, -0.15],
      [-0.27, 1.5, -0.07], [-0.35, 1.42, -0.02], [-0.368, 1.2, -0.035], [-0.366, 0.8, -0.05], [-0.352, 0.72, -0.05]], 0.0135, 70, 8));
    for (const s of [-1, 1]) for (const y of [0.72, 1.14]) put(W.metall, bt2Q(0.036, 0.034, 0.05, 0.006), s * 0.346, y, -0.045);
    const sf = a => {
      const x = 0.312 * bt2Pot(Math.sin(a), 0.42), z = 0.045 - 0.3 * Math.max(0, Math.cos(a)) ** 0.42;
      return [x, yt(z) + 0.006, z];
    }, so = a => {
      const p = sf(a), c = Math.cos(a);
      return [p[0] * 0.95, p[1] + lerp(0.13, 0.31, c ** 0.7), p[2] + 0.115 * c];
    }, A = mbLin(-Pi / 2, Pi / 2, 36), P = (a, t) => {
      const p = sf(a), q = so(a);
      return [0, 1, 2].map(k => lerp(p[k], q[k], t));
    };
    put(W.glas, bt2Fl(36, 3, (i, j) => P(A[i], j / 3), [0, 0.2, -1]));
    put(W.gummi, bt2Zug(A.map(so), bt2Kreis(0.0075, 6), { weich: true }));
    put(W.gummi, bt2Zug(A.map(sf), bt2Eck(0.018, 0.016, 0.004, 1), {}));
  }
  yield;
  // ---- Zwei Sitze auf Federbeinen, Haltebuegel hinter der Lehne
  const K = [bt2Polster([[0, -0.27, 0.585, 0.155, 0.12, 0.01], [0.15, -0.13, 0.62, 0.182, 0.14, 0.03], [0.33, 0.05, 0.615, 0.205, 0.13, 0.05],
    [0.5, 0.21, 0.6, 0.2, 0.12, 0.045]], { n: 8 }),
      bt2Polster([[0, 0.19, 0.58, 0.19, 0.07, 0.03], [0.16, 0.235, 0.735, 0.208, 0.085, 0.075], [0.34, 0.272, 0.912, 0.208, 0.08, 0.08],
        [0.47, 0.305, 1.035, 0.168, 0.07, 0.03]], { n: 9, r0: 0.03 })];
  yield;
  for (const z of [0.81, 1.62]) {
    bt2Sitz(S, W, 0, DY, z, { P: K, fuss: false });
    const ring = (m, U, f) => put(m, bt2Haut(U, 20, (t, a) => {
      const [w, l, y, dz = 0] = f(t);
      return [w * bt2Pot(Math.cos(a), 0.5), DY + y, z + dz + l * bt2Pot(Math.sin(a), 0.5)];
    }));
    put(W.metall, bt2Q(0.36, 0.014, 0.5, 0.004), 0, DY + 0.015, z);
    for (const s of [-1, 1]) put(W.matt, bt2Q(0.03, 0.02, 0.5, 0.004), s * 0.15, DY + 0.03, z);
    ring(W.satin, [0, 0.02, 0.5, 0.98, 1], t => [t === 1 || t === 0 ? 0 : lerp(0.14, 0.108, t), t === 1 || t === 0 ? 0 : lerp(0.19, 0.145, t), 0.03 + 0.25 * t, -0.02]);
    ring(W.gummi, mbLin(0, 1, 12), t => {
      const k = Math.round(t * 12) % 2 ? 0.1 : 0.084;
      return [k, k + 0.035, 0.275 + 0.12 * t, -0.02];
    });
    ring(W.satin, [0, 0.03, 0.4, 0.9, 1], t => [t === 1 || t === 0 ? 0 : lerp(0.12, 0.165, t), t === 1 || t === 0 ? 0 : lerp(0.16, 0.225, t), 0.39 + 0.115 * t,
      -0.02 + 0.01 * t]);
    const a = [0, DY + 0.075, z + 0.235], b = [0, DY + 0.46, z + 0.2], F = mbLin(0, 1, 60).map(t => {
      const q = t * 6.5 * Pi * 2, m = lerp(0.12, 0.86, t);
      return [lerp(a[0], b[0], m) + 0.037 * Math.cos(q), lerp(a[1], b[1], m), lerp(a[2], b[2], m) + 0.037 * Math.sin(q)];
    });
    put(W.zier, bt2Zug(F, bt2Kreis(0.0058, 5), { weich: true }));
    put(W.metall, bt2Stab(a, b, 0.012, 8));
    put(W.matt, bt2Stab(a, [0, lerp(a[1], b[1], 0.45), lerp(a[2], b[2], 0.45)], 0.023, 12));
    for (const p of [a, b]) put(W.matt, bt2Stab([-0.05, p[1], p[2]], [0.05, p[1], p[2]], 0.014, 8));
    put(W.matt, bt2Q(0.09, 0.05, 0.09, 0.01), 0, DY + 0.052, z + 0.2);
    put(W.metall, bt2Rohr([[0.15, DY + 0.72, z + 0.3], [0.185, DY + 0.8, z + 0.375], [0.17, DY + 0.95, z + 0.425], [0, DY + 0.985, z + 0.44],
      [-0.17, DY + 0.95, z + 0.425], [-0.185, DY + 0.8, z + 0.375], [-0.15, DY + 0.72, z + 0.3]], 0.012, 30, 8));
    yield;
  }
  // ---- Geraetetraeger: Rohrbuegel, Streben, Plattform mit Radar, Scheinwerfer, Kamera, Antennen, Positionslichter
  {
    const H = [[0.6, DY, 2.24], [0.605, 0.8, 2.2], [0.58, 1.38, 2.14], [0.5, 1.7, 2.09], [0.34, 1.79, 2.07]],
      rohr = (P, r = 0.021, k = 24) => put(W.matt, bt2Rohr(P, r, k, 10));
    rohr([...H, [0, 1.805, 2.065], ...H.slice().reverse().map(([x, y, z]) => [-x, y, z])], 0.0225, 70);
    for (const s of [-1, 1]) {
      rohr([[s * 0.592, 1.2, 2.162], [s * 0.6, 0.85, 2.26], [s * 0.6, 0.5, 2.36]], 0.017, 10);
      put(W.metall, bt2Dreh([[0.05, 0], [0.05, 0.008], [0.03, 0.014], [0.024, 0.03]], 16), s * 0.6, DY, 2.24);
      put(W.metall, bt2Dreh([[0.034, 0], [0.034, 0.008], [0.019, 0.02]], 14), s * 0.6, 0.508, 2.36);
    }
    rohr([[-0.588, 1.3, 2.15], [0, 1.3, 2.15], [0.588, 1.3, 2.15]], 0.015, 6);
    for (const x of [-0.3, 0.3]) rohr([[x, 1.3, 2.15], [x, 1.56, 2.11], [x, 1.79, 2.07]], 0.012, 6);
    put(W.satin, bt2Q(0.66, 0.018, 0.27, 0.006), 0, 1.836, 2.08);
    put(W.satin, bt2Dreh([[0, 0], [0.2, 0], [0.212, 0.018], [0.214, 0.06], [0.206, 0.1], [0.17, 0.138], [0.1, 0.158], [0, 0.163]], 32), 0, 1.847, 2.08);
    put(W.zier, bt2Dreh([[0.2135, 0.034], [0.2165, 0.036], [0.2165, 0.044], [0.2135, 0.046]], 32), 0, 1.847, 2.08);
    yield;
    for (const x of [-0.42, -0.17, 0.17, 0.42]) {
      bt2Strahler(S, W, x, 1.685, 1.985, 0.062, 0.1);
      put(W.matt, bt2Q(0.03, 0.1, 0.05, 0.004), x, 1.75, 2.035);
    }
    bt2Strahler(S, W, 0, 1.69, 2.15, 0.05, 0.12, Pi);
    put(W.matt, bt2Q(0.024, 0.09, 0.04, 0.004), 0, 1.76, 2.1);
    put(W.satin, bt2Dreh([[0.05, 0.09], [0.055, 0.075], [0.05, 0.065], [0.03, 0.06]].reverse(), 18), 0, 1.7, 1.99);
    put(W.lack, bt2Dreh([[0, -0.056], [0.03, -0.048], [0.05, -0.026], [0.057, 0], [0.05, 0.028], [0.03, 0.048], [0, 0.056]], 20), 0, 1.71, 1.985);
    put(W.zier, bt2Dreh([[0.024, 0.049], [0.024, 0.06], [0.018, 0.06], [0.017, 0.054], [0, 0.054]], 16, "z"), 0, 1.7, 1.985, 0.15, Pi);
    for (const s of [-1, 1]) {
      put(W.matt, bt2Dreh([[0.02, -0.03], [0.02, 0.05], [0.012, 0.07], [0, 0.07]], 12), s * 0.515, 1.72, 2.12);
      put(W.matt, bt2Rohr([[s * 0.515, 1.78, 2.12], [s * 0.545, 2.1, 2.2], [s * 0.6, 2.62, 2.42]], 0.0055, 14, 6, { mass: i => [1 - i / 20, 1 - i / 20] }));
      put(W.matt, bt2Q(0.05, 0.075, 0.1, 0.01), s * 0.625, 1.4, 2.13);
      put(s < 0 ? W.rot : W.gruen, bt2Q(0.014, 0.05, 0.075, 0.005), s * 0.655, 1.4, 2.12);
    }
    put(W.metall, bt2Stab([0.27, 1.845, 2.14], [0.27, 1.88, 2.14], 0.01, 8));
    put(W.satin, bt2Dreh([[0, 0], [0.035, 0], [0.04, 0.012], [0.03, 0.03], [0, 0.036]], 18), 0.27, 1.88, 2.14);
    put(W.matt, bt2Stab([-0.27, 1.845, 2.14], [-0.27, 2.12, 2.14], 0.008, 8));
    put(W.weiss, bt2Dreh([[0.014, 0], [0.018, 0.012], [0.018, 0.035], [0.013, 0.045], [0, 0.045]], 14), -0.27, 2.12, 2.14);
    put(W.matt, bt2Dreh([[0.019, 0.045], [0.018, 0.052], [0, 0.056]], 14), -0.27, 2.12, 2.14);
  }
  yield;
  // ---- Transportkiste mit Gurten, Tau, Paddel, Anker, Poller, Klampen
  {
    const z = -1.04, y = DY + 0.008;
    put(W.kiste, bt2Q(0.84, 0.235, 0.42, 0.02), 0, y + 0.1175, z);
    put(W.kiste, bt2Q(0.86, 0.105, 0.44, 0.022), 0, y + 0.2975, z);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) if (i !== 1 && i !== 5) put(W.kiste, bt2Q(0.04, 0.2, 0.014, 0.004), -0.36 + i * 0.12, y + 0.115, z + s * 0.2125);
    for (const x of [-0.24, 0.24]) {
      for (const s of [-1, 1]) {
        put(W.zier, bt2Q(0.055, 0.075, 0.014, 0.004), x, y + 0.235, z + s * 0.222);
        put(W.matt, bt2Q(0.04, 0.03, 0.02, 0.004), x, y + 0.25, z + s * 0.226);
      }
      put(W.band, bt2Zug([[x * 1.42, y + 0.001, z + 0.235], [x * 1.42, y + 0.2, z + 0.232], [x * 1.42, y + 0.34, z + 0.228], [x * 1.42, y + 0.358, z + 0.2],
        [x * 1.42, y + 0.358, z - 0.2], [x * 1.42, y + 0.34, z - 0.228], [x * 1.42, y + 0.2, z - 0.232], [x * 1.42, y + 0.001, z - 0.235]],
          [[-0.02, -0.002], [0.02, -0.002], [0.02, 0.002], [-0.02, 0.002]], { auf: i => [0, i > 2 && i < 5 ? 1 : 0.02, i < 3 ? 1 : i > 4 ? -1 : 0] }));
    }
    for (const s of [-1, 1]) put(W.gummi, bt2Rohr([[s * 0.42, y + 0.2, z - 0.08], [s * 0.455, y + 0.19, z - 0.06], [s * 0.455, y + 0.19, z + 0.06],
      [s * 0.42, y + 0.2, z + 0.08]], 0.011, 12, 7));
    for (let i = 0; i < 3; i++) put(W.kiste, bt2Q(0.8, 0.012, 0.05, 0.004), 0, y + 0.353, z - 0.12 + i * 0.12);
  }
  {
    const L = mbLin(0, 1, 110).map(t => {
      const q = t * 5 * Pi * 2, r = 0.165 - 0.045 * Math.abs(((t * 5) % 2) - 1);
      return [-0.44 + r * Math.cos(q), DY + 0.017 + t * 0.042, -1.6 + r * Math.sin(q)];
    });
    put(W.seil, bt2Zug(L, bt2Kreis(0.0105, 6), { weich: true }));
  }
  for (const s of [-1, 1]) {
    const x = s * 0.655, y = 0.53;
    put(W.zier, bt2Stab([x, y, 1.3], [x, y, 0.02], 0.0145, 10));
    put(W.gummi, bt2Stab([x, y - 0.05, 1.31], [x, y + 0.05, 1.31], 0.015, 8));
    put(W.matt, bt2Haut([0, 0.04, 0.3, 0.7, 0.94, 1], 16, (t, a) => {
      const w = t === 1 ? 0.02 : lerp(0.02, 0.085, Math.sin(Math.min(1, t * 1.9) * Pi / 2)) * (t > 0.9 ? 0.9 : 1);
      return [x + s * 0.004 + 0.007 * Math.sin(a), y + w * Math.cos(a), 0.05 - 0.44 * t];
    }));
    for (const z of [0.95, 0.2]) put(W.gummi, bt2Q(0.05, 0.06, 0.035, 0.008), x + s * 0.012, y, z);
  }
  {
    const y = BY + 0.012, bl = (p, q, r) => {
      const o = bt2Geo([...p, ...q, ...r], [0, 0, 1, 0, 1, 1], [0, 1, 2]);
      return o;
    };
    put(W.zier, bt2Zug([[-0.06, y + 0.045, -2.14], [-0.1, y + 0.05, -2.3], [-0.115, y + 0.05, -2.62], [-0.115, y + 0.05, -2.7]], bt2Eck(0.014, 0.034, 0.004, 1), {}));
    for (const s of [-1, 1]) put(W.zier, bt2Zug([[-0.06 + s * 0.012, y + 0.04, -2.13], [-0.06 + s * 0.06, y + 0.034, -2.24], [-0.06 + s * 0.085, y + 0.02, -2.4]],
      [[-0.045, -0.003], [0.045, -0.003], [0.045, 0.003], [-0.045, 0.003]], { mass: i => [1 - i * 0.44, 1] }));
    put(W.zier, bt2Stab([-0.24, y + 0.035, -2.125], [0.12, y + 0.035, -2.125], 0.009, 8));
  }
  put(W.metall, bt2Dreh([[0.055, 0], [0.055, 0.008], [0.03, 0.016], [0.028, 0.1], [0.04, 0.112], [0.036, 0.126], [0, 0.13]], 18), 0, BY, -2.86);
  put(W.metall, bt2Stab([-0.085, BY + 0.07, -2.86], [0.085, BY + 0.07, -2.86], 0.0095, 8));
  for (const s of [-1, 1]) {
    bt2Klampe(S, W.metall, s * 0.33, BY, -2.32, s * 0.5, 0.17);
    bt2Klampe(S, W.metall, s * 0.42, 0.51, -ZS + 0.024, Pi / 2, 0.15);
  }
}
