// Schnellboot, Fassung 1: Rumpf aus Querschnitten mit runder Kimm, Bug spitz mit hochgezogenem Vorfuss. Wasserlinie auf y 0, vorne = -z, x rechts.
// Aus dem Batverse hierher umgezogen (Nicolas 2026-12-31).
"use strict";

// Rumpf als Loft aus Querschnitten wie beim Spectre (Nicolas 2026-11-16 "Schiffe zu eckig - Regel wie beim Rolls Spectre"): Stationen alle L/80,
// Querschnitt mit runder Kimm, Bug spitz zulaufend (Wurzelkurve) mit hochgezogenem Vorfuss, Heck abgerundet; weich schattiert (mergeVertices). Vorne = -z, y relativ zur Wasserlinie.
// o: { L, W, keel (y Kiel), split (y Farbwechsel), deck (y Deck), bow (Laenge Bugzulauf), stern (Laenge Heckrundung), sheer (Deckanstieg am Bug), lower, upper (Materialien) }
function shipHull(g, o) {
  const hw = f => {
    const ub = Math.max(0, (f - (o.L / 2 - o.bow)) / o.bow), us = Math.max(0, ((-o.L / 2 + o.stern) - f) / o.stern);
    return Math.max(0.25, o.W / 2 * Math.sqrt(Math.max(0, 1 - ub ** 1.6)) * Math.sqrt(1 - 0.45 * us * us));
  };
  const keel = f => {
    const ub = Math.max(0, (f - (o.L / 2 - o.bow)) / o.bow);
    return o.keel + (o.split - o.keel) * 0.85 * ub * ub;
  };
  const dk = f => {
    const ub = Math.max(0, (f - (o.L / 2 - o.bow * 1.4)) / (o.bow * 1.4));
    return o.deck + o.sheer * ub * ub;
  };
  const n = 80, st = [], up = [];
  for (let i = 0; i <= n; i++) {
    const f = -o.L / 2 + o.L * i / n, h = hw(f), yb = keel(f), rb = Math.min(h * 0.9, (o.split - o.keel) * 0.6, o.W * 0.12), p = [[0, yb]];
    for (let k = 0; k <= 5; k++) {
      const a = -Math.PI / 2 + k / 5 * Math.PI / 2;
      p.push([h - rb + rb * Math.cos(a), yb + rb + rb * Math.sin(a)]);
    }
    p.push([h, o.split - 0.6], [h, o.split]);
    st.push([f, p]);
    const yd = dk(f);
    const e = Math.min(0.25, h * 0.2);
    up.push([f, [[0, o.split - 0.01], [h - e, o.split - 0.01], [h, o.split + 0.25], [h, o.split + 0.8], [h + 0.02, yd - 0.8], [h + 0.02, yd - 0.25], [h - e, yd],
      [0, yd]]]);
  }   // Zwischenpunkte an den Kanten: sonst mittelt mergeVertices die ganze Seite mit Boden/Deck (grauer Streifen)
  for (const [S, m] of [[st, o.lower], [up, o.upper]]) {
    const mesh = loftIn(g, S.slice().reverse(), m),   /* Reihenfolge umgedreht: sonst zeigen die Flaechen nach innen (Nicolas: man konnte von unten hineinschauen) */ geo = mergeVertices(mesh.geometry);
    geo.computeVertexNormals();
    mesh.geometry = geo;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }
  return { hw, dk };
}
// ---------- Schnellboot ----------
function bauSchnellboot() {
  const g = new THREE.Group(), blk = shipMat(0x121316, { roughness: 0.3, metalness: 0.3 }), grey = shipMat(0x2e3238, { roughness: 0.6 }),
    gold = shipMat(0xd9b24a, { metalness: 0.7, roughness: 0.3 }), seatM = shipMat(0x3a3d42, { roughness: 0.8 }),
      glass = new THREE.MeshStandardMaterial({ color: 0x9fb8c8, transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.3, side: THREE.DoubleSide });
  const H = shipHull(g, { L: 8, W: 2.5, keel: -0.55, split: 0.12, deck: 0.8, bow: 3.4, stern: 0.4, sheer: 0.3, lower: grey, upper: blk });
  {
    const sh = new THREE.Shape(), P = [];
    for (let i = 0; i <= 30; i++) {
      const f = -4 + 8 * i / 30;
      P.push([H.hw(f) * 0.92, -f]);
    }
    sh.moveTo(-P[0][0], P[0][1]);
    for (const [x, z] of P) sh.lineTo(-x, z);
    for (let i = P.length - 1; i >= 0; i--) sh.lineTo(P[i][0], P[i][1]);
    const geo = new THREE.ShapeGeometry(sh);
    geo.rotateX(Math.PI / 2);
    geo.translate(0, 0.78, 0);
    const d = new THREE.Mesh(geo, seatM);
    d.material.side = THREE.DoubleSide;
    g.add(d);
  }   // Deck
  for (const s of [-1, 1]) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 5.6), gold);
    st.position.set(s * 1.24, 0.55, 0.3);
    st.rotation.y = s * 0.035;
    g.add(st);
  }   // Goldstreifen
  shipRBox(g, grey, 0, 0.78, -0.2, 1.0, 0.7, 0.6, 0.15);                  // Steuerkonsole
  const ws = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.45, 20, 1, true, -1.1, 2.2), glass);
  ws.position.set(0, 1.55, 0.6);
  ws.rotation.set(0, Math.PI, 0);
  ws.scale.set(1, 1, 0.7);
  g.add(ws);   // gebogene Scheibe
  for (const x of [-0.45, 0.45]) shipRBox(g, seatM, x, 0.78, 0.6, 0.6, 0.55, 0.6, 0.15);   // zwei Sitze
  shipRBox(g, seatM, 0, 0.78, 2.6, 2.0, 0.5, 0.8, 0.2);                  // Heckbank
  for (const x of [-0.5, 0.5]) {
    shipRBox(g, blk, x, 0.3, 4.15, 0.42, 1.0, 0.5, 0.12);
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 0.3), grey);
    s.position.set(x, -0.03, 4.2);
    g.add(s);
  }   // Aussenborder
  for (const s of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 6), gold);
    r.rotation.x = Math.PI / 2;
    r.position.set(s * 0.86, 1.18, -2.2);
    r.rotation.z = -s * 0.16;
    g.add(r);
    for (const z of [-3.1, -1.3]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), gold);
      p.position.set(s * (0.86 - (-2.2 - z) * 0.16), 0.95, z);
      g.add(p);
    }
  }   // Reling am Bug mit Stuetzen
  g.traverse(o => { if (o.isMesh) {
    o.castShadow = true;
    o.receiveShadow = true;
  } });
  return g;
}
