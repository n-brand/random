// Gemini Concept GT, Fassung 1: flacher Sportwagen aus Profilen und Quadern, Glaskanzel, blaue Felgen, Splitter und Spoiler. Bausatz: kern/bausatz.js
"use strict";
function buildGemini() {
  const g = new THREE.Group();
  const bodyM = M(0x161a22, { metalness: 0.7, roughness: 0.25 }), accentM = M(0x1a2332, { metalness: 0.5, roughness: 0.4 });
  const glassM = Glas(0x05080e, { roughness: 0.05, metalness: 0.9 }), chromeM = M(0xe8eaec, { metalness: 0.95, roughness: 0.1 });
  const tireM = M(0x121212, { roughness: 0.9 }), rimM = M(0x1a8cff, { metalness: 0.8, roughness: 0.2 });
  // Seitenprofil
  prismIn(g, [[2.5, 0.35], [2.2, 0.75], [1.1, 1.05], [-0.8, 1.12], [-2.0, 0.85], [-2.5, 0.55], [-2.5, 0.3], [2.5, 0.3]], 1.85, bodyM);
  // Kanzel
  prismIn(g, [[1.0, 1.06], [0.6, 1.35], [-0.8, 1.38], [-1.2, 1.1]], 1.5, glassM);
  for (const sd of [-1, 1]) {
    // Seitenakzent
    boxIn(g, sd * 0.94 - 0.02, sd * 0.94 + 0.02, 0.6, 0.95, -1.8, 1.6, accentM);
    // LED-Streifen, liegt auf der schraegen Front
    boxAt(g, 0.34, 0.02, 0.05, mat.glow, sd * 0.74, 0.735, -2.215, 0.6435);
    // Scheinwerfer
    boxAt(g, 0.3, 0.1, 0.05, mat.glow, sd * 0.76, 0.64, -2.288, 0.6435);
    // Ruecklicht
    boxIn(g, sd * 0.72 - 0.17, sd * 0.72 + 0.17, 0.43, 0.51, 2.47, 2.52, mat.glowRed);
    // Spoilerstuetzen
    boxIn(g, sd * 0.7 - 0.03, sd * 0.7 + 0.03, 0.7, 1.24, 2.1, 2.28, accentM);
  }
  // Splitter, Spoiler
  boxIn(g, -1.1, 1.1, 0.28, 0.42, -2.55, -2.4, accentM); boxIn(g, -1.0, 1.0, 1.25, 1.32, 2.1, 2.4, accentM);
  meshIn(g, new THREE.BoxGeometry(2.1, 0.04, 0.45), chromeM, 0, 1.25, 2.25);
  mergeStatic(g);
  const wheels = [[-0.92, -1.5, true, 0.44, 0.36], [0.92, -1.5, true, 0.44, 0.36], [-0.92, 1.5, false, 0.46, 0.38], [0.92, 1.5, false, 0.46, 0.38]]
    .map(([x, z, f, r, w]) => addWheel(g, x, z, r, w, f, tireM, rimM, 8, 24));
  return { g, wheels };
}
const SPEC_GEMINI = {
  wheels: [[-0.92, -1.5], [0.92, -1.5], [-0.92, 1.5], [0.92, 1.5]], wb: 3.0, track: 1.84, pts: [-1.6, 0, 1.6], R: 1.1, bodyH: 1.6, maxF: 44.4, acc: 16, steer: 0.7,
  jump: true, camD: 8.5, camH: 1.2, seat: [0, 1.2, 0.1]
};
