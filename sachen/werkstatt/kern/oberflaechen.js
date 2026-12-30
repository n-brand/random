// Werkstatt – Oberflaechen: gezeichnete Bilder fuer Leder, Stoff, Holz und Tarnmuster (mb...) und Reliefs als Normalenbild (of...). Grosse Bilder rechnet ein
// Hintergrund-Thread, bis dahin steht ein einfaches da.
"use strict";

// Tarnmuster-Lage (je Dreieck nach der staerksten Richtung) und Staub von unten (Punktfarben)
function mbTarnUV(geo, { k, y0 = 0, staub = [0.45, 1.5], ton = [1.25, 1.12, 0.92] }) {
  const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, C = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i += 3) {
    let nx = 0, ny = 0, nz = 0;
    for (let j = 0; j < 3; j++) {
      nx += N.getX(i + j);
      ny += N.getY(i + j);
      nz += N.getZ(i + j);
    }
    nx = Math.abs(nx);
    ny = Math.abs(ny);
    nz = Math.abs(nz);
    for (let j = i; j < i + 3; j++) {
      const x = P.getX(j), y = P.getY(j) + y0, z = P.getZ(j);
      ny >= nx && ny >= nz ? U.setXY(j, x / k, z / k) : nx >= nz ? U.setXY(j, z / k + 0.37, y / k) : U.setXY(j, x / k + 0.61, y / k);
      const s = 1 - sst(staub[0], staub[1], y);
      C[j * 3] = lerp(1, ton[0], s);
      C[j * 3 + 1] = lerp(1, ton[1], s);
      C[j * 3 + 2] = lerp(1, ton[2], s);
    }
  }
  geo.setAttribute("color", new THREE.BufferAttribute(C, 3));
}
// Material fuer Gegenstaende mit Spiegelung (env = Staerke, 0 = ohne; Umgebung "studio"), nachts gedimmt
function mbMat(color, o = {}, env = 0, art = "studio") {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...(env ? { envMap: mbUmgebung(art), envMapIntensity: env } : {}), ...o });
  if (env) {
    m.userData.env0 = env;
    m.userData.envArt = art;
  }
  return m;
}
// Feine Oberflaechen als Relief (Graustufen): "leder" genarbt, "stoff" gewebt, "buerste" gebuerstetes Metall; je einmal gezeichnet
const MB_TEX = new Map();
function mbTex(art, rx = 1, ry = 1) {
  const key = art + rx + "x" + ry;
  if (MB_TEX.has(key)) return MB_TEX.get(key);
  const r = rng(art.length * 97 + 13);
  const t = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = "#808080";
    c.fillRect(0, 0, w, h);
    if (art === "leder") for (let i = 0; i < 2600; i++) {
      const v = 90 + r() * 110;
      c.fillStyle = `rgba(${v},${v},${v},.5)`;
      c.beginPath();
      c.ellipse(r() * w, r() * h, 1.5 + r() * 3.2, 1.2 + r() * 2.2, r() * 3, 0, 7);
      c.fill();
    }
      else if (art === "stoff") {
      for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) {
        const k = ((x + y) / 4) % 2;
        c.fillStyle = k ? "#a8a8a8" : "#5c5c5c";
        c.fillRect(x, y, 4, 4);
        c.fillStyle = "rgba(255,255,255,.18)";
        c.fillRect(x, y, k ? 4 : 1, k ? 1 : 4);
      }
      c.fillStyle = "rgba(230,230,230,.35)";
      for (let k = 0; k < w; k += 32) {
        c.fillRect(k, 0, 2, h);
        c.fillRect(0, k, w, 2);
      }
    }
      else for (let i = 0; i < 900; i++) {
      const v = 70 + r() * 140;
      c.fillStyle = `rgba(${v},${v},${v},.28)`;
      c.fillRect(r() * w - 60, r() * h, 60 + r() * 200, 0.6 + r());
    }
  }, rx, ry);
  t.colorSpace = THREE.NoColorSpace;
  MB_TEX.set(key, t);
  return t;
}
// Nahtloses weiches Rauschen mit Rasterweite Rx x Ry: fn(u, v) fuer u, v in 0 .. 1 -> 0 .. 1
function mbRauschen(Rx, Ry, r) {
  const V = Float32Array.from({ length: Rx * Ry }, () => r()), w = t => t * t * (3 - 2 * t), q = (i, j) => V[((j % Ry + Ry) % Ry) * Rx + (i % Rx + Rx) % Rx];
  return (u, v) => {
    const X = u * Rx, Y = v * Ry, i = Math.floor(X), j = Math.floor(Y), a = w(X - i), b = w(Y - j);
    return lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b);
  };
}
// Holzmaserung (Farbe, laengs = u): Jahrringe als verzogene Baender, feine Fasern, dunkle Poren. hell/dunkel = Farben, ringe = Baender je Kachel
const mbHolz = (...a) => mbLauf(mbHolzT(...a));
function* mbHolzT(hell, dunkel, rx = 1, ry = 1, ringe = 9, seed = 5) {
  const key = ["holz", hell, dunkel, rx, ry, ringe, seed].join();
  if (MB_TEX.has(key)) return MB_TEX.get(key);
  const N = 512, c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d"), img = g.createImageData(N, N), D = img.data, r = rng(seed), A = mbRauschen(2, 5, r), B = mbRauschen(5, 13, r), F = mbRauschen(10, 256, r),
    G = mbRauschen(28, 512, r), P = mbRauschen(40, 200, r), H = [16, 8, 0].map(k => hell >> k & 255), K = [16, 8, 0].map(k => dunkel >> k & 255);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (!x && y % 32 === 31) yield;
    const u = x / N, v = y / N, t = (v * ringe + A(u, v) * 3.2 + B(u, v) * 0.7) % 1, ring = t < 0.8 ? t / 0.8 : (1 - t) / 0.2, f = F(u, v) * 0.6 + G(u, v) * 0.4,
      k = Math.min(1, Math.max(0, 0.12 + ring * ring * 0.55 + (f - 0.5) * 0.7)), po = P(u, v) > 0.86 ? 0.72 : 1, o = (y * N + x) * 4;
    for (let i = 0; i < 3; i++) D[o + i] = lerp(H[i], K[i], k) * po;
    D[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  MB_TEX.set(key, t);
  return t;
}
// Rechenwege fuer Normalenkarte (Bilddaten D in Graustufen, nahtlos; k = Staerke) und Rauheit (rau = [Grundrauheit, Einfluss der Hoehe]), Ergebnis nach E. Beide ohne Zugriff auf anderes:
// ihr Text laeuft auch im Hintergrundprozess (ofHinten)
function ofNormalPx(D, E, w, h, k) {
  for (let y = 0; y < h; y++) {
    const a = ((y + h - 1) % h) * w, b = ((y + 1) % h) * w, m = y * w;
    for (let x = 0; x < w; x++) {
      const l = (x + w - 1) % w, r = (x + 1) % w, dx = (D[(m + r) * 4] - D[(m + l) * 4]) / 255 * k, dy = (D[(b + x) * 4] - D[(a + x) * 4]) / 255 * k,
        n = 1 / Math.sqrt(dx * dx + dy * dy + 1), q = (m + x) * 4;
      E[q] = (-dx * n * 0.5 + 0.5) * 255;
      E[q + 1] = (dy * n * 0.5 + 0.5) * 255;
      E[q + 2] = (n * 0.5 + 0.5) * 255;
      E[q + 3] = 255;
    }
  }
}
function ofRauPx(D, E, rau) {
  for (let i = 0; i < E.length; i += 4) {
    const v = Math.max(0.05, Math.min(1, rau[0] + rau[1] * (D[i] / 255 - 0.5) * 2)) * 255;
    E[i] = E[i + 1] = E[i + 2] = v;
    E[i + 3] = 255;
  }
}
// Normalenkarte aus einer Hoehenzeichnung (Bilddaten D) als Bild
function ofNormal(D, w, h, k) {
  const [o, g] = ofBild(w, h), I = g.createImageData(w, h);
  ofNormalPx(D, I.data, w, h, k);
  g.putImageData(I, 0, 0);
  return o;
}
// Normalenkarte und (mit rau) Rauheitskarte aus der gezeichneten Hoehe d (2D-Kontext): [normal, rauheit]. Zuruecklesen und Rechnen dauern bei 1024 x 1024 rund 85 ms. Baut das Spiel nebenbei ein
// Fahrzeug (OF_HINTEN.an, fahrzeuge/nahfern.js), macht das ein Hintergrundprozess und die Bilder fuellen sich etwas spaeter (OF_HINTEN.offen zaehlt sie); sonst stehen sie sofort da
const OF_HINTEN = { an: false, offen: 0, nr: 0, w: null, warten: new Map() };
function ofRelief(d, w, h, k, rau = null) {
  const A = OF_HINTEN.an && ofHinten(d, w, h, k, rau);
  if (A) return A;
  const D = d.getImageData(0, 0, w, h).data, n = ofNormal(D, w, h, k);
  if (!rau) return [n];
  const [cr, g] = ofBild(w, h), I = g.createImageData(w, h);
  ofRauPx(D, I.data, rau);
  g.putImageData(I, 0, 0);
  return [n, cr];
}
function ofHinten(d, w, h, k, rau) {
  const H = OF_HINTEN;
  if (H.w === false) return null;
  if (!H.w) try {
    H.w = new Worker(URL.createObjectURL(new Blob([ofNormalPx + "\n" + ofRauPx + `
onmessage = e => { const { nr, b, k, rau } = e.data; try { const w = b.width, h = b.height, g = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true }); g.drawImage(b, 0, 0); b.close(); const D = g.getImageData(0, 0, w, h).data, N = new ImageData(w, h), R = rau && new ImageData(w, h);
  ofNormalPx(D, N.data, w, h, k); if (R) ofRauPx(D, R.data, rau); postMessage({ nr, N, R }, R ? [N.data.buffer, R.data.buffer] : [N.data.buffer]); } catch (f) { postMessage({ nr }); } };`], { type: "text/javascript" })));
    H.w.onmessage = e => ofFertig(e.data.nr, e.data.N, e.data.R);
    H.w.onerror = () => {
      H.w = false;
      for (const nr of [...H.warten.keys()]) ofFertig(nr);
    };
  } catch (e) {
    H.w = false;
    return null;
  }
  const nr = ++H.nr, [n, gn] = ofBild(w, h), [r, gr] = rau ? ofBild(w, h) : [];
  H.offen++;
  H.warten.set(nr, { d, gn, gr, w, h, k, rau });
  createImageBitmap(d.canvas).then(b => H.w ? H.w.postMessage({ nr, b, k, rau }, [b]) : ofFertig(nr)).catch(() => ofFertig(nr));
  return [n, r];
}
// Ergebnis eintragen; ohne N (kein OffscreenCanvas, Fehler im Hintergrund) hier rechnen
function ofFertig(nr, N, R) {
  const H = OF_HINTEN, A = H.warten.get(nr);
  if (!A) return;
  H.warten.delete(nr);
  H.offen--;
  if (!N) {
    const D = A.d.getImageData(0, 0, A.w, A.h).data;
    N = A.gn.createImageData(A.w, A.h);
    ofNormalPx(D, N.data, A.w, A.h, A.k);
    if (A.rau) ofRauPx(D, (R = A.gr.createImageData(A.w, A.h)).data, A.rau);
  }
  A.gn.putImageData(N, 0, 0);
  if (A.gr) A.gr.putImageData(R, 0, 0);
}
const ofBild = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  return [c, g];
};
function ofTextur(c, m, farbe) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = farbe ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.repeat.set(1 / m[0], 1 / m[1]);
  return t;
}
