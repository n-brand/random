// Werkstatt – was es gibt. Neues Objekt: Datei in fahrzeuge/ und hier ein Eintrag, neue Fassung: Zeile unten bei fassungen anhaengen (Anleitung: CLAUDE.md, "Werkstatt 3D").
//   name       steht in der Auswahl und in der Adresse (#Name); ab der zweiten Fassung kommt die Nummer dahinter
//   liste      Kennung aus WK_LISTEN; leere Listen erscheinen nicht
//   dateien    was die Fassung ausser dem Kern braucht, in dieser Reihenfolge (jede Datei laedt nur einmal)
//   bau        Bauplan: gibt { g, wheels } zurueck, darf ein Generator sein (dann bleibt die Seite beim Bauen bedienbar)
//   spec       Fahrwerte; ohne sie kann man das Objekt nur ansehen
"use strict";
const WK_LISTEN = [["tiere", "Tiere"], ["fahrzeuge", "Fahrzeuge"], ["modelle", "Modelle"], ["figuren", "Figuren"]];
const FEIN = ["kern/karosserie.js", "kern/autoteile.js"];                    // Bausatz fuer glatte Karosserien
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
  ] }
];
