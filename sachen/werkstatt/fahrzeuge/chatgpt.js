// ChatGPT GPT-6 Concept GT, Fassung 1: silbernes Hypercar aus Profilen und Quadern, helle Lichtlinien, Sechseck-Emblem, Heckfluegel. Bausatz: kern/bausatz.js
"use strict";
function buildChatGPT() {
  const g = new THREE.Group();
  const bodyM = M(0xd7e0e8, { metalness: 0.82, roughness: 0.22 }), accentM = M(0x152431, { metalness: 0.65, roughness: 0.32 }),
    glassM = Glas(0x050a12, { roughness: 0.045, metalness: 0.92 });
  const glowM = M(0x27d9e8, { metalness: 0.35, roughness: 0.18, emissive: 0x087d91, emissiveIntensity: 1.2 }),
    rearLightM = M(0xff263d, { metalness: 0.35, roughness: 0.2, emissive: 0x8c0015, emissiveIntensity: 1.0 });
  const chromeM = M(0xeaf4f7, { metalness: 0.95, roughness: 0.12 }), tireM = M(0x101317, { roughness: 0.92 }), rimM = M(0x8ecbd8, { metalness: 0.9, roughness: 0.18 });
  // Hauptkarosserie
  prismIn(g, [[2.55, 0.34], [2.28, 0.76], [1.08, 1.02], [-0.9, 1.1], [-2.05, 0.84], [-2.58, 0.52], [-2.58, 0.29], [2.55, 0.29]], 1.92, bodyM);
  // Cockpit
  prismIn(g, [[1.03, 1.03], [0.58, 1.39], [-0.9, 1.42], [-1.28, 1.11]], 1.52, glassM);
  for (const sd of [-1, 1]) {
    // Schweller
    boxIn(g, sd * 0.965 - 0.035, sd * 0.965 + 0.035, 0.42, 0.58, -1.95, 1.7, accentM);
    // Seitenlicht
    boxIn(g, sd * 0.977 - 0.014, sd * 0.977 + 0.014, 0.69, 0.75, -1.75, 1.65, glowM);
    // Scheinwerfer auf der schraegen Front
    boxAt(g, 0.32, 0.11, 0.05, glowM, sd * 0.78, 0.68, -2.331, 0.5714);
    // LED-Linie
    boxAt(g, 0.36, 0.018, 0.045, glowM, sd * 0.76, 0.59, -2.389, 0.5714);
    // Rueckleuchten
    boxIn(g, sd * 0.74 - 0.18, sd * 0.74 + 0.18, 0.44, 0.52, 2.55, 2.6, rearLightM);
    // Spoilerstuetzen
    boxIn(g, sd * 0.72 - 0.03, sd * 0.72 + 0.03, 0.7, 1.2, 2.12, 2.3, accentM);
    // Heckfinnen
    boxIn(g, sd * 0.82 - 0.045, sd * 0.82 + 0.045, 0.38, 0.62, 1.72, 2.38, accentM);
  }
  // Mittelrippe, liegt auf der Haube
  boxAt(g, 0.11, 0.05, 1.05, chromeM, 0, 0.935, -1.525, -0.2134); boxAt(g, 0.044, 0.02, 0.87, glowM, 0, 0.97, -1.515, -0.2134);
  // Sechseck-Emblem
  for (const [r, h, m, y] of [[0.19, 0.035, chromeM, 0.965], [0.115, 0.04, glowM, 0.985], [0.055, 0.045, accentM, 1.0]]) meshIn(g, new THREE.CylinderGeometry(r, r, h, 6), m, 0, y, -1.45, -0.2134);
  // Splitter, Diffusor
  boxIn(g, -1.18, 1.18, 0.27, 0.39, -2.64, -2.42, accentM); boxIn(g, -1.08, 1.08, 0.3, 0.43, 2.25, 2.55, accentM);
  // Endrohre
  boxIn(g, -0.82, -0.62, 0.31, 0.48, 2.27, 2.53, chromeM); boxIn(g, 0.62, 0.82, 0.31, 0.48, 2.27, 2.53, chromeM);
  // Heckspoiler
  boxIn(g, -1.08, 1.08, 1.19, 1.26, 2.12, 2.42, accentM); boxIn(g, -1.02, 1.02, 1.255, 1.285, 2.16, 2.38, glowM);
  mergeStatic(g);
  const wheels = [[-0.94, -1.5, true, 0.44, 0.36], [0.94, -1.5, true, 0.44, 0.36], [-0.94, 1.5, false, 0.46, 0.38], [0.94, 1.5, false, 0.46, 0.38]]
    .map(([x, z, f, r, w]) => addWheel(g, x, z, r, w, f, tireM, rimM, 10, 28));
  return { g, wheels };
}
const SPEC_CHATGPT = {
  wheels: [[-0.94, -1.5], [0.94, -1.5], [-0.94, 1.5], [0.94, 1.5]], wb: 3.0, track: 1.88, pts: [-1.65, 0, 1.65], R: 1.08, bodyH: 1.5, maxF: 47.2, acc: 17, steer: 0.68,
  jump: false, camD: 8.8, camH: 1.35, seat: [0, 1.2, 0.05]
};
