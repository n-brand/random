// CACHE und ASSETS erzeugt tools/sw-build.js (Pruefsumme ueber alle Offline-Dateien): nach Aenderungen "node tools/sw-build.js" ausfuehren
// Grosse Dateien (z.B. GLB-Modelle) nicht vorladen, sie landen beim ersten Abruf im Cache
const CACHE = "random-9f51144948";
const THREE = "https://unpkg.com/three@0.160.0/";
const JSZIP = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";
// Google Fonts der Retro-Game-Hub-Praesentationen (CSS und Schriftdateien werden mitgespeichert)
const FONTS_CSS = "https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&display=swap";
const isFont = url => url.startsWith("https://fonts.googleapis.com/") || url.startsWith("https://fonts.gstatic.com/");
// Batverse liegt seit 2026-12-12 im eigenen Repo (n-brand/Batverse) und ist hier nicht mehr offline
// Offline-Dateien, die sich nicht aus index.html ergeben (Startseite, Icons, Bibliotheken, Zusatzdateien einzelner Eintraege). Eintraege der Startseite (href, img)
// und die Batverse-Dateien aus BV_KEEP nimmt tools/sw-build.js selbst dazu; danach "node tools/sw-build.js" (erzeugt ASSETS und CACHE).
const ASSETS_EXTRA = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icon.svg",
  "shared/orbit-pick.js",
  "sachen/helden/manifest.webmanifest",
  "sachen/helden/icon.svg",
  "blockbench/cowboyhut/cowboy_hat.json",
  "blockbench/cowboyhut/cowboy_hat.png",
  "blockbench/cowboyhut/skin.png",
  "pruefung/ui-design/inhalt.js",
  // Werkstatt 3D: Kern, Bausatz und Fahrzeuge (sachen/werkstatt/liste.js)
  ...["liste.js", "werkstatt.js", "boden.js", "geist.js", "zeichnen.js", "kern/basis.js", "kern/bausatz.js", "kern/fahren.js", "kern/motorton.js", "kern/karosserie.js", "kern/autoteile.js",
    "kern/oberflaechen.js", "kern/formteile.js", "kern/blech.js", "kern/blaulicht.js", "kern/kasten.js", "kern/bootsbau.js", "kern/flamme.js",
    "fahrzeuge/gemini.js", "fahrzeuge/gemini2.js", "fahrzeuge/chatgpt.js", "fahrzeuge/chatgpt2.js", "fahrzeuge/deepseek.js", "fahrzeuge/deepseek2.js"].map(f => "sachen/werkstatt/" + f),
  JSZIP,
  "blockbench/halloween/halloween-pack.zip",
  "blockbench/halloween/pack.png",
  THREE + "build/three.module.js",
  THREE + "examples/jsm/controls/OrbitControls.js",
  THREE + "examples/jsm/environments/RoomEnvironment.js",
  THREE + "examples/jsm/loaders/GLTFLoader.js",
  THREE + "examples/jsm/utils/BufferGeometryUtils.js"
];
// <auto: ASSETS (tools/sw-build.js, nicht von Hand aendern)>
const ASSETS = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icon.svg",
  "shared/orbit-pick.js",
  "sachen/helden/manifest.webmanifest",
  "sachen/helden/icon.svg",
  "blockbench/cowboyhut/cowboy_hat.json",
  "blockbench/cowboyhut/cowboy_hat.png",
  "blockbench/cowboyhut/skin.png",
  "pruefung/ui-design/inhalt.js",
  "sachen/werkstatt/liste.js",
  "sachen/werkstatt/werkstatt.js",
  "sachen/werkstatt/boden.js",
  "sachen/werkstatt/geist.js",
  "sachen/werkstatt/zeichnen.js",
  "sachen/werkstatt/kern/basis.js",
  "sachen/werkstatt/kern/bausatz.js",
  "sachen/werkstatt/kern/fahren.js",
  "sachen/werkstatt/kern/motorton.js",
  "sachen/werkstatt/kern/karosserie.js",
  "sachen/werkstatt/kern/autoteile.js",
  "sachen/werkstatt/kern/oberflaechen.js",
  "sachen/werkstatt/kern/formteile.js",
  "sachen/werkstatt/kern/blech.js",
  "sachen/werkstatt/kern/blaulicht.js",
  "sachen/werkstatt/kern/kasten.js",
  "sachen/werkstatt/kern/bootsbau.js",
  "sachen/werkstatt/kern/flamme.js",
  "sachen/werkstatt/fahrzeuge/gemini.js",
  "sachen/werkstatt/fahrzeuge/gemini2.js",
  "sachen/werkstatt/fahrzeuge/chatgpt.js",
  "sachen/werkstatt/fahrzeuge/chatgpt2.js",
  "sachen/werkstatt/fahrzeuge/deepseek.js",
  "sachen/werkstatt/fahrzeuge/deepseek2.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js",
  "blockbench/halloween/halloween-pack.zip",
  "blockbench/halloween/pack.png",
  "https://unpkg.com/three@0.160.0/build/three.module.js",
  "https://unpkg.com/three@0.160.0/examples/jsm/controls/OrbitControls.js",
  "https://unpkg.com/three@0.160.0/examples/jsm/environments/RoomEnvironment.js",
  "https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js",
  "https://unpkg.com/three@0.160.0/examples/jsm/utils/BufferGeometryUtils.js",
  "sachen/werkstatt/",
  "sachen/werkstatt/vorschau.webp",
  "sachen/auto-app/planung.html",
  "sachen/wayne-berg/",
  "sachen/camper/",
  "sachen/camper/vorschau.webp",
  "sachen/villa/",
  "sachen/villa/vorschau.webp",
  "sachen/haus/",
  "sachen/haus/vorschau.webp",
  "sachen/helden/",
  "sachen/helden/vorschau.webp",
  "pruefung/ui-design/",
  "blockbench/halloween/",
  "blockbench/halloween/vorschau.webp",
  "blockbench/viewer/",
  "blockbench/cowboyhut/",
  "blockbench/cowboyhut/vorschau.webp"
];
// </auto>
// Gross, darum erst nach der Aktivierung im Hintergrund laden
const LAZY = ["ironman", "spiderman", "spiderman-variant", "hulk", "batman", "superman"].map(id => `sachen/helden/models/${id}.glb`)
  // Fahrzeuge aus dem Batverse (Werkstatt 3D), zusammen rund 1,2 MB
  .concat(["rotmilan", "axolotl", "rocket3", "honda-v4", "rabe", "hornisse", "nashorn", "steinbock", "guerteltier", "limousine", "polizeivan", "polizeivan2", "polizeivan3", "abschlepper", "abschlepper2", "abschlepper3",
    "schnellboot", "schnellboot2", "boot", "boot2", "uboot", "uboot2", "yacht"].map(f => `sachen/werkstatt/fahrzeuge/${f}.js`))
  // Retro-Game-Hub-Praesentationen (je ca. 1 MB, alles eingebettet)
  .concat(["sachen/retro-hub/", "sachen/retro-hub-titel/"]);

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
  );
  self.clients.claim();
  caches.open(CACHE).then(cache => Promise.all(LAZY.map(url => cache.add(url).catch(() => {}))));
  // Schriften vorab laden: CSS holen, die darin genannten Schriftdateien ebenfalls speichern
  caches.open(CACHE).then(async cache => {
    const css = await fetch(FONTS_CSS);
    await cache.put(FONTS_CSS, css.clone());
    const files = [...(await css.text()).matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]);
    await Promise.all(files.map(u => cache.add(u).catch(() => {})));
  }).catch(() => {});
});

// Network first, bei Offline aus dem Cache. Eigene Dateien und die fest versionierte three.js-Bibliothek.
// Batverse-Welt (alles unter sachen/batverse/ ausser Planung, Werkstatt, deren Skripte und Vorschaubild) nie speichern: nur vom Server
const BV_KEEP = [];                                                          // Batverse ist seit 2026-12-12 ein eigenes Repo (n-brand/Batverse)
const isWorld = url => { const p = new URL(url).pathname, i = p.indexOf("/sachen/batverse/"); if (i < 0) return false; const r = p.slice(i + 17); return !BV_KEEP.some(k => r === k || (k.endsWith("/") && r.startsWith(k))) || r === "gotham/stadt.js"; };
self.addEventListener("fetch", event => {
  const url = event.request.url;
  if (isWorld(url)) return;                                                 // Batverse-Welt: Browser holt sie normal, kein Offline-Speicher
  if (event.request.method !== "GET" || !(new URL(url).origin === location.origin || url.startsWith(THREE) || url === JSZIP || isFont(url))) return;
  // Eigene Dateien immer beim Server nachfragen (no-cache), sonst liefert der HTTP-Cache des Browsers alte Seiten
  const same = new URL(url).origin === location.origin;
  event.respondWith(
    (same ? fetch(url, { cache: "no-cache", credentials: "same-origin" }) : fetch(event.request))
      .then(res => {
        // Auch undurchsichtige Antworten (Stylesheet per <link> ohne CORS) speichern, sonst fehlen die Schriften offline
        if (res.ok || res.type === "opaque") {
          const copy = res.clone();
          const key = url.replace(/\?v=\d+$/, "");                      // Skripte mit ?v=Zeitstempel (gegen alte Stände im Browser-Cache) unter der Adresse ohne ?v speichern
          caches.open(CACHE).then(cache => cache.put(key === url ? event.request : key, copy));
        }
        return res;
      })
      // Seiten mit ?held=... auch offline finden
      .catch(() => caches.match(event.request, { ignoreSearch: event.request.mode === "navigate" || /\?v=\d+$/.test(url) }))
  );
});
