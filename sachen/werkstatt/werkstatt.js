// Werkstatt – Ablauf: genau ein Objekt auf einer flachen Platte, zum Ansehen, Fahren, Drehen und Durchfliegen. Aufbau und Bedienung wie die Werkstatt im Batverse.
// Beim Oeffnen laedt nur der Kern (index.html). Ein Objekt holt beim Auswaehlen genau seine Dateien (liste.js), wird gebaut und beim Wechsel wieder weggeworfen.
"use strict";
const START = { x: 0, z: 0, h: -Math.PI / 2 };                               // Mitte der Platte, Front nach Osten (+x)
let AKT = null;                                                              // was gerade dasteht, siehe aufstellen()
let modus = "orbit";                                                         // orbit = Ansehen, drive = Fahren, spin = Drehteller, geist
const $info = $("info"), ver = $("ver");
// Rechtsklick (Handy: lang druecken) kopiert die Koordinaten, auch im Geist
installOrbitPick({ renderer, camera, controls, scene, title: "Werkstatt", mode: () => WAHL.name + ", " + (modus === "geist" ? "Geist" : "Orbit-Ansicht"), active: () => controls.enabled || modus === "geist" });

// ---------- Auswahl ----------
// Jedes Objekt steht einmal in seiner Liste, mit der neusten Fassung; aeltere waehlt man darunter ("Version").
// Die erste Fassung heisst wie das Objekt, danach kommt die Nummer dazu, vor einem Zusatz in Klammern: "Rabe 2 (Motorrad)"
const mitNummer = (name, nr) => nr > 1 ? name.replace(/( \([^)]*\))?$/, zusatz => " " + nr + zusatz) : name;
const OBJEKTE = WK_OBJEKTE.flatMap(o => o.fassungen.map((f, i) => ({ ...f, gruppe: o, nr: i + 1, name: mitNummer(o.name, i + 1) })));
const fassungen = o => OBJEKTE.filter(f => f.gruppe === o).reverse(), neuste = o => fassungen(o)[0];   // neuste zuerst
const LISTEN = new Map();
for (const [art, text] of WK_LISTEN) {
  const L = WK_OBJEKTE.filter(o => o.liste === art).map(o => neuste(o).name).sort((a, b) => a.localeCompare(b, "de", { numeric: true, sensitivity: "base" }));
  if (!L.length) continue;
  const schild = document.createElement("label"), liste = document.createElement("select");
  schild.htmlFor = liste.id = "w-" + art; schild.textContent = text;
  liste.append(new Option("– wählen –", ""), ...L.map(n => new Option(n, n)));
  liste.options[0].hidden = true;
  liste.onchange = () => { liste.blur(); zeigen(liste.value); };
  $("fassung").before(schild, liste); LISTEN.set(art, liste);
}
ver.onchange = () => { ver.blur(); zeigen(ver.value); };
function auswahl(O) {
  for (const [art, liste] of LISTEN) { const da = art === O.gruppe.liste; liste.value = da ? neuste(O.gruppe).name : ""; liste.classList.toggle("leer", !da); }
  const L = fassungen(O.gruppe);
  $("fassung").hidden = L.length < 2;
  ver.replaceChildren(...L.map((f, i) => new Option("Version " + f.nr + (i ? "" : " (neuste)"), f.name)));
  ver.value = O.name;
}

// ---------- Objekt laden und entladen ----------
const WAHL = { nr: 0, name: "" };
// Einmal zeichnen lassen, bevor es weiterrechnet (die Uhr hilft, wenn der Tab verdeckt ist)
const malen = () => new Promise(weiter => { requestAnimationFrame(() => setTimeout(weiter, 0)); setTimeout(weiter, 60); });
async function zeigen(name) {
  const O = OBJEKTE.find(o => o.name === name) || neuste(WK_OBJEKTE[0]), nr = ++WAHL.nr, gilt = () => nr === WAHL.nr;   // gilt: inzwischen nichts anderes gewaehlt
  auswahl(O); merken(O.name);
  if (modus === "drive" || modus === "spin") setModus("orbit");
  weg(); $info.innerHTML = note("Wird geladen …"); await malen();
  try {
    await holen(O.dateien); if (!gilt()) return;
    $info.innerHTML = note("Wird gebaut …"); await malen();
    const b = await bauen(O, gilt); if (gilt()) aufstellen(O, b);
  } catch (e) {
    console.error(O.name + ":", e); if (!gilt()) return;
    weg(); $info.innerHTML = note("Lässt sich nicht bauen: " + (e.message || e));
  }
}
// Bauplan ausfuehren; ein Generator bekommt nach jedem Teil Gelegenheit zu einer Pause
async function bauen(O, gilt) {
  const G = O.bau(); if (!G.next) return G.isObject3D ? { g: G } : G;
  let r = G.next(), t = performance.now();
  while (!r.done && gilt()) { if (performance.now() - t > 30) { await malen(); t = performance.now(); } r = G.next(); }
  return r.value;
}
function aufstellen(O, b) {
  const spec = O.spec ? { camD: 8, camH: 1.2, bodyH: 1.3, pts: [0], R: 2.5, wheels: [], ...O.spec() } : null;
  // Glas wirft keinen Schatten, sonst ist es innen dunkel
  b.g.traverse(o => { if (o.isMesh) { o.castShadow = ![].concat(o.material).every(m => m.transparent); o.receiveShadow = true; } });
  b.g.updateMatrixWorld(true);
  const box = new THREE.Box3();                                              // Masse ohne Glas und Lichtscheine
  b.g.traverseVisible(o => { if (o.isMesh && !(o.material.transparent && !o.material.depthWrite)) box.expandByObject(o); });
  const size = box.getSize(new THREE.Vector3()), staender = spec && spec.staender || 0;
  if (staender) staenderAnpassen(b.g, staender);
  // boden = Hoehe zum Ansehen: Boote haben ihre Wasserlinie auf 0 und stehen hier mit dem Kiel auf der Platte
  AKT = { O, g: b.g, spec, size, wheels: b.wheels || [], ...START, boden: spec ? 0 : -box.min.y, v: 0, vy: 0, air: false, steer: 0, stDir: 0, stHold: 0, slip: 0, pitch: 0, gier: 0, neig: staender, schub: 0, fe: null,
    licht: b.licht || null, lichtAn: true, innen: b.innen || null, blink: b.beacon || null, duese: b.jetM || null, flamme: b.flame || null, dreht: b.radar || null, extras: {} };
  AKT.y = AKT.boden;
  if (!spec) AKT.h = 0;
  for (const n in EXTRAS) if (b[n]) AKT.extras[n] = { f: b[n], an: false, k: 0 };
  scene.add(b.g); setze(AKT); plattenLegen(); schattenWeite(Math.max(5, size.length() * 0.7 + 1.5)); infotafel(AKT);
  if (modus !== "geist") kameraAuf(AKT);
}
function weg() {
  innenAus(); tonStop(true); driftWeg(); if (!AKT) return;
  scene.remove(AKT.g); wegwerfen(AKT.g); AKT = null;
}
// Netze, Bilder und Materialien aus dem Speicher der Grafikkarte. Gemeinsam benutzte legt three.js beim naechsten Gebrauch selbst wieder an.
// Der Schattendurchgang haelt das zuletzt benutzte Bild fest und laedt es nach dem Freigeben nochmals hoch: darum kommen die Bilder beim naechsten Wechsel ein zweites Mal dran
let letzteBilder = new Set();
function wegwerfen(g) {
  const stoffe = new Set(), bilder = new Set();
  g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); for (const m of [].concat(o.material || [])) stoffe.add(m); });
  for (const m of stoffe) { for (const k in m) if (m[k]?.isTexture && k !== "envMap") bilder.add(m[k]); m.dispose(); }
  for (const b of [...letzteBilder, ...bilder]) b.dispose();
  letzteBilder = bilder;
}
function merken(name) {
  WAHL.name = name; document.title = name + " – Werkstatt";
  history.replaceState(null, "", "#" + encodeURIComponent(name));
  try { localStorage.setItem("random-werkstatt", name); } catch (e) {}
}
const ausAdresse = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return ""; } };
addEventListener("hashchange", () => { const n = ausAdresse(); if (n !== WAHL.name && OBJEKTE.some(o => o.name === n)) zeigen(n); });

// ---------- Infotafel ----------
// Was ein Modell ausser g und wheels liefern darf: licht(k) mit k = 1 an, 0 aus; innen = [[Auge], [Ziel]] in Fahrzeugkoordinaten;
// bewegliche Teile als Funktion mit k = 0 zu .. 1 offen: [Text zum Oeffnen, Text zum Schliessen, Sekunden auf, zu, nur im Stand]. Die Knoepfe erscheinen dann von selbst
const EXTRAS = {
  tueren: ["Türen öffnen", "Türen schliessen", 1.5, 1.2, true],
  kofferraum: ["Kofferraum öffnen", "Kofferraum schliessen", 1.6, 1.4, true],
  fluegel: ["Spoiler hochfahren", "Spoiler einfahren", 1.4, 1.2],
  dach: ["Dach aufsetzen", "Dach abnehmen", 2.4, 2.2],
  schirm: ["Dachbildschirm ausklappen", "Dachbildschirm einklappen", 2.6, 2.2],
  waffe: ["Raketenwerfer ausfahren", "Raketenwerfer einfahren", 2.6, 2.2],
  kran: ["Kranarme ausschwenken", "Kranarme einschwenken", 3, 3, true],
  gitter: ["Schutzgitter hochklappen", "Schutzgitter herunterklappen", 1.4, 1.2]
};
const note = t => `<div class="note">${t}</div>`, knopf = (was, text) => note(`<button type="button" data-was="${was}">${text}</button>`);
function infotafel({ size, spec: s, licht, innen, extras }) {
  const zahl = v => String(Math.round(v * 100) / 100).replace(".", ","), zeile = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`, m = v => zahl(v) + " m";
  $info.innerHTML = "<table>" + zeile("Länge", m(size.z)) + zeile("Breite", m(size.x)) + zeile("Höhe", m(size.y))
    + (s ? zeile("Radstand", m(s.wb)) + zeile("Spur", m(s.track)) + zeile("Höchstgeschw.", Math.round(s.maxF * 3.6) + " km/h") + zeile("Beschleunigung", zahl(s.acc) + " m/s²") : "") + "</table>"
    + (licht ? knopf("licht", "Licht aus") : "") + Object.keys(extras).map(n => knopf(n, EXTRAS[n][0])).join("") + (innen ? knopf("innen", "Innen ansehen") : "");
}
const beschriften = (was, text) => { const b = $info.querySelector(`[data-was="${was}"]`); if (b) b.textContent = text; };
$info.addEventListener("click", e => { const was = e.target.closest("[data-was]")?.dataset.was; if (!was || !AKT) return; was === "licht" ? lichtSchalten() : was === "innen" ? innenSchalten() : extraSchalten(was); });
function lichtSchalten() { const A = AKT; if (!A || !A.licht) return; A.lichtAn = !A.lichtAn; A.licht(A.lichtAn ? 1 : 0); beschriften("licht", A.lichtAn ? "Licht aus" : "Licht an"); }
function extraSchalten(n, an = !AKT.extras[n].an) {
  if (an && EXTRAS[n][4] && modus === "drive") return toast("Geht nur im Stand");
  AKT.extras[n].an = an; beschriften(n, EXTRAS[n][an ? 1 : 0]);
}
function extraStep(dt) {
  if (AKT) for (const n in AKT.extras) {
    const X = AKT.extras[n], ziel = X.an ? 1 : 0; if (X.k === ziel) continue;
    X.k = X.an ? Math.min(1, X.k + dt / EXTRAS[n][2]) : Math.max(0, X.k - dt / EXTRAS[n][3]);
    X.f(n === "tueren" ? sst(0, 1, X.k) : X.k);
  }
}
// Blick in den Innenraum, nochmal = zurueck
let INNEN = null;
function innenAus() { if (!INNEN) return; controls.minDistance = 1; camera.near = 0.15; camera.updateProjectionMatrix(); INNEN = null; beschriften("innen", "Innen ansehen"); }
function innenSchalten() {
  if (modus !== "orbit") setModus("orbit");
  if (INNEN) { camera.position.copy(INNEN.auge); controls.target.copy(INNEN.ziel); innenAus(); return; }
  const ort = p => AKT.g.localToWorld(new THREE.Vector3(...p));
  INNEN = { auge: camera.position.clone(), ziel: controls.target.clone() };
  controls.minDistance = 0.05; camera.near = 0.03; camera.updateProjectionMatrix();
  AKT.g.updateMatrixWorld(true); camera.position.copy(ort(AKT.innen[0])); controls.target.copy(ort(AKT.innen[1])); beschriften("innen", "Aussen ansehen");
}

// ---------- Ansicht ----------
const MODI = ["orbit", "drive", "spin", "geist"];
for (const m of MODI) $("m-" + m).onclick = () => setModus(m);
$("ui").addEventListener("click", e => { if (!steht()) e.target.closest("button")?.blur(); });   // sonst loest die Leertaste beim Fahren den Knopf nochmals aus
const steht = () => modus === "orbit" || modus === "spin";
function setModus(m) {
  if (m === "drive" && !(AKT && AKT.spec)) { if (AKT) toast("Hier gibt es nichts zu fahren"); return; }
  const war = modus, neu = m !== war; modus = m;
  for (const k of MODI) $("m-" + k).setAttribute("aria-pressed", String(k === m));
  for (const k of ["drive", "geist"]) document.body.classList.toggle(k, k === m);
  $("speed").hidden = m !== "drive"; controls.enabled = steht();
  camera.fov = steht() ? 45 : 70; groesse();
  if (m !== "orbit") innenAus();
  if (neu && war === "drive" && AKT) { fahrtEnde(AKT); tonStop(); }
  if (neu && war === "geist") geistEnde();
  if (neu && m === "drive") { for (const n in AKT.extras) if (EXTRAS[n][4]) extraSchalten(n, false); fahrtStart(AKT); tonStart(AKT.spec.ton); }
  if (neu && m === "geist") geistStart();
  if (steht()) { if (document.pointerLockElement) document.exitPointerLock(); if (war === "drive" && AKT) controls.target.set(AKT.x, AKT.size.y * 0.45, AKT.z); }
  maushinweis();
}
// Kamera schraeg vor das Objekt, auf schmalen Bildschirmen weiter weg
function kameraAuf({ x, z, size: s }) {
  const k = Math.max(1, 1.05 / (innerWidth / innerHeight)), y = s.y * 0.45, l = Math.max(s.x, s.z, s.y * 1.3);
  controls.target.set(x, y, z);
  camera.position.set(x + (l * 0.95 + 1.3) * k, y + (s.y * 0.55 + 1.1 + l * 0.12) * k, z + (l * 1.1 + 1.3) * k);
  controls.update();
}
// Die Bildmitte liegt im freien Teil neben der Tafel (beim Fahren und im Geist in der Fenstermitte), am Handy darunter
function groesse() {
  const w = innerWidth, h = innerHeight, tafel = $("ui").getBoundingClientRect(), schmal = w <= 680;
  if (renderer.domElement.clientWidth !== w || renderer.domElement.clientHeight !== h) renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.setViewOffset(w, h, schmal || !steht() ? 0 : -tafel.right / 2, schmal ? -tafel.bottom / 2 : 0, w, h);
}
addEventListener("resize", groesse); new ResizeObserver(groesse).observe($("ui"));

// ---------- Maus und Tasten ----------
// Fahren und Geist: Linksklick faengt die Maus, nochmal Linksklick oder Esc gibt sie frei
const leinwand = renderer.domElement, TOUCH = matchMedia("(pointer: coarse)").matches, MAUS = 0.00125;
document.body.classList.toggle("touch", TOUCH);
const gefangen = () => document.pointerLockElement === leinwand;
function maushinweis() { $("maus").hidden = steht() || TOUCH || gefangen(); }
document.addEventListener("pointerlockchange", maushinweis);
leinwand.addEventListener("mousedown", e => { if (e.button !== 0 || steht() || TOUCH) return; if (gefangen()) document.exitPointerLock(); else leinwand.requestPointerLock()?.catch?.(() => {}); });
function umsehen(dx, dy) { const B = modus === "geist" ? GEIST : BLICK; B.yaw -= dx * MAUS; B.pitch = grenze(B.pitch - dy * MAUS, 1.5); }
addEventListener("mousemove", e => { if (gefangen() && !steht()) umsehen(e.movementX, e.movementY); });
// Handy: ueber das Bild wischen dreht den Blick
let wisch = null;
leinwand.addEventListener("pointerdown", e => { if (TOUCH && !steht()) wisch = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
leinwand.addEventListener("pointermove", e => { if (!wisch || wisch.id !== e.pointerId || steht()) return; umsehen((e.clientX - wisch.x) * 3, (e.clientY - wisch.y) * 3); wisch.x = e.clientX; wisch.y = e.clientY; });
for (const t of ["pointerup", "pointercancel"]) leinwand.addEventListener(t, () => { wisch = null; });

const tasten = new Set(), down = (...c) => c.some(k => tasten.has(k));
addEventListener("keydown", e => {
  if (e.target.tagName === "SELECT" || e.ctrlKey || e.altKey || e.metaKey) return;
  tasten.add(e.code);
  if (!steht() && ["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  const ziffer = /^(?:Digit|Numpad)([1-5])$/.exec(e.code);
  if (ziffer) setModus(MODI[Math.min(4, ziffer[1]) - 1]);                    // 5 = Geist wie im Batverse
  else if (e.code === "KeyG") setModus(modus === "geist" ? "orbit" : "geist");
  else if (e.code === "Escape") { if (modus === "geist" && !gefangen()) setModus("orbit"); }
  else if (e.code === "KeyM") { TON.stumm = !TON.stumm; if (TON.stumm) tonStop(true); else if (modus === "drive") tonStart(AKT.spec.ton); toast(TON.stumm ? "Ton aus (M)" : "Ton an (M)"); }
  else if (e.code === "KeyO") lichtSchalten();
  else if (modus === "geist") return;                                        // die uebrigen Tasten gehoeren dort zum Fliegen
  else if (e.code === "KeyF" || (e.code === "KeyE" && modus !== "drive")) setModus(modus === "drive" ? "orbit" : "drive");
  else if (e.code === "KeyV") BLICK.innen = !BLICK.innen;
  else if (e.code === "KeyR" && AKT) zumStart();
});
addEventListener("keyup", e => tasten.delete(e.code));
addEventListener("blur", () => tasten.clear());
for (const b of document.querySelectorAll("#touch button")) {
  b.addEventListener("pointerdown", e => { e.preventDefault(); tasten.add(b.dataset.k); });
  for (const t of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(t, () => tasten.delete(b.dataset.k));
}
function zumStart() {
  const A = AKT; Object.assign(A, START, { v: 0, y: A.boden, vy: 0, air: false, pitch: 0, steer: 0, slip: 0, neig: steht() && A.spec?.staender || 0, neigv: 0 }); if (!A.spec) A.h = 0;
  driftWeg(); if (A.fe) federAus(A); setze(A); if (steht()) { innenAus(); kameraAuf(A); }
}

// ---------- Schleife ----------
let zuletzt = performance.now();
function loop(t) {
  const dt = Math.max(0, Math.min(0.05, (t - zuletzt) / 1000)); zuletzt = t;
  if (modus === "geist") geistStep(dt);
  else if (modus === "drive" && AKT) fahren(dt);
  else { controls.autoRotate = modus === "spin"; controls.update(dt); }      // Drehteller: die Kamera faehrt ums Objekt, so bleibt der Schatten liegen
  if (modus !== "drive" && AKT && AKT.fe) ausfedern(AKT, dt);
  driftRauch(dt); extraStep(dt); if (AKT && AKT.dreht) AKT.dreht.rotation.y += dt * 1.6;
  const hier = modus === "geist" ? camera.position : AKT || START;
  plattenStep(hier.x, hier.z, dt); if (AKT) sonneFolgt(AKT.x, AKT.z);
  renderer.render(scene, camera); requestAnimationFrame(loop);
}
groesse(); plattenLegen(); kameraAuf({ x: 0, z: 0, size: { x: 2, y: 1.2, z: 4.8 } });
requestAnimationFrame(loop);
// Start: Objekt aus der Adresse (#Name), sonst das zuletzt gezeigte
{ let n = ausAdresse(); try { n ||= localStorage.getItem("random-werkstatt"); } catch (e) {} zeigen(n); }
