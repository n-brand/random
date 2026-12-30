// Werkstatt – Fahren auf ebenem Boden: Lenken, Gas, Bremse, Drift, Sprung, dazu Federung und Verfolgerkamera. Rechnet gleich wie die Werkstatt im Batverse.
// A = das Fahrzeug (AKT, siehe werkstatt.js), s = seine Werte (SPEC). Vorne = -z, h = Richtung (+ = links herum), v = Tempo in m/s, dt = Sekunden seit dem letzten Bild.
"use strict";
const OBEN = new THREE.Vector3(0, 1, 0);

// ---------- Lenken und Gas ----------
// st = 1 links, -1 rechts. Kurz tippen lenkt nur leicht, erst gehalten kommt der volle Einschlag (25 bis 100 % in 0,45 s); bei Tempo weniger
function lenkStep(A, s, st, dt) {
  if (st && Math.sign(st) === A.stDir) A.stHold += dt; else { A.stHold = 0; A.stDir = Math.sign(st); }
  const k = Math.min(1, A.stHold / 0.45), voll = st ? 0.25 + 0.75 * k * k * (3 - 2 * k) : 0;
  A.steer += (st * voll * s.steer / (1 + Math.abs(A.v) / 14) - A.steer) * Math.min(1, dt * 8);
}
// th = 1 Gas, -1 Bremse (100 km/h bis zum Stand rund 13 m, danach rueckwaerts), 0 = ausrollen
function antriebStep(A, s, th, dt) {
  const bremse = 28 + Math.abs(A.v) * 0.2;
  if (th > 0) A.v += (A.v < -0.2 ? bremse : s.acc * (1 - Math.max(0, A.v) / (s.maxF + 8))) * dt;
  else if (th < 0) A.v -= (A.v > 0.2 ? bremse : 6) * dt;
  else A.v -= Math.sign(A.v) * Math.min(Math.abs(A.v), (3 + Math.abs(A.v) * 0.06) * dt);
}

// ---------- Drift ----------
// Q halten und lenken, ab 25 km/h: das Heck bricht aus (A.slip, nur Optik), die Kurve wird enger, das Auto wird langsamer. Reifenspuren und Qualm an den Hinterraedern
const DRIFT = { spuren: null, nr: 0, MAX: 600, rauch: [], bild: null, M: new THREE.Matrix4(), Q: new THREE.Quaternion(), P: new THREE.Vector3(), S: new THREE.Vector3() };
// Rueckgabe: um wie viel enger die Kurve wird
function driftStep(A, s, st, gehalten, dt) {
  const tempo = Math.abs(A.v), an = gehalten && tempo > 7 && !A.air, soll = an ? st * 0.6 * Math.min(1, (tempo - 7) / 8) : 0;
  A.slip += (soll - A.slip) * Math.min(1, dt * (an ? 3 : 5));
  if (an) A.v -= Math.sign(A.v) * (2 + Math.abs(st) * 3) * dt;
  if (Math.abs(A.slip) > 0.1 && tempo > 3) driftSpur(A, s, dt);
  return an && st ? 1.6 : 1;
}
function driftSpur(A, s, dt) {
  const D = DRIFT;
  if (!D.spuren) {
    const stoff = new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    D.spuren = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.28, 0.5).rotateX(-Math.PI / 2), stoff, D.MAX);
    D.spuren.frustumCulled = false; scene.add(D.spuren);
    D.bild = canvasTex(64, 64, c => {
      const v = c.createRadialGradient(32, 32, 2, 32, 32, 30);
      v.addColorStop(0, "rgba(230,230,232,.7)"); v.addColorStop(1, "rgba(230,230,232,0)");
      c.fillStyle = v; c.fillRect(0, 0, 64, 64);
    });
  }
  const sn = Math.sin(A.h + A.slip), cs = Math.cos(A.h + A.slip), lang = Math.max(0.5, Math.abs(A.v) * dt * 1.15);
  for (const [wx, wz] of s.wheels) {
    if (wz < 0) continue;                                                    // nur die Hinterraeder
    const x = A.x + wx * cs + wz * sn, z = A.z - wx * sn + wz * cs;
    D.Q.setFromAxisAngle(OBEN, A.h);
    D.M.compose(D.P.set(x + Math.sin(A.h) * lang / 2, A.y + 0.03, z + Math.cos(A.h) * lang / 2), D.Q, D.S.set(1, 1, lang / 0.5));
    D.spuren.setMatrixAt(D.nr++ % D.MAX, D.M);
    if (Math.random() < dt * 14) {
      const r = new THREE.Sprite(new THREE.SpriteMaterial({ map: D.bild, transparent: true, depthWrite: false, opacity: 0.6 }));
      r.position.set(x, A.y + 0.4, z); r.scale.setScalar(0.8); r.userData.t = 0;
      scene.add(r); D.rauch.push(r);
    }
  }
  D.spuren.count = Math.min(D.MAX, D.nr); D.spuren.instanceMatrix.needsUpdate = true;
}
// Qualm steigt auf und loest sich in 1,5 s auf (laeuft auch nach dem Aussteigen weiter)
function driftRauch(dt) {
  DRIFT.rauch = DRIFT.rauch.filter(r => {
    r.userData.t += dt; r.position.y += dt * 0.8; r.scale.multiplyScalar(1 + dt * 1.4);
    r.material.opacity = Math.max(0, 0.6 - r.userData.t * 0.4);
    if (r.userData.t < 1.5) return true;
    scene.remove(r); r.material.dispose(); return false;
  });
}
function driftWeg() { DRIFT.nr = 0; if (DRIFT.spuren) DRIFT.spuren.count = 0; }

// ---------- Federung ----------
// Die Karosserie haengt an einer gedachten Feder ueber den Raedern: y = Hub (m), p = Nicken (+ = Nase hoch), r = Rollen (+ = rechts hoch), angeregt von Gas, Bremse, Fliehkraft
// und Landung. Nur Optik: gefahren wird mit der Lage ohne Federung, die Raeder bleiben am Boden
const FEDER = { q: new THREE.Quaternion(), i: new THREE.Quaternion(), e: new THREE.Euler(), v: new THREE.Vector3() };
// Wert F[k] an einer Feder zum Ziel: w = Eigenfrequenz (rad/s), d = Daempfung (1 = kommt ohne Nachschwingen an). Das Tempo steht in F[k + "v"]
function feder(F, k, ziel, w, d, dt) {
  const n = dt > 0.02 ? 2 : 1, h = dt / n; let x = F[k] || 0, v = F[k + "v"] || 0;
  for (let i = 0; i < n; i++) { v += (w * w * (ziel - x) - 2 * d * w * v) * h; x += v * h; }
  F[k] = x; F[k + "v"] = v;
}
// Federweg und Neigung aus Hoehe, Spur, Radstand und Radgroesse; s.feder = { weg, roll, nick, w, d } geht vor. Ein Zweirad rollt nicht, es legt sich in die Kurve
function federWerte(A, s) {
  const h = s.bike ? 1.2 : s.bodyH, r = A.wheels[0]?.r ?? 0.35, E = s.feder || {}, weg = E.weg ?? Math.min(0.3 * r, 0.05 + 0.04 * Math.max(0, h - 1.15));
  return {
    weg, tief: Math.min(2 * weg, 0.3 * r), quer: s.track / 2 + 0.15, laengs: Math.max(...s.pts.map(Math.abs)) + s.R,
    roll: s.bike ? 0 : E.roll ?? Math.min(0.125, 2 * weg / s.track), nick: E.nick ?? Math.min(0.05, 1.6 * weg / s.wb),
    w: E.w ?? Math.max(4.6, 13 - 2.2 * h), d: E.d ?? Math.max(0.27, Math.min(0.45, 0.5 - 0.07 * h))
  };
}
const federNeu = A => ({ y: 0, p: 0, r: 0, yv: 0, pv: 0, rv: 0, al: 0, aq: 0, v0: A.v, y0: A.y, vb: 0, p0: A.pitch, pb: 0, W: federWerte(A, A.spec), wach: true });
// Ruck von aussen, zum Beispiel beim Einsteigen (m/s bzw. rad/s)
function federStoss(A, y, p, r) { A.fe ??= federNeu(A); A.fe.yv += y; A.fe.pv += p; A.fe.rv += r; A.fe.wach = true; }
function federAus(A) {
  for (const w of A.wheels) if (w.p0) { w.hub = 0; if (w.s0 !== undefined) w.spin.position.y = w.s0; else { w.piv.position.copy(w.p0); w.piv.rotation.set(0, w.piv.rotation.y, 0, "ZXY"); } }
  A.fe = null;
}

// gier = Drehrate (rad/s, + = links), faehrt = die Raeder folgen dem Boden, auch wenn die Nase nach einem Sprung noch oben ist
function federStep(A, s, dt, gier = 0, faehrt = false) {
  if (!(dt > 0)) return;
  const F = A.fe ??= federNeu(A), W = F.W, dv = A.v - F.v0;
  // Beschleunigung laengs aus dem Tempo, quer aus Tempo mal Drehrate. Aufprall (mehr als 12 km/h in einem Bild): die Nase taucht kurz ein
  F.v0 = A.v;
  F.al += (grenze(dv / dt, 45) - F.al) * Math.min(1, dt * 10); F.aq += (grenze(A.v * gier, 90) - F.aq) * Math.min(1, dt * 12);
  if (Math.abs(dv) > 3.5) F.pv += Math.sign(dv) * Math.min(1.4, Math.abs(dv) * 0.07);
  // Die Karosserie ist traege: hebt oder senkt sich das Auto ploetzlich, kommt sie erst nach (im Sprung haengen die Raeder, beim Landen taucht sie ein)
  const hub = A.y - F.y0, vb = F.vb; F.y0 = A.y;
  if (Math.abs(hub) > 1.5) F.vb = 0; else { F.vb += (hub / dt - F.vb) * Math.min(1, dt * 28); F.yv = grenze(F.yv - (F.vb - vb), 2.2); }
  const pb = F.pb; F.pb += (grenze((A.pitch - F.p0) / dt, 6) - F.pb) * Math.min(1, dt * 20); F.p0 = A.pitch; F.pv -= (F.pb - pb) * 0.5;
  // Fliehkraft drueckt nach aussen, Gas senkt das Heck, Bremsen die Nase; beides laeuft in eine Grenze
  feder(F, "y", 0, W.w, W.d, dt); feder(F, "p", W.nick * Math.tanh(F.al / 20), W.w * 0.9, W.d, dt); feder(F, "r", -W.roll * Math.tanh(F.aq / 20), W.w * 0.82, W.d, dt);
  for (const [k, a, b] of [["y", -W.weg, W.weg * 0.7], ["p", -1.4 * W.nick, 1.4 * W.nick], ["r", -1.35 * W.roll, 1.35 * W.roll]]) {
    const v = k + "v";
    if (F[k] < a) { F[k] = a; if (F[v] < 0) F[v] *= -0.15; } else if (F[k] > b) { F[k] = b; if (F[v] > 0) F[v] *= -0.15; }
  }
  for (const w of A.wheels) {
    w.p0 ??= w.piv.position.clone(); w.hub ??= 0;
    const z = faehrt && !A.air ? grenze(w.p0.z * Math.sin(A.pitch) - A.y, W.weg) : 0;
    w.hub += (z - w.hub) * Math.min(1, dt * 22);
  }
  F.wach = Math.abs(F.y) + Math.abs(F.p) + Math.abs(F.r) > 0.0012 || Math.abs(F.yv) + Math.abs(F.pv) + Math.abs(F.rv) > 0.006;
}
// Lage des Autos samt Federung setzen; die Raeder bekommen die Gegenbewegung
function setze(A) {
  const g = A.g, F = A.fe;
  g.position.set(A.x, A.y, A.z); g.rotation.set(A.pitch, A.h + A.slip, A.neig, "YXZ");
  if (A.neig) { const K = reifenKante(A); g.position.y += K.flach * Math.abs(Math.sin(A.neig)) + K.rund * (1 - Math.cos(A.neig)); }
  if (!F) return;
  const W = F.W; let { y, p, r } = F;
  if (A.spec.bike) {                                                         // die Raeder federn in Gabel und Schwinge
    g.position.add(FEDER.v.set(0, y, 0).applyQuaternion(g.quaternion)); g.quaternion.multiply(FEDER.q.setFromEuler(FEDER.e.set(p, 0, 0)));
    for (const w of A.wheels) { w.s0 ??= w.spin.position.y; w.spin.position.y = w.s0 + (w.hub || 0) - y + p * (w.front ? -1 : 1) * A.spec.wb / 2; }
    return;
  }
  // Kurve, Bremsen und Landung zusammen: keine Ecke sinkt tiefer als W.tief, sonst schleift sie
  const eck = Math.abs(r) * W.quer + Math.abs(p) * W.laengs - y;
  if (eck > W.tief) { const f = W.tief / eck; p *= f; r *= f; if (y < 0) y *= f; }
  g.position.add(FEDER.v.set(0, y, 0).applyQuaternion(g.quaternion));
  g.quaternion.multiply(FEDER.q.setFromEuler(FEDER.e.set(p, 0, r))); FEDER.i.copy(FEDER.q).invert();
  for (const w of A.wheels) if (w.p0) { w.piv.position.set(w.p0.x, w.p0.y + w.hub - y, w.p0.z).applyQuaternion(FEDER.i); w.piv.rotation.set(-p, w.piv.rotation.y, -r, "ZXY"); }
}

// ---------- Zweirad ----------
// s.bike = zwei Raeder hintereinander. A.neig = Schraeglage in rad (+ = nach links). Mit s.staender lehnt es abgestellt um diesen Winkel auf dem Seitenstaender; das Teil dazu traegt
// userData.staender und klappt selbst ein, sobald das Motorrad aufgerichtet ist
// Halbe flache Breite und Schulter des breitesten Reifens, einmal gemessen: schraeg steht er auf der Kante, das Rad kommt um so viel hoeher
function reifenKante(A) {
  if (A.kante) return A.kante;
  let b = 0, r = 0.32;
  for (const w of A.wheels) w.spin.traverse(o => {
    if (!o.isMesh) return;
    o.geometry.computeBoundingBox(); const B = o.geometry.boundingBox, h = (B.max.x - B.min.x) / 2;
    if ((B.max.y > w.r * 0.9 || B.max.z > w.r * 0.9) && h > b) { b = h; r = w.r; }
  });
  const rund = Math.min(0.6 * b, 0.3 * r); return A.kante = { flach: Math.max(0, b - rund), rund, b };
}
// Schraeglage aus der Fliehkraft, bis 41 Grad, mit sehr breiten Reifen weniger
function legenStep(A, dt) { if (dt > 0) feder(A, "neig", Math.max(0.5, 0.74 - 0.7 * Math.max(0, reifenKante(A).b - 0.1)) * Math.tanh(A.v * A.gier / 14), 7.5, 0.8, dt); }
// Staender einmal so kuerzen, dass sein Fuss bei der Schraeglage w genau auf dem Boden steht
function staenderAnpassen(g, w) {
  let S = null; g.traverse(o => { if (!S && o.userData.staender) S = o; });
  if (!S || !w) return;
  g.updateMatrixWorld(true);
  const v = new THREE.Vector3(), nach = new THREE.Matrix4().copy(S.parent.matrixWorld).invert(); let x = 0, y = 9;
  S.traverse(o => {
    if (!o.isMesh) return;
    const P = o.geometry.attributes.position, M = new THREE.Matrix4().multiplyMatrices(nach, o.matrixWorld);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); if (v.y < y) { x = v.x; y = v.y; } }
  });
  S.scale.y = Math.max(0.6, Math.min(1.25, (S.position.y - Math.abs(x) * Math.tan(w) + 0.004) / (S.position.y - y)));
}

// ---------- Kamera ----------
const BLICK = { yaw: 0, pitch: -0.12, innen: false };   // Blickrichtung beim Fahren (Maus) und Fahrersicht (V)
// Mit dem Tempo weitet sich das Bild (70 bis 82 Grad) und die Kamera rueckt naeher und tiefer: ab rund 20 km/h, voll ab 160
function tempoGefuehl(v) { const x = clamp01((v - 5.5) / 39), k = x * x * (3 - 2 * x); return { fov: 70 + 12 * k, weit: 1 - 0.22 * k, hoch: -0.45 * k }; }
// Beim Steuern schwenkt die Kamera leicht in die Kurve, kippt hinein (kipp = Staerke, beim Zweirad mehr) und laeuft der Drehung einen Hauch hinterher
function blickStep(K, gier, quer, dt, kipp) {
  if (dt > 0) { feder(K, "dreh", 0.14 * Math.tanh(gier / 0.8), 5.5, 1, dt); feder(K, "kipp", 0.024 * kipp * Math.tanh(quer / 18), 5, 0.9, dt); K.n = (K.n + gier * dt) * Math.max(0, 1 - dt / 0.11); }
  K.nach = 0.055 * Math.tanh(K.n / 0.055);
}
function folgeKamera(A, s, dt) {
  // Lenken dreht den Blick mit; ab 3 m/s gleitet er hinter das Auto (rueckwaerts davor)
  BLICK.yaw += A.h - A.hAlt; A.hAlt = A.h;
  if (Math.abs(A.v) > 3) BLICK.yaw += winkel(A.h + (A.v < 0 ? Math.PI : 0) - BLICK.yaw) * Math.min(1, dt * 1.2);
  A.camV += ((A.air ? 0 : Math.abs(A.v)) - A.camV) * Math.min(1, dt * 2.5);
  const T = tempoGefuehl(A.camV), K = A.blick, F = A.fe, innen = BLICK.innen && !!s.seat;
  if (Math.abs(camera.fov - T.fov) > 0.05) { camera.fov = T.fov; camera.updateProjectionMatrix(); }
  scheibenAus(A, innen); blickStep(K, A.gier, A.v * A.gier, dt, s.bike ? 1.8 : 1);
  if (innen) {
    camera.position.set(...s.seat).applyQuaternion(A.g.quaternion).add(A.g.position);
    camera.rotation.set(BLICK.pitch, BLICK.yaw + K.dreh * 1.2, K.kipp + (F ? F.r * 0.4 : 0) + A.neig * 0.35, "YXZ");
    return;
  }
  const weit = s.camD * T.weit, yaw = BLICK.yaw - K.nach, y = s.camH + A.y + (F ? F.y : 0), hoch = Math.max(0.9, Math.min(7, 2.2 - BLICK.pitch * 6)) - 0.4 + T.hoch;
  camera.position.set(A.x + Math.sin(yaw) * weit, Math.max(0.3, y + Math.max(0.5, hoch)), A.z + Math.cos(yaw) * weit);
  camera.up.copy(OBEN); camera.lookAt(A.x, y + 0.3, A.z);
  camera.rotateOnWorldAxis(OBEN, K.dreh); camera.rotateZ(K.kipp);
}

// ---------- Ein Bild fahren ----------
function fahrtStart(A) {
  Object.assign(A, { gier: 0, camV: 0, hAlt: A.h, leerAlt: true, blick: { dreh: 0, kipp: 0, n: 0, nach: 0 } });
  Object.assign(BLICK, { yaw: A.h, pitch: -0.12, innen: false });
  federStoss(A, -0.3, 0, A.spec.bike ? 0 : 0.22);                            // beim Einsteigen sackt es links kurz ein
}
// Aussteigen: das Auto steht am Boden, so wie man es zuletzt gesehen hat (auch mitten im Drift oder Sprung)
function fahrtEnde(A) { Object.assign(A, { h: A.h + A.slip, slip: 0, y: 0, vy: 0, air: false, pitch: 0, gier: 0, v: 0 }); scheibenAus(A, false); }
function fahren(dt) {
  const A = AKT, s = A.spec, leer = down("Space");
  const th = down("KeyW", "ArrowUp") ? 1 : down("KeyS", "ArrowDown") ? -1 : 0, st = (down("KeyA", "ArrowLeft") ? 1 : 0) - (down("KeyD", "ArrowRight") ? 1 : 0);
  lenkStep(A, s, st, dt);
  const dh = A.v * (Math.tan(A.steer) / s.wb) * dt * driftStep(A, s, st, down("KeyQ"), dt);
  A.h += dh; A.gier = dt > 0 && !A.air ? dh / dt : 0;
  antriebStep(A, s, th, dt);
  // Leertaste: Sprung ab 50 km/h, wenn das Auto einen hat, sonst Handbremse
  if (!s.jump) { if (leer) A.v -= Math.sign(A.v) * Math.min(Math.abs(A.v), 14 * dt); }
  else if (leer && !A.leerAlt && !A.air && A.v >= 14) { A.air = true; A.vy = 7.5; A.v += A.duese ? 6 : 3; A.schub = 0.9; toast("Sprung!"); }
  A.leerAlt = leer;
  if (A.air) {
    A.vy -= 14 * dt; A.y += A.vy * dt;
    const nase = Math.max(-0.12, Math.min(0.2, Math.atan2(A.vy, Math.max(8, Math.abs(A.v))) * 0.4));
    A.pitch += (nase - A.pitch) * Math.min(1, dt * 2);
    if (A.y <= 0) { A.y = 0; A.vy = 0; A.air = false; }
  } else A.pitch -= A.pitch * Math.min(1, dt * 10);
  A.v = Math.max(th < 0 ? -8 : -16, Math.min(s.maxF + (A.air ? 6 : 0), A.v));
  A.x -= Math.sin(A.h) * A.v * dt; A.z -= Math.cos(A.h) * A.v * dt;
  for (const w of A.wheels) { w.spin.rotation.x -= A.v * dt / w.r; if (w.front) w.piv.rotation.y = A.steer; }
  if (s.bike) legenStep(A, dt);
  federStep(A, s, dt, A.gier, true); setze(A); folgeKamera(A, s, dt); lampenStep(A, dt);
  tonUpdate(A.v, th > 0 ? 1 : 0, A.air);
  $("speed").textContent = Math.round(Math.abs(A.v) * 3.6) + " km/h";
}
// Blaulicht oder Warnlicht blinkt beim Fahren (A.blink = die zwei Werkstoffe); beim Sprung zuendet die Duese (A.duese = ihr Werkstoff, A.flamme = das Feuer dahinter)
function lampenStep(A, dt) {
  if (A.blink) { const an = Math.sin(performance.now() / 1000 * 6) > 0; A.blink.forEach((m, i) => { m.emissiveIntensity = (i % 2 === 0) === an ? 2.6 : 0.2; }); }
  A.schub = Math.max(0, A.schub - dt);
  if (A.duese) A.duese.emissiveIntensity = Math.min(2.5, A.schub * 4);
  if (A.flamme) { const k = Math.min(1, A.schub * 2); A.flamme.visible = k > 0.02; A.flamme.scale.set(0.8 + 0.3 * k, 0.8 + 0.3 * k, k); }
}
// Nach dem Fahren schwingt die Federung aus, ein Zweirad sinkt auf seinen Staender
function ausfedern(A, dt) {
  const s = A.spec, z = s.staender || 0; federStep(A, s, dt); if (s.bike) feder(A, "neig", z, 5.5, 0.7, dt);
  if (!A.fe.wach && Math.abs(A.neig - z) < 0.001 && Math.abs(A.neigv || 0) < 0.008) { federAus(A); if (s.bike) A.neig = z; }
  if (A.schub) { A.schub = 0; lampenStep(A, 0); }
  setze(A);
}
