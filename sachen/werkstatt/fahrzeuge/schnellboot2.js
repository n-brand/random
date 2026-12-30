// Schnellboot 2: Rennboot mit scharfem Bug, Holzdeck, vier Sportsitzen und zwei grossen Aussenbordern. Lage: Wasserlinie auf y 0, vorne = -z (f = vorne, z = -f), x
// rechts. licht(k): 1 an (Vorgabe), 0 aus. Bausatz: kern/bootsbau.js.
// Aus dem Batverse hierher umgezogen (Nicolas 2026-12-31).
"use strict";

const bt2Scheibe = (r, [a, b, c, d], seg = 28) => {
  const g = new THREE.CircleGeometry(r, seg), U = g.attributes.uv;
  for (let i = 0; i < U.count; i++) U.setXY(i, lerp(a, c, U.getX(i)), lerp(b, d, U.getY(i)));
  return g;
};
// Schriftzug auf durchsichtigem Grund (als Maske), Farbe kommt vom Werkstoff
const bt2Schrift = (text, w = 1024, h = 128, font = "300 92px 'Segoe UI', Arial, sans-serif", ab = 26) => {
  const t = canvasTex(w, h, c => {
    c.fillStyle = "#000";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#fff";
    c.font = font;
    c.textBaseline = "middle";
    let b = -ab;
    for (const z of text) b += c.measureText(z).width + ab;
    let x = (w - b) / 2;
    for (const z of text) {
      c.fillText(z, x, h / 2 + 4);
      x += c.measureText(z).width + ab;
    }
  });
  t.colorSpace = THREE.NoColorSpace;
  return t;
};
// Holz: Maserung in ein Rechteck zeichnen (laengs = waagrecht)
function bt2Maser(c, x, y, w, h, r, [R, G, B]) {
  const k = 0.82 + r() * 0.4;
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = `rgb(${R * k | 0},${G * k | 0},${B * k | 0})`;
  c.fillRect(x, y, w, h);
  for (let i = 0; i < h * 1.1; i++) {
    const yy = y + r() * h, a = 0.05 + r() * 0.2, l = w * (0.25 + r() * 0.9), xx = x + r() * w - l * 0.4, d = (r() - 0.5) * 5;
    c.strokeStyle = r() < 0.62 ? `rgba(18,7,4,${a})` : `rgba(190,110,60,${a * 0.62})`;
    c.lineWidth = 0.6 + r() * 1.7;
    c.beginPath();
    c.moveTo(xx, yy);
    c.bezierCurveTo(xx + l * 0.3, yy + d, xx + l * 0.6, yy - d, xx + l, yy + d * 0.4);
    c.stroke();
  }
  c.fillStyle = "rgba(10,4,2,.4)";
  for (let i = 0; i < h * 1.4; i++) c.fillRect(x + r() * w, y + r() * h, 5 + r() * 16, 0.9);
  c.restore();
}
// ==== Schnellboot 2 ====
// Rundinstrument in ein Quadrat zeichnen: Skala bis max, Zeiger bei wert
function bt2Uhr(c, x, y, s, max, schritt, wert, text, rot = 1) {
  const r = s / 2, W = v => (0.75 + 1.5 * v / max) * Math.PI;
  c.save();
  c.translate(x + r, y + r);
  c.fillStyle = "#07080a";
  c.beginPath();
  c.arc(0, 0, r, 0, 7);
  c.fill();
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `600 ${s * 0.1}px 'Segoe UI', Arial, sans-serif`;
  c.strokeStyle = "#c33a22";
  c.lineWidth = s * 0.02;
  if (rot < 1) {
    c.beginPath();
    c.arc(0, 0, r * 0.88, W(max * rot), W(max));
    c.stroke();
  }
  for (let v = 0, i = 0; v <= max + 1e-6; v += schritt / 5, i++) {
    const a = W(v), g = i % 5 === 0;
    c.strokeStyle = g ? "#f3e6c4" : "#a8987a";
    c.lineWidth = s * (g ? 0.014 : 0.007);
    c.beginPath();
    c.moveTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
    c.lineTo(Math.cos(a) * r * (g ? 0.78 : 0.85), Math.sin(a) * r * (g ? 0.78 : 0.85));
    c.stroke();
    if (g && s > 150) {
      c.fillStyle = "#f3e6c4";
      c.fillText(String(Math.round(v)), Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62);
    }
  }
  c.fillStyle = "#c9a14a";
  c.font = `600 ${s * 0.085}px 'Segoe UI', Arial, sans-serif`;
  c.fillText(text, 0, r * 0.45);
  const a = W(wert);
  c.strokeStyle = "#ff8a2a";
  c.lineWidth = s * 0.022;
  c.beginPath();
  c.moveTo(-Math.cos(a) * r * 0.14, -Math.sin(a) * r * 0.14);
  c.lineTo(Math.cos(a) * r * 0.76, Math.sin(a) * r * 0.76);
  c.stroke();
  c.fillStyle = "#2a2622";
  c.beginPath();
  c.arc(0, 0, r * 0.1, 0, 7);
  c.fill();
  c.restore();
}
function* buildSchnellboot2T() {
  const g = new THREE.Group(), A = {}, S = kb2Sammler(), { put, beide } = S, r17 = rng(17);
  const planken = canvasTex(1024, 512, (c, w, h) => {
    for (let i = 0; i < 8; i++) {
      bt2Maser(c, 0, i * h / 8, w, h / 8, r17, [82, 39, 23]);
      c.fillStyle = "#cdb583";
      c.fillRect(0, (i + 1) * h / 8 - 5, w, 5);
      c.fillStyle = "rgba(20,8,4,.55)";
      c.fillRect(0, (i + 1) * h / 8 - 6.4, w, 1.4);
      c.fillRect(0, i * h / 8, w, 1.4);
    }
  });
  yield;
  const bohle = canvasTex(1024, 256, (c, w, h) => bt2Maser(c, 0, 0, w, h, r17, [70, 32, 18]));
  yield;
  const tafel = canvasTex(1024, 512, (c, w, h) => {
    c.fillStyle = "#050607";
    c.fillRect(0, 0, w, h);
    bt2Uhr(c, 0, 0, 256, 60, 10, 0, "KNOTEN");
    bt2Uhr(c, 256, 0, 256, 7, 1, 0.7, "U/MIN x1000", 0.86);
    [["TANK", 0.8], ["ÖL", 0.55], ["VOLT", 0.6], ["TRIMM", 0.3]].forEach(([t, v], i) => bt2Uhr(c, i * 128, 256, 128, 1, 0.5, v, t));
    bt2Karte(c, 512, 0, 512, 320);
    c.fillStyle = "#0b0d10";
    c.fillRect(0, 384, 512, 128);
    c.fillStyle = "#e9c877";
    c.font = "300 74px 'Segoe UI', Arial, sans-serif";
    c.textBaseline = "middle";
    c.fillText("21:47", 24, 448);
    c.font = "300 34px 'Segoe UI', Arial, sans-serif";
    c.fillStyle = "#cfd6dc";
    c.fillText("KURS 312°", 250, 428);
    c.fillText("TIEFE 14,2 m", 250, 474);
  });
  yield;
  const naht = bt2LederNaht();
  yield;
  const raute = bt2Raute();
  yield;
  const W = { lack: bt2Phy(0x050608, { metalness: 0.3, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.025 }, 0.85, "lack"),
    matt: bt2Std(0x131417, { metalness: 0.35, roughness: 0.55 }, 0.4, "matt"), zier: bt2Std(0xd9ac4e, { metalness: 1, roughness: 0.22 }, 1.15, "gold"),
      metall: bt2Std(0xc4c8cd, { metalness: 1, roughness: 0.17 }, 1, "stahl"),
    planken: bt2Phy(0xffffff, { map: planken, roughness: 0.45, clearcoat: 1, clearcoatRoughness: 0.05 }, 0.45, "planken"),
      bohle: bt2Phy(0xffffff, { map: bohle, roughness: 0.45, clearcoat: 1, clearcoatRoughness: 0.05 }, 0.45, "bohle"),
        fuge: bt2Std(0xc9b180, { roughness: 0.55 }, 0.3, "fuge"),
    wange: bt2Std(0x33271f, { map: naht, bumpMap: mbTex("leder", 1, 2), bumpScale: 0.5, roughness: 0.5 }, 0.5, "leder"),
      bahn: bt2Std(0x40312a, { ...raute, roughness: 0.55 }, 0.45, "steppung"), innen: bt2Std(0x1a1614, { roughness: 0.62, bumpMap: mbTex("leder", 6, 6), bumpScale: 0.5 },
        0.35, "innen"),
    glas: bt2Phy(0x1b2226, { roughness: 0.03, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 }, 1.1, "glas"),
      bild: bt2Std(0x020202, { emissive: 0xffffff, emissiveMap: tafel, emissiveIntensity: 0.85, roughness: 0.12 }, 0.5, "bild"),
    weiss: bt2Glut(0xe8f1ff, 3.2, 5, {}, "weiss"), rot: bt2Glut(0xff2010, 1.8, 3.2, {}, "rot"), gruen: bt2Glut(0x18ff5a, 1.5, 2.8, {}, "gruen"),
      warm: bt2Glut(0xffb45a, 1.3, 2.4, {}, "warm") };
  W.schale = W.bohle;
  W.keder = W.zier;
  W.bild.userData.em = [0.85, 0.8];
  yield;

  // ---- Linien: Kiel, Kimm (Knick zwischen Boden und Bordwand), Rand (Oberkante der Bordwand); hinten faellt der Rand auf die Badeplattform ab
  const ZS = -3.42, kiel = mbSanft([[-4, -0.55], [0.5, -0.55], [1.5, -0.535], [2.3, -0.455], [2.9, -0.28], [3.3, -0.06], [3.62, 0.24], [3.84, 0.58], [4, 0.94]]),
    kX = mbKurve([[-4, 1.02], [-2, 1.09], [-0.5, 1.08], [0.6, 0.985], [1.6, 0.77], [2.5, 0.465], [3.2, 0.215], [3.7, 0.062], [4, 0.004]]),
      kY = mbKurve([[-4, -0.1], [-2, -0.1], [-0.5, -0.08], [0.6, -0.03], [1.6, 0.085], [2.5, 0.275], [3.2, 0.5], [3.7, 0.755], [4, 0.95]]);
  const rX0 = mbKurve([[-4, 1.0], [-3.2, 1.08], [-2, 1.152], [-0.8, 1.183], [0.3, 1.158], [1.3, 1.035], [2.2, 0.795], [3, 0.475], [3.6, 0.198], [4, 0.014]]),
    rY0 = mbKurve([[-4, 0.655], [-3, 0.7], [-2, 0.75], [-1, 0.805], [0, 0.862], [1, 0.915], [2, 0.955], [3, 0.975], [4, 0.965]]);
  const rX = f => rX0(f) - (f < -3.8 ? 0.16 * (1 - Math.sqrt(Math.max(0, 1 - ((-3.8 - f) / 0.2) ** 2))) : 0), rY = f => rY0(f) - 0.38 * bt2S5((-2.8 - f) / 0.74),
    flach = f => 0.055 * sst(3.5, 2, f), bauch = f => lerp(0.022, -0.06, sst(-1.5, 2.6, f)) * sst(4, 3, f);
  // Sicke: Knick in der Bordwand, darueber lehnt sie sich nach innen und faengt den Himmel ein; laeuft vorne in die Lichtleiste, hinten in den Heckschwung aus
  const sY = f => Math.min(Math.max(rY0(f) - 0.215 - 0.05 * sst(3, 0, f), lerp(kY(f), rY(f), 0.4)), rY(f) - Math.min(0.015, (rY(f) - kY(f)) * 0.3)),
    sX = f => rX(f) + 0.058 * sst(3.5, 1.4, f) * clamp01((rY(f) - sY(f)) / 0.2) ** 0.7;
  const bord = (f, y) => {
    const a = kY(f) - 0.012 * sst(3.5, 2, f), b = sY(f), t = (y - a) / (b - a), s = (y - b) / (rY(f) - b);
    return [Math.max(0, y > b ? lerp(sX(f), rX(f), s) + 0.03 * Math.max(0, s * (1 - s)) : lerp(kX(f) + flach(f), sX(f), t) + bauch(f) * 4 * t * (1 - t)), y, -f];
  }, deck = (f, x) => {
    const X = Math.max(0.03, rX(f));
    return rY(f) + Math.min(0.026, X * 0.5) + (0.028 + 0.047 * sst(4, 2.2, f) * sst(-3.1, -2.3, f)) * (1 - Math.min(1, x / X) ** 2);
  };
  const vorn = (a, n, e = 1.7) => mbLin(0, 1, n).map(t => a + (4 - a) * (1 - (1 - t) ** e)),
    lang = (a, n) => [...mbLin(a, -2.72, Math.ceil((-2.72 - a) / 0.055)), ...vorn(-2.6, n)], aus = [1, 0.05, -0.1];   // Stationen, zum Bug hin und im Heckschwung dichter
  // ---- Rumpf: Boden mit einer Stufe (hinter ihr 4,5 cm hoeher), Kimmleiste, Bordwand, Spiegel
  const stufe = t => -0.75 - 0.4 * t, boden = (f, t, h = 0) => [kX(f) * t, lerp(kiel(f), kY(f), t) + h * (1 - t ** 4), -f], F1 = vorn(0, 46);
  beide(W.lack, bt2Fl(46, 8, (i, j) => {
    const t = j / 8, s = stufe(t);
    return boden(s + (4 - s) * (F1[i] / 4), t);
  }, [0.4, -1, 0]));
  beide(W.lack, bt2Fl(16, 8, (i, j) => {
    const t = j / 8, s = stufe(t);
    return boden(lerp(ZS, s, i / 16), t, 0.045);
  }, [0.4, -1, 0]));
  beide(W.matt, bt2Fl(8, 1, (i, j) => boden(stufe(i / 8), i / 8, j * 0.045), [0, 0, 1]));
  yield;
  {
    const F = lang(ZS, 58), nF = F.length - 1, Q = [0, 0.12, 0.3, 0.5, 0.7, 0.86, 1];
    beide(W.lack, bt2Fl(nF, 1, (i, j) => {
      const f = F[i], s = 0.012 * sst(3.5, 2, f);
      return [kX(f) + flach(f) * j, kY(f) - s * j, -f];
    }, [0, -1, 0]));
    beide(W.lack, bt2Fl(nF, 6, (i, j) => {
      const f = F[i], a = kY(f) - 0.012 * sst(3.5, 2, f);
      return bord(f, lerp(a, sY(f), Q[j]));
    }, aus));
    beide(W.lack, bt2Fl(nF, 3, (i, j) => {
      const f = F[i];
      return bord(f, lerp(sY(f) + 1e-5, rY(f), j / 3));
    }, aus));
    yield;
    // Kante, schwarzer Decksrand
    const nX = (f, d) => Math.max(0, rX(f) - d), FK = [...mbLin(-4, -3.8, 8), ...lang(-3.76, 62)];
    beide(W.lack, bt2Fl(FK.length - 1, 7, (i, j) => {
      const f = FK[i], R = Math.min(0.026, rX(f) * 0.6);
      if (j > 5) {
        const x = nX(f, j === 6 ? 0.05 : 0.078);
        return [Math.min(x, rX(f) - R), deck(f, x), -f];
      }
      const a = j / 5 * Math.PI / 2;
      return [rX(f) - R * (1 - Math.cos(a)), lerp(rY(f), deck(f, rX(f) - R), Math.sin(a)), -f];
    }, [0.5, 1, 0]));
  }
  yield;
  // Spiegel (Mitte), Schwimmplattformen beidseits der Motoren
  beide(W.lack, bt2Fl(12, 5, (i, j) => {
    const x = i / 12 * 1.09, t = Math.min(1, x / kX(ZS)), u = lerp(kiel(ZS), kY(ZS), t) + 0.045 * (1 - t ** 4);
    return [x, lerp(u, deck(ZS, x) - (x > 1.05 ? 0.03 : 0), j / 5), -ZS];
  }, [0, 0, 1]));
  {
    const F = [ZS, -3.55, -3.68, -3.8, ...[0.35, 0.6, 0.78, 0.9, 0.97, 1].map(t => -3.8 - 0.2 * t)], un = f => lerp(-0.07, 0.06, sst(-3.6, -4, f)), xi = 0.665,
      n = F.length - 1;
    beide(W.lack, bt2Fl(n, 5, (i, j) => {
      const f = F[i], a = un(f);
      return bord(f, lerp(a, rY(f), j / 5));
    }, aus));
    beide(W.lack, bt2Fl(n, 2, (i, j) => {
      const f = F[i], a = bord(f, un(f));
      return [lerp(xi, a[0], j / 2), a[1], a[2]];
    }, [0, -1, 0]));
    beide(W.lack, bt2Fl(n, 2, (i, j) => [xi, lerp(un(F[i]), deck(F[i], xi), j / 2), -F[i]], [-1, 0, 0]));
    beide(W.lack, bt2Fl(5, 4, (i, j) => {
      const y = lerp(un(-4), rY(-4) + 0.03, j / 4), x = Math.max(xi, bord(-4, Math.min(y, rY(-4)))[0]);
      return [lerp(xi, x, i / 5), y, 4];
    }, [0, 0, 1]));
  }
  // Spritzleisten: je Seite zwei, an der Stufe unterbrochen
  for (const t of [0.36, 0.69]) for (const [a, b, h] of [[stufe(t) + 0.03, t < 0.5 ? 2.75 : 3.0, 0], [ZS + 0.02, stufe(t) - 0.02, 0.045]]) beide(W.lack,
    bt2Zug(mbLin(a, b, h ? 10 : 24).map(f => boden(f, t, h)), [[0.004, 0.012], [-0.05, 0.03], [0.004, -0.026]], { mass: i => {
    const k = h ? 1 : Math.min(1, (24 - i) / 9 + 0.05);
    return [k, k];
  } }));
  yield;
  // ---- Zierlinien: Scheuerleiste aus Stahl, Goldlinie doppelt, Wasserpass, Stevenband, Lichtleiste im Bug, Positionslichter
  {
    const F = [...mbLin(-3.98, -3.8, 5), ...lang(-3.72, 54).filter(f => f < 3.985)];
    beide(W.metall, bt2Zug(F.map(f => {
      const p = bord(f, rY(f) - 0.004);
      return p;
    }), bt2Eck(0.03, 0.026, 0.011, 2).map(([a, b]) => [a + 0.004, b]), { weich: true, mass: i => {
      const k = Math.min(1, 0.35 + (4 - F[i]) * 0.9);
      return [k, k];
    } }));
  }
  yield;
  beide(W.zier, bt2Leiste(bord, lang(-3.9, 64).filter(f => f < 3.93), f => rY(f) - 0.072 * Math.min(1, 0.4 + (4 - f)), 0.021, 0.0032, aus, 0.06));
  yield;
  beide(W.zier, bt2Leiste(bord, lang(-3.7, 58).filter(f => f < 3.8), f => rY(f) - 0.097 * Math.min(1, 0.4 + (4 - f)), 0.0055, 0.003, aus, 0.05));
  yield;
  const rumpfY = (f, y) => {
    const t = clamp01((y - kiel(f)) / (kY(f) - kiel(f)));
    return [kX(f) * t, y, -f];
  };
  beide(W.zier, bt2Leiste(bord, mbLin(ZS + 0.02, 1.22, 24), 0.055, 0.013, 0.003, aus));
  yield;
  beide(W.zier, bt2Leiste(rumpfY, mbLin(1.5, 3.4, 22), 0.055, 0.013, 0.003, [1, -0.4, -0.3]));
  put(W.metall, bt2Zug(mbLin(2.95, 4, 18).map(f => [0, kiel(f) - 0.003, -f - 0.003]), [[-0.013, 0.012], [-0.011, -0.004], [0, -0.012], [0.011, -0.004], [0.013, 0.012]],
    { auf: i => {
    const f = lerp(2.95, 4, i / 18), d = (kiel(Math.min(4, f + 0.01)) - kiel(f - 0.01)) / (Math.min(4, f + 0.01) - f + 0.01);
    return bt2N([0, 1, d]);
  }, weich: false }));
  {
    const F = mbLin(2.72, 3.78, 26), y = f => rY(f) - 0.16 * Math.min(1, 0.42 + (4 - f) * 0.8);
    beide(W.matt, bt2Leiste(bord, F, y, 0.046, 0.003, aus, 0.1));
    beide(W.weiss, bt2Leiste(bord, F.slice(1, -1), y, 0.021, 0.0065, aus, 0.1));
    const FP = mbLin(3.3, 3.5, 6), yp = f => rY(f) - 0.036;
    beide(W.metall, bt2Leiste(bord, FP, yp, 0.034, 0.003, aus, 0.2));
    const o = bt2Leiste(bord, FP.slice(1, -1), yp, 0.02, 0.007, aus, 0.25);
    put(W.gruen, o);
    S.nimm(W.rot, S.spiegel(o));
  }
  yield;
  // ---- Deck: Leibholz (Randplanke), Planken laengs, Koenigsplanke, helle Fugen; Ausschnitt fuer das Cockpit f -2,72 .. 0,45
  const xA = f => Math.max(0, rX(f) - 0.078), xL = f => Math.max(0, rX(f) - 0.178), wI = f => rX(f) - 0.236, CV = 0.45, CH = -2.72, wE = f => {
    let w = wI(f);
    const a = f - CH, b = CV - f;
    if (a < 0.3) w += Math.sqrt(Math.max(0, 0.09 - (0.3 - a) ** 2)) - 0.3;
    if (b < 0.16) w += Math.sqrt(Math.max(0, 0.0256 - (0.16 - b) ** 2)) - 0.16;
    return w;
  };
  const flaeche = (m, F, a, b, n, uv, d = 0) => beide(m, bt2Fl(F.length - 1, n, (i, j) => {
    const f = F[i], x = lerp(a(f), Math.max(a(f), b(f)), j / n);
    return [x, deck(f, x) + d, -f, ...uv(f, x)];
  }, [0, 1, 0])), uvP = (f, x) => [f / 2.4, x / 0.448], uvB = (f, x) => [f / 2.4 + 0.3, (x - rX(f)) / 0.5];
  const FV = vorn(CV, 40, 1.4).filter(f => f < 3.94), FS = [CH, ...[0.02, 0.06, 0.12, 0.2, 0.3].map(v => CH + v), ...mbLin(CH + 0.45, CV - 0.2, 14),
    ...[0.16, 0.1, 0.05, 0.015, 0].map(v => CV - v)], FH = mbLin(ZS, CH, 14), FP = [...mbLin(-3.8, ZS, 5)], FE = [-4, -3.994, -3.976, -3.944, -3.9, -3.85, -3.8];
  const kB = f => f > 1.05 && f < 3.62 ? Math.min(0.062, xL(f) * 0.8) : 0;
  flaeche(W.planken, FV, kB, xL, 8, uvP);
  flaeche(W.bohle, FV, xL, xA, 2, uvB);
  flaeche(W.bohle, FS, wE, xA, 3, uvB);
  yield;
  flaeche(W.planken, FH, () => 0, xL, 8, uvP);
  flaeche(W.bohle, FH, xL, xA, 2, uvB);
  const x7 = () => 0.665;
  flaeche(W.planken, FP, x7, xL, 3, uvP);
  flaeche(W.bohle, FP, xL, xA, 2, uvB);
  flaeche(W.bohle, FE, x7, f => Math.max(0.665, xA(f)), 4, uvB);
  const fuge = (m, F, x, b, d = 0.0028) => {
    const P = (f, v) => [Math.max(0, x(f) + v), deck(f, x(f)), -f];
    beide(m, bt2Fl(F.length - 1, 1, (i, j) => {
      const p = P(F[i], (j - 0.5) * b);
      p[1] += d;
      return p;
    }, [0, 1, 0]));
  };
  fuge(W.fuge, lang(ZS, 72).filter(f => f < 3.915), xA, 0.006);
  fuge(W.fuge, FV.filter(f => f < 3.8), xL, 0.005);
  fuge(W.fuge, FH, xL, 0.005);
  {
    const F = FV.filter(f => f < 3.7 && f > 0.98);
    put(W.bohle, bt2Fl(F.length - 1, 2, (i, j) => {
      const f = F[i], x = (j - 1) * kB(f);
      return [x, deck(f, x), -f, f / 2.4, 0.4 + x * 2];
    }, [0, 1, 0]));
    fuge(W.fuge, F.filter(f => kB(f) > 0), kB, 0.0055);
  }
  yield;
  // ---- Vordeck: Luke, Reling, Klampen, Bugbeschlag, Fledermaus als Einlage
  {
    const f0 = 2.3, L = [[-0.21, 0.2], [0.21, 0.2], [0.21, -0.2], [-0.21, -0.2]],
      P = kb2Ecken(L, 0.06, 4).map(([x, f]) => [x, deck(f0 + f, Math.abs(x)) + 0.002, -(f0 + f)]);
    put(W.metall, bt2Zug(P, [[-0.005, -0.004], [0.005, -0.004], [0.004, 0.003], [-0.004, 0.003]], { zu: true }));
    for (const s of [-1, 1]) put(W.metall, bt2Dreh([[0.026, -0.002], [0.026, 0.004], [0.02, 0.006], [0.014, 0.003], [0, 0.003]], 18), s * 0.13,
      deck(f0 - 0.13, 0.13) + 0.0015, -(f0 - 0.13));
    const o = new THREE.ShapeGeometry(new THREE.Shape(bt2Fleder(0.36).map(p => new THREE.Vector2(...p)))), q = o.attributes.position;
    o.deleteAttribute("normal");
    for (let i = 0; i < q.count; i++) {
      const x = q.getX(i), f = 1.62 + q.getY(i);
      q.setXYZ(i, x, deck(f, Math.abs(x)) + 0.0045, -f);
    }
    o.computeVertexNormals();
    o.userData.grad = 0;
    put(W.zier, o);
  }
  {
    const h = 0.15, x = f => rX(f) - 0.115, P = [[1.15, 0.0], [1.22, 0.09], [1.36, h], [1.8, h + 0.006], [2.3, h + 0.006], [2.8, h], [3.18, h - 0.012], [3.32, 0.085],
      [3.38, 0.0]].map(([f, y]) => [x(f), deck(f, x(f)) + y, -f]);
    beide(W.metall, bt2Rohr(P, 0.0115, 46, 8));
    for (const f of [1.15, 3.38]) beide(W.metall, bt2Dreh([[0.028, 0], [0.026, 0.006], [0.014, 0.012], [0, 0.014]], 14), x(f), deck(f, x(f)), -f);
    for (const f of [1.75, 2.3, 2.85]) {
      const y = deck(f, x(f));
      beide(W.metall, bt2Stab([x(f), y, -f], [x(f), y + h, -f], 0.009, 8));
      beide(W.metall, bt2Dreh([[0.022, 0], [0.02, 0.006], [0.01, 0.01], [0, 0.01]], 12), x(f), y, -f);
    }
  }
  for (const [f, d] of [[3.55, 0.075], [-0.55, 0.155], [-2.86, 0.13]]) {
    const x = rX(f) - d, dx = (rX(f + 0.1) - rX(f - 0.1)) / 0.2;
    bt2Klampe(S, W.metall, x, deck(f, x), -f, Math.atan(-dx), 0.19);
    bt2Klampe(S, W.metall, -x, deck(f, x), -f, -Math.atan(-dx), 0.19);
  }
  put(W.metall, bt2Haut([0, 0.15, 0.4, 0.7, 1], 14, (u, a) => {
    const f = lerp(3.86, 4.015, u), k = u < 1 ? 1 : 0.3;
    return [(rX(Math.min(4, f)) + 0.012) * Math.cos(a) * k, deck(Math.min(4, f), 0) - 0.012 + 0.024 * Math.sin(a) * k, -f];
  }));
  put(W.metall, bt2Rohr([[0, 0.03, -3.3], [0, 0.02, -3.37], [0, 0.075, -3.42], [0, 0.11, -3.41]], 0.012, 10, 8));
  // Tankdeckel links hinten, Lueftungsgitter und Hecklicht auf dem Achterdeck
  {
    const f = -1.55, x = rX(f) - 0.155;
    put(W.metall, bt2Dreh([[0, -0.002], [0.047, -0.002], [0.047, 0.004], [0.042, 0.007], [0.036, 0.0075], [0.035, 0.005], [0.03, 0.005], [0.029, 0.009], [0, 0.0095]],
      26), -x, deck(f, x), -f);
    put(W.zier, bt2Q(0.045, 0.006, 0.01, 0.002), -x, deck(f, x) + 0.011, -f, 0, 0.5);
  }
  for (const s of [-1, 1]) {
    const x = s * 0.5, f = -2.86;
    put(W.zier, bt2Zug(kb2Ecken([[-0.17, 0.06], [0.17, 0.06], [0.17, -0.06], [-0.17, -0.06]], 0.03,
      3).map(([a, b]) => [x + a, deck(f + b, Math.abs(x + a)) + 0.002, -(f + b)]), [[-0.006, -0.004], [0.006, -0.004], [0.005, 0.005], [-0.005, 0.005]], { zu: true }));
    for (let i = 0; i < 6; i++) {
      const b = -0.04 + i * 0.016;
      put(W.matt, bt2Q(0.325, 0.006, 0.01, 0.002), x, deck(f + b, 0.5) + 0.004, -(f + b), 0.5);
    }
  }
  {
    const f = -2.84, y = deck(f, 0);
    put(W.metall, bt2Dreh([[0.03, 0], [0.028, 0.008], [0.012, 0.016], [0.0095, 0.03], [0.008, 0.42], [0.016, 0.43], [0.016, 0.44], [0, 0.44]], 14), 0, y, -f);
    put(W.weiss, bt2Dreh([[0.016, 0.44], [0.019, 0.455], [0.019, 0.475], [0.016, 0.487], [0, 0.487]], 14), 0, y, -f);
    put(W.metall, bt2Dreh([[0.02, 0.487], [0.02, 0.492], [0.01, 0.502], [0, 0.504]], 14), 0, y, -f);
  }
  yield;
  yield* bt2SchnellInnen({ S, W, g, A, deck, rX, wI, wE, CV, CH, bord });
  // ---- Motoren: zwei Aussenborder, gegenlaeufig
  const mot = [], schr = [];
  for (const s of [-1, 1]) {
    const x = s * 0.375, z = 3.665, M = new THREE.Group(), P = new THREE.Group(), C = kb2Sammler(), B = kb2Sammler();
    M.position.set(x, 0, z);
    const { prop } = yield* bt2Motor(C, W, { L: 1.1 });
    yield;
    C.fertig(M);
    P.position.set(0, prop[0], prop[1] - 0.05);
    bt2Schraube(B, W.metall, 0.172, s);
    B.fertig(P);
    M.add(P);
    g.add(M);
    mot.push(M);
    schr.push([P, s]);
    bt2Halter(S, W, x, -ZS - z, z);
    put(W.matt, bt2Rohr([[x - s * 0.02, 0.36, z - 0.16], [x - s * 0.08, 0.4, z - 0.24], [x - s * 0.17, 0.33, z - 0.27], [x - s * 0.19, 0.2, -ZS - 0.02]], 0.022, 14, 8));
    yield;
  }
  // Badeleiter auf der linken Plattform (eingeklappt), Griffe
  {
    const y = deck(-3.7, 0.86) + 0.014;
    for (const x of [-0.95, -0.77]) put(W.metall, bt2Rohr([[x, y, 3.5], [x, y, 3.9], [x, y - 0.006, 3.985], [x, y - 0.05, 4.012]], 0.011, 14, 8));
    for (const z of [3.56, 3.68, 3.8, 3.9]) put(W.metall, bt2Q(0.18, 0.012, 0.035, 0.004), -0.86, y + 0.002, z);
  }
  // Name an der Bordwand hinten
  {
    const m = bt2Std(0xe0b558, { metalness: 1, roughness: 0.28, alphaMap: bt2Schrift("WAYNE", 512, 96, "300 78px 'Segoe UI', Arial, sans-serif", 46), transparent: true,
      depthWrite: false }, 1.1, "schrift");
    for (const s of [1, -1]) {
      const G = bt2Fl(12, 2, (i, j) => {
        const f = lerp(-1.75, -2.55, i / 12), p = bt2Auf(bord, f, rY(f) - 0.265 + j / 2 * 0.15, 0.0035, aus);
        return [...p, s > 0 ? 1 - i / 12 : i / 12, j / 2];
      }, aus);
      s > 0 ? put(m, G) : S.nimm(m, S.spiegel(G));
    }
  }
  yield;
  S.fertig(g);
  const licht = bt2Licht([W.weiss, W.rot, W.gruen, W.warm, W.bild]), rad = A.rad;
  return { g, ruder: w => {
    for (const m of mot) m.rotation.y = -w * 0.4;
    rad.rotation.z = w * 1.9;
  }, schraube: dw => { for (const [p, s] of schr) p.rotation.z += dw * s; }, licht };
}
// Cockpit des Schnellboots: Wanne, Boden, Frontscheibe, Armaturenbrett, Steuerrad (Gruppe in A.rad), Gashebel, vier Sportsitze, Heckbank, Polsterrand
function* bt2SchnellInnen({ S, W, g, A: teile, deck, rX, wI, wE, CV, CH, bord }) {
  const { put, beide } = S, B0 = 0.14, VW = 0.98, u0 = f => clamp01((f + 2.95) / 0.3);
  // Wanne (halber Umriss von vorne Mitte ueber rechts nach hinten Mitte), Boden aus Planken, Lichtleiste
  const seite = f => wI(f) - 0.004, U = [[0, VW], [0.35, VW],
    ...kb2Ecken([[0, VW], [seite(0.7), VW], [seite(0.45), 0.45]], 0.14, 5).filter(p => p[0] > 0.36 && p[1] > 0.5), ...mbLin(0.42, CH + 0.3, 16).map(f => [seite(f), f]),
      ...mbLin(0, 90, 7).slice(1).map(a => {
    const r = 0.3, q = a * Math.PI / 180;
    return [seite(CH + r) - r * (1 - Math.cos(q)), CH + r - r * Math.sin(q)];
  }), [0.35, CH], [0, CH]], ein = (p, d) => [Math.max(0, p[0] - d * (p[0] > 0.5 ? 1 : p[0])), p[1] + (p[1] > VW - 0.1 ? -d : p[1] < CH + 0.1 ? d : 0)];
  // unten glatt, darueber ein gesteppter Streifen zwischen zwei Goldkedern
  const UL = [0];
  for (let i = 1; i < U.length; i++) UL.push(UL[i - 1] + Math.hypot(U[i][0] - U[i - 1][0], U[i][1] - U[i - 1][1]));
  const wand = (i, h) => {
    const p = ein(U[i], 0.055 * (1 - h) ** 1.5);
    return [p[0], lerp(B0, deck(p[1], p[0]) - 0.012, h), -p[1]];
  };
  for (const [m, a, b, k] of [[W.innen, 0, 0.42, 0.5], [W.bahn, 0.42, 0.88, 0.16], [W.innen, 0.88, 1, 0.5]]) beide(m, bt2Fl(U.length - 1, 2, (i, j) => {
    const p = wand(i, lerp(a, b, j / 2));
    return [...p, UL[i] / k, p[1] / k];
  }, [-1, 0, 0.2]));
  for (const h of [0.42, 0.88]) beide(W.zier, bt2Zug(U.slice(8, -9).map((_, i) => wand(i + 8, h)), bt2Kreis(0.0045, 5), { weich: true }));
  beide(W.planken, bt2Fl(20, 6, (i, j) => {
    const f = lerp(CH + 0.02, VW, i / 20), x = j / 6 * (wI(Math.min(f, 0.6)) - 0.04);
    return [x, B0, -f, f / 2.4, x / 0.448];
  }, [0, 1, 0]));
  beide(W.warm, bt2Fl(16, 1, (i, j) => {
    const p = ein(U[8 + i], 0.064);
    return [p[0], B0 + 0.018 + j * 0.014, -p[1]];
  }, [-1, 0.1, 0]));
  yield;
  // Polsterrand um das Cockpit (rechts hinten herum nach links), mit Ziernaht
  {
    const F = [...mbLin(-0.18, CH + 0.3, 12), ...[0.2, 0.12, 0.06, 0.02, 0].map(v => CH + v)], R = F.map(f => [wE(f) - 0.012, f]),
      P = [...R, [wE(CH) * 0.5, CH - 0.012], [0, CH - 0.012], [-wE(CH) * 0.5, CH - 0.012], ...R.slice().reverse().map(([x, f]) => [-x, f])],
        D = bt2Weg(P.map(([x, f]) => [x, 0, -f]), 74).map(([x, , z]) => [x, deck(-z, Math.abs(x)) + 0.006, z]);
    put(W.wange, bt2UV(bt2Zug(D, bt2Eck(0.082, 0.042, 0.018, 3), { weich: true }), 9, 3));
  }
  // ---- Frontscheibe: Fuss auf dem Deck, oben zurueckgelegt; Rahmen, Pfosten, Wischer
  const wF = a => {
    const x = 1.035 * bt2Pot(Math.sin(a), 0.8), f = -0.3 + 1.44 * Math.max(0, Math.cos(a)) ** 0.8;
    return [x, deck(f, Math.abs(x)) + 0.012, -f];
  }, wO = a => {
    const p = wF(a), s = Math.abs(Math.sin(a));
    return [p[0] * lerp(0.93, 0.965, s), p[1] + lerp(0.35, 0.17, s ** 2.4), p[2] + lerp(0.44, 0.24, s ** 1.5)];
  }, wP = (a, t) => {
    const p = wF(a), q = wO(a), k = 0.03 * 4 * t * (1 - t);
    return [lerp(p[0], q[0], t) + Math.sin(a) * k, lerp(p[1], q[1], t), lerp(p[2], q[2], t) - Math.cos(a) * k];
  }, A = mbLin(-Math.PI / 2, Math.PI / 2, 48);
  put(W.glas, bt2Fl(48, 4, (i, j) => wP(A[i], j / 4), [0, 0.5, -1]));
  put(W.metall, bt2Zug(A.map(wO), bt2Eck(0.024, 0.017, 0.007, 2), { weich: true, auf: i => bt2N([Math.sin(A[i]) * 0.5, 0.8, -Math.cos(A[i]) * 0.5]) }));
  put(W.metall, bt2Zug(A.map(a => {
    const p = wF(a);
    return [p[0], p[1] - 0.004, p[2]];
  }), bt2Eck(0.03, 0.02, 0.006, 2), { weich: true }));
  for (const a of [-1.1, -0.42, 0.42, 1.1]) put(W.metall, bt2Zug(mbLin(0, 1, 6).map(t => wP(a, t)), bt2Eck(0.02, 0.014, 0.005, 2),
    { weich: true, auf: [Math.sin(a), 0.2, -Math.cos(a)] }));
  for (const s of [-1, 1]) {
    const a = s * Math.PI / 2;
    put(W.metall, bt2Zug([wP(a, 0), wP(a, 0.5), wP(a, 1)], bt2Eck(0.036, 0.018, 0.008, 2), { weich: true, auf: [s, 0, 0], mass: i => [1 - i * 0.2, 1] }));
  }
  {
    const p = wP(0.28, 0.03), q = wP(0.5, 0.72), n = [0.02, 0.012, -0.014], h = (v, k = 1) => v.map((c, i) => c + n[i] * k);
    put(W.matt, bt2Dreh([[0.02, 0], [0.018, 0.02], [0, 0.024]], 12), p[0], p[1] - 0.012, p[2] - 0.03);
    put(W.matt, bt2Stab(h(p, 1.6), h(q, 1.3), 0.005, 6));
    put(W.matt, bt2Zug([wP(0.42, 0.3), wP(0.46, 0.6), wP(0.5, 0.93)].map(v => h(v, 0.8)), bt2Eck(0.007, 0.014, 0.002, 1), { auf: [0.4, 0.3, -1] }));
  }
  yield;
  // ---- Armaturenbrett: gepolsterte Haube, Holzblende mit goldgefassten Instrumenten, Bildschirm, Knieleiste
  const zc = x => 0.13 * (x / 0.94) ** 2, hut = x => 0.045 * Math.exp(-(((x - 0.45) / 0.2) ** 2)), X = mbLin(-0.93, 0.93, 40),
    yl = x => deck(CV, Math.min(0.9, Math.abs(x))) + 0.03 + hut(x), fw = x => {
    let a = Math.asin(Math.min(1, (Math.abs(x) / 1.035) ** 1.25));
    return -0.3 + 1.44 * Math.cos(a) ** 0.8;
  };
  put(W.innen, bt2UV(bt2Fl(40, 8, (i, j) => {
    const x = X[i], t = j / 8, f = lerp(fw(x) - 0.05, 0.41 - zc(x), t);
    return [x, lerp(deck(Math.max(CV, f), Math.abs(x)) + 0.012, yl(x), sst(0.1, 1, t)), -f, x, f];
  }, [0, 1, 0]), 1));
  const lippe = X.map(x => [x, yl(x) - 0.012, -(0.412 - zc(x))]);
  put(W.wange, bt2UV(bt2Zug(lippe, bt2Kreis(0.0145, 10), { weich: true }), 9, 2));
  const brett = (x, v) => [x, lerp(yl(x) - 0.018, 0.61, v), lerp(-0.45, -0.365, v) + zc(x)], tau = Math.atan(0.085 / 0.4),
    auf = (x, v, d) => bt2Auf(brett, x, v, d, [0, 0.2, 1], 0.01), dreh = x => -Math.atan(0.26 * x / 0.8836);
  put(W.bohle, bt2Fl(40, 4, (i, j) => {
    const p = brett(X[i], j / 4);
    return [...p, p[0] / 1.9 + 0.5, p[1]];
  }, [0, 0.2, 1]));
  put(W.wange, bt2UV(bt2Zug(X.map(x => {
    const p = brett(x, 1);
    return [p[0], p[1] - 0.012, p[2] - 0.022];
  }), bt2Kreis(0.03, 10), { weich: true }), 9, 2));
  put(W.matt, bt2Fl(12, 1, (i, j) => {
    const x = lerp(-0.93, 0.93, i / 12), p = brett(x, 1);
    return [x, 0.585 + j * 0.12, lerp(p[2] - 0.02, -0.8, j)];
  }, [0, -1, 0]));
  put(W.zier, bt2Zug(X.map(x => auf(x, 0.93, 0.0015)), [[-0.002, -0.003], [0.002, -0.003], [0.002, 0.003], [-0.002, 0.003]]));
  yield;
  const uhr = (x, v, r, uv) => {
    const p = auf(x, v, 0.006), a = [-tau, dreh(x), 0];
    put(W.bild, bt2Scheibe(r, uv), ...p, ...a);
    put(W.zier, bt2Dreh([[r + 0.009, -0.01], [r + 0.009, 0.004], [r + 0.004, 0.0085], [r - 0.002, 0.0055], [r - 0.004, 0.0005], [r - 0.002, -0.01]], 30, "z"), ...p,
      ...a);
  };
  uhr(0.345, 0.34, 0.063, bt2Uv(0, 0, 256, 256));
  uhr(0.555, 0.34, 0.063, bt2Uv(256, 0, 256, 256));
  [[0.24, 0.2], [0.24, 0.52], [0.66, 0.2], [0.66, 0.52]].forEach(([x, v], i) => uhr(x, v, 0.031, bt2Uv(i * 128, 256, 128, 128)));
  {
    const p = auf(-0.02, 0.4, 0.012), h = auf(-0.02, 0.4, 0.004), t = auf(-0.02, 0.4, 0.0195);
    put(W.lack, bt2Q(0.37, 0.25, 0.026, 0.008), ...h, -tau, 0, 0);
    put(W.bild, bt2Tafel(0.336, 0.21, bt2Uv(512, 0, 512, 320)), ...t, -tau, 0, 0);
    const q = auf(-0.46, 0.24, 0.006);
    put(W.lack, bt2Q(0.27, 0.075, 0.014, 0.005), ...auf(-0.46, 0.24, 0.002), -tau, dreh(-0.46), 0);
    put(W.bild, bt2Tafel(0.25, 0.0625, bt2Uv(0, 384, 512, 128)), ...auf(-0.46, 0.24, 0.0115), -tau, dreh(-0.46), 0);
  }
  for (let i = 0; i < 9; i++) {
    const x = -0.18 + i * 0.041, p = auf(x, 0.82, 0.004);
    put(W.zier, bt2Dreh([[0.012, -0.004], [0.012, 0.003], [0.008, 0.005], [0.006, 0.005]], 12, "z"), ...p, -tau, 0, 0);
    put(W.metall, bt2Stab([0, 0, 0], [0, i % 3 ? 0.006 : -0.006, 0.024], 0.003, 6, 0.0045), ...p, -tau, 0, 0);
  }
  {
    const k = auf(-0.46, 0.68, 0.0015);
    put(W.fuge, bt2Zug(kb2Ecken([[-0.2, 0.075], [0.2, 0.075], [0.2, -0.075], [-0.2, -0.075]], 0.02, 3).map(([a, b]) => auf(-0.46 + a, 0.68 - b / 0.4, 0.0015)),
      [[-0.0016, -0.002], [0.0016, -0.002], [0.0016, 0.0015], [-0.0016, 0.0015]], { zu: true, auf: [0, 0, 1] }));
    put(W.metall, bt2Dreh([[0.012, -0.002], [0.012, 0.005], [0, 0.006]], 14, "z"), k[0], k[1] + 0.045, k[2] + 0.002, -tau, dreh(-0.46), 0);
    put(W.metall, bt2Rohr([auf(-0.72, 0.42, -0.005), auf(-0.72, 0.42, 0.045), auf(-0.69, 0.42, 0.055), auf(-0.6, 0.42, 0.055), auf(-0.57, 0.42, 0.045),
      auf(-0.57, 0.42, -0.005)], 0.0095, 16, 8));
  }
  {
    const x = -0.02, y = yl(x) + 0.0, z = -0.55;
    put(W.metall, bt2Dreh([[0.045, -0.01], [0.043, 0.008], [0.034, 0.014]], 20), x, y, z);
    put(W.lack, bt2Dreh([[0.034, 0.012], [0.033, 0.026], [0.024, 0.04], [0.01, 0.046], [0, 0.047]], 20), x, y, z);
  }
  yield;
  // ---- Steuerrad (eigene Gruppe, dreht mit), Saeule, Gashebel
  {
    const x = 0.45, y = 0.875, z = -0.2, n = -0.4, R = new THREE.Group(), T = kb2Sammler(),
      Kr = r => Array.from({ length: 40 }, (_, i) => [r * Math.cos(i / 20 * Math.PI), r * Math.sin(i / 20 * Math.PI), 0]);
    R.position.set(x, y, z);
    R.rotation.x = n;
    const D = new THREE.Group();
    R.add(D);
    g.add(R);
    teile.rad = D;
    T.put(W.wange, bt2UV(bt2Zug(Kr(0.175), bt2Kreis(0.0155, 8, 0.0165), { zu: true, weich: true, auf: [0, 0, 1] }), 9, 2));
    T.put(W.zier, bt2Zug(Kr(0.157), bt2Kreis(0.0022, 5), { zu: true, weich: true, auf: [0, 0, 1] }));
    for (const a of [0.18, Math.PI - 0.18, -Math.PI / 2]) T.put(W.metall,
      bt2Zug(mbLin(0.03, 0.166, 5).map((r, i) => [r * Math.cos(a), r * Math.sin(a), -0.012 + 0.012 * (r / 0.166) ** 2]), bt2Eck(0.03, 0.006, 0.0025, 1),
        { auf: [0, 0, 1], mass: i => [1.15 - i * 0.12, 1] }));
    T.put(W.lack, bt2Dreh([[0, -0.03], [0.036, -0.03], [0.044, -0.01], [0.042, 0.006], [0.03, 0.014], [0, 0.016]], 24, "z"));
    T.put(W.zier, bt2Dreh([[0.03, 0.0135], [0.0325, 0.0135], [0.0315, 0.0165], [0.0285, 0.0165], [0.0285, 0.0135], [0.03, 0.0135]], 24, "z"));
    {
      const o = new THREE.ShapeGeometry(new THREE.Shape(bt2Fleder(0.046).map(p => new THREE.Vector2(...p))));
      o.userData.grad = 0;
      T.put(W.zier, o, 0, 0.001, 0.0175);
    }
    T.fertig(D);
    const c = Math.cos(n), s = Math.sin(n);
    put(W.matt, bt2Stab([x, y + s * 0.02, z - c * 0.02], [x, y + s * 0.26, z - c * 0.26], 0.026, 14, 0.036));
  }
  {
    const x = 0.8, z = -0.02;
    put(W.lack, bt2Q(0.12, 0.3, 0.2, 0.02), x + 0.06, 0.6, z);
    put(W.zier, bt2Q(0.105, 0.004, 0.18, 0.0015), x + 0.06, 0.7515, z);
    for (const [k, a] of [[0.035, -0.35], [0.085, -0.28]]) {
      const p = [x + k, 0.75, z + 0.01], q = [x + k, 0.75 + 0.13 * Math.cos(a), z + 0.01 + 0.13 * Math.sin(a)];
      put(W.metall, bt2Dreh([[0.02, -0.008], [0.02, 0.008], [0, 0.008]], 14, "x"), ...p);
      put(W.metall, bt2Stab(p, q, 0.006, 8, 0.005));
      put(W.lack, bt2Dreh([[0, -0.018], [0.013, -0.014], [0.017, 0.002], [0.013, 0.016], [0, 0.02]], 14), ...q);
    }
  }
  yield;
  // ---- Sitze und Heckbank
  const P = bt2SitzTeile();
  yield;
  for (const z of [0.18, 1.2]) for (const x of [-0.45, 0.45]) {
    bt2Sitz(S, W, x, B0, z, { P });
    yield;
  }
  {
    const zb = 2.2, K = bt2Polster([[0, -0.32, 0.4, 0.282, 0.12, 0.012], [0.2, -0.13, 0.438, 0.284, 0.14, 0.016], [0.36, 0.04, 0.428, 0.284, 0.13, 0.016],
      [0.52, 0.2, 0.41, 0.282, 0.12, 0.012]], { n: 6, q: 0.8, kx: 7, m: [6, 3, 3] }),
        L = bt2Polster([[0, 0.17, 0.4, 0.28, 0.1, 0.012], [0.2, 0.225, 0.59, 0.284, 0.12, 0.02], [0.38, 0.29, 0.76, 0.284, 0.115, 0.02],
          [0.5, 0.345, 0.866, 0.278, 0.12, 0.01]], { n: 6, q: 0.8, kx: 7, m: [6, 3, 3] });
    for (const x of [-0.58, 0, 0.58]) for (const q of [K, L]) {
      put(W.bahn, q.mitte, x, B0, zb);
      for (const s of q.seiten) put(W.wange, s, x, B0, zb);
      put(W.wange, q.schale, x, B0, zb);
      for (const k of q.keder) put(W.zier, k, x, B0, zb);
    }
    put(W.innen, bt2Q(1.72, 0.3, 0.42, 0.02), 0, B0 + 0.15, zb + 0.03);
    put(W.zier, bt2Q(1.6, 0.006, 0.004, 0.001), 0, B0 + 0.24, zb - 0.182);
    put(W.innen, bt2Q(1.7, 0.5, 0.06, 0.02), 0, 0.62, -CH - 0.045);
  }
  // Becherhalter in den Seitenverkleidungen und Haltegriffe
  for (const z of [0.88, 1.85]) beide(W.metall, bt2Dreh([[0.043, -0.002], [0.043, 0.004], [0.038, 0.006], [0.034, 0.003], [0.033, -0.002]], 20), wI(-z) + 0.085,
    deck(-z, wI(-z) + 0.085) + 0.001, z);
  for (const z of [0.88, 1.85]) beide(W.matt, bt2Dreh([[0.034, 0], [0, 0.0005]], 18), wI(-z) + 0.085, deck(-z, wI(-z) + 0.085) + 0.0018, z);
}
