// Werkstatt – was es gibt. Neues Objekt: Datei in fahrzeuge/ und hier ein Eintrag, neue Fassung: Zeile unten bei fassungen anhaengen (Anleitung: CLAUDE.md, "Werkstatt 3D").
//   name       steht in der Auswahl und in der Adresse (#Name); ab der zweiten Fassung kommt die Nummer dahinter
//   liste      Kennung aus WK_LISTEN; leere Listen erscheinen nicht
//   dateien    was die Fassung ausser dem Kern braucht, in dieser Reihenfolge (jede Datei laedt nur einmal)
//   bau        Bauplan: gibt { g, wheels } zurueck, darf ein Generator sein (dann bleibt die Seite beim Bauen bedienbar)
//   spec       Fahrwerte; ohne sie kann man das Objekt nur ansehen
"use strict";
const WK_LISTEN = [["tiere", "Tiere"], ["fahrzeuge", "Fahrzeuge"], ["boote", "Boote"], ["modelle", "Modelle"], ["figuren", "Figuren"]];
const FEIN = ["kern/karosserie.js", "kern/autoteile.js"];                    // Bausatz fuer glatte Karosserien
const FORM = ["kern/karosserie.js", "kern/oberflaechen.js", "kern/formteile.js"], VOLL = [...FEIN, "kern/oberflaechen.js", "kern/formteile.js"];   // dazu Rohre, Platten, Leder, Holz
const BOOT = ["kern/karosserie.js", "kern/oberflaechen.js", "kern/bootsbau.js"];
const WK_OBJEKTE = [
  { name: "Gemini Concept GT", liste: "fahrzeuge", fassungen: [
    { dateien: ["fahrzeuge/gemini.js"], bau: () => buildGemini(), spec: () => SPEC_GEMINI },
    { dateien: [...FEIN, "fahrzeuge/gemini2.js"], bau: () => buildGemini2T(), spec: () => SPEC_GEMINI2 }
  ] },
  { name: "ChatGPT GPT-6 Concept GT", liste: "fahrzeuge", fassungen: [
    { dateien: ["fahrzeuge/chatgpt.js"], bau: () => buildChatGPT(), spec: () => SPEC_CHATGPT },
    { dateien: [...FEIN, "fahrzeuge/chatgpt2.js"], bau: () => buildChatGPT2T(), spec: () => SPEC_CHATGPT2 }
  ] },
  { name: "DeepSeek Concept Car", liste: "fahrzeuge", fassungen: [
    { dateien: ["fahrzeuge/deepseek.js"], bau: () => buildDeepSeek(), spec: () => SPEC_DEEPSEEK },
    { dateien: [...FEIN, "fahrzeuge/deepseek2.js"], bau: () => buildDeepSeek2T(), spec: () => SPEC_DEEPSEEK2 }
  ] },
  // Aus dem Batverse umgezogen (Nicolas 2026-12-31: "die alle nach random verschieben")
  { name: "Rotmilan (Motorrad)", liste: "fahrzeuge", fassungen: [
    { dateien: [...VOLL, "fahrzeuge/rotmilan.js"], bau: () => buildRotmilanT(), spec: () => SPEC_ROTMILAN }
  ] },
  { name: "Axolotl (Motorrad)", liste: "fahrzeuge", fassungen: [
    { dateien: [...VOLL, "fahrzeuge/axolotl.js"], bau: () => buildAxolotlT(), spec: () => SPEC_AXOLOTL }
  ] },
  { name: "Triumph Rocket 3", liste: "fahrzeuge", fassungen: [
    { dateien: [...VOLL, "fahrzeuge/rocket3.js"], bau: () => buildRocket3T(), spec: () => SPEC_ROCKET3 }
  ] },
  { name: "Honda V4 Concept", liste: "fahrzeuge", fassungen: [
    { dateien: [...VOLL, "fahrzeuge/honda-v4.js"], bau: () => buildHondaV4T(), spec: () => SPEC_HONDA_V4 }
  ] },
  { name: "Rabe (Motorrad)", liste: "fahrzeuge", fassungen: [
    { dateien: [...VOLL, "fahrzeuge/rabe.js"], bau: () => buildRabeT(), spec: () => SPEC_RABE }
  ] },
  { name: "Hornisse (Motorrad)", liste: "fahrzeuge", fassungen: [
    { dateien: [...FORM, "fahrzeuge/hornisse.js"], bau: () => buildHornisse(), spec: () => SPEC_HORNISSE }
  ] },
  { name: "Nashorn (Motorrad)", liste: "fahrzeuge", fassungen: [
    { dateien: [...VOLL, "fahrzeuge/nashorn.js"], bau: () => buildNashornT(), spec: () => SPEC_NASHORN }
  ] },
  { name: "Steinbock (Motorrad)", liste: "fahrzeuge", fassungen: [
    { dateien: [...FORM, "fahrzeuge/steinbock.js"], bau: () => buildSteinbockT(), spec: () => SPEC_STEINBOCK }
  ] },
  { name: "Gürteltier (Auto)", liste: "fahrzeuge", fassungen: [
    { dateien: [...FORM, "kern/flamme.js", "fahrzeuge/guerteltier.js"], bau: () => buildGuerteltier(), spec: () => SPEC_GUERTELTIER }
  ] },
  { name: "Wayne Limousine", liste: "fahrzeuge", fassungen: [
    { dateien: [...VOLL, "kern/blech.js", "fahrzeuge/limousine.js"], bau: () => buildLimousineT(), spec: () => SPEC_LIMOUSINE }
  ] },
  { name: "Gotham Police Van", liste: "fahrzeuge", fassungen: [
    { dateien: ["kern/kasten.js", "fahrzeuge/polizeivan.js"], bau: () => buildPolizeiVan(), spec: () => SPEC_POLIZEIVAN },
    { dateien: [...VOLL, "kern/blech.js", "kern/blaulicht.js", "fahrzeuge/polizeivan2.js"], bau: () => buildPolizeiVan2T(), spec: () => SPEC_POLIZEIVAN2 },
    { dateien: [...VOLL, "kern/blech.js", "kern/blaulicht.js", "fahrzeuge/polizeivan3.js"], bau: () => buildPolizeiVan3T(), spec: () => SPEC_POLIZEIVAN3 }
  ] },
  { name: "Gotham Towing", liste: "fahrzeuge", fassungen: [
    { dateien: ["kern/kasten.js", "fahrzeuge/abschlepper.js"], bau: () => buildTowTruck(), spec: () => SPEC_TOW },
    { dateien: [...FORM, "fahrzeuge/abschlepper2.js"], bau: () => buildTowTruck2T(), spec: () => SPEC_TOW2 },
    { dateien: [...FORM, "kern/blech.js", "fahrzeuge/abschlepper3.js"], bau: () => buildAbschlepp3T(), spec: () => SPEC_TOW3 }
  ] },
  { name: "Schnellboot", liste: "boote", fassungen: [
    { dateien: ["kern/kasten.js", "kern/bootsbau.js", "fahrzeuge/schnellboot.js"], bau: () => bauSchnellboot() },
    { dateien: [...BOOT, "fahrzeuge/schnellboot2.js"], bau: () => buildSchnellboot2T() }
  ] },
  { name: "Boot", liste: "boote", fassungen: [
    { dateien: ["fahrzeuge/boot.js"], bau: () => bauBoot() },
    { dateien: [...BOOT, "fahrzeuge/boot2.js"], bau: () => buildBoot2T() }
  ] },
  { name: "U-Boot", liste: "boote", fassungen: [
    { dateien: ["kern/bootsbau.js", "fahrzeuge/uboot.js"], bau: () => bauUBoot() },
    { dateien: [...BOOT, "fahrzeuge/uboot2.js"], bau: () => buildUBoot2T() }
  ] },
  { name: "Wayne Yacht", liste: "boote", fassungen: [
    { dateien: [...FORM, "fahrzeuge/yacht.js"], bau: () => buildYachtT() }
  ] }
];
