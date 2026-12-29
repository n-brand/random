// DeepSeek Concept Car, Fassung 1: Hypercar in Mitternachtsblau aus Profilen und Quadern, Leuchtlinien, Heckfluegel, Diffusor. Bausatz: kern/bausatz.js
"use strict";
function buildDeepSeek() {
  const g = new THREE.Group();
  const bodyM = M(0x0a1628, { metalness: 0.9, roughness: 0.18 }), darkM = M(0x050b14, { metalness: 0.8, roughness: 0.4 }),
    accentM = M(0x1a3a5c, { metalness: 0.65, roughness: 0.3 });
  const glassM = Glas(0x02101c, { roughness: 0.02, metalness: 0.99 }), chromeM = M(0xdce6f0, { metalness: 0.98, roughness: 0.05 }),
    tireM = M(0x0d0d0d, { roughness: 0.93 }), rimM = M(0x00b4ff, { metalness: 0.9, roughness: 0.12 });
  const glowM = M(0x00c8ff, { emissive: 0x00aaff, emissiveIntensity: 3.5, metalness: 0.4, roughness: 0.3 }),
    headM = M(0x00e5ff, { emissive: 0x00ccff, emissiveIntensity: 5.0, metalness: 0.5, roughness: 0.1 }),
    tailM = M(0xff2255, { emissive: 0xff0044, emissiveIntensity: 5.0, metalness: 0.5, roughness: 0.1 });
  // Silhouette
  prismIn(
    g,
    [
      [2.8, 0.18], [2.72, 0.38], [2.5, 0.55], [2.1, 0.72], [1.55, 0.86], [1.05, 0.98], [0.25, 1.22], [-0.6, 1.25], [-1.3, 1.1], [-1.95, 0.98], [-2.5, 0.85], [-2.75, 0.7],
      [-2.85, 0.45], [-2.85, 0.18]
    ],
    1.85, bodyM
  );
  // dunkler Unterteil
  prismIn(g, [[2.65, 0.2], [2.55, 0.4], [1.6, 0.55], [0.5, 0.62], [-1.0, 0.6], [-2.0, 0.55], [-2.55, 0.45], [-2.75, 0.25]], 1.88, darkM);
  // Glaskanzel
  prismIn(g, [[1.05, 0.96], [0.25, 1.26], [-0.6, 1.29], [-1.3, 1.12], [-1.3, 0.88], [1.05, 0.88]], 1.6, glassM);
  // Frontsplitter mit Lichtkante
  boxAt(g, 1.92, 0.05, 0.55, darkM, 0, 0.17, -2.72); boxAt(g, 1.94, 0.035, 0.04, glowM, 0, 0.17, -2.98);
  // Rueckleuchten, Gitter
  boxAt(g, 1.7, 0.09, 0.06, tailM, 0, 0.42, 2.87); boxAt(g, 1.45, 0.02, 0.03, glowM, 0, 0.34, 2.88);
  boxAt(g, 1.1, 0.2, 0.03, darkM, 0, 0.27, 2.87);
  // Heckfluegel
  boxAt(g, 1.8, 0.05, 0.55, accentM, 0, 1.22, 2.6, -0.06); boxAt(g, 1.8, 0.02, 0.03, glowM, 0, 1.2, 2.85);
  // Diffusor
  boxAt(g, 1.8, 0.12, 0.45, darkM, 0, 0.2, 2.62);
  for (const x of [-0.65, -0.35, 0, 0.35, 0.65]) boxAt(g, 0.03, 0.16, 0.4, accentM, x, 0.22, 2.62);
  for (const sd of [-1, 1]) {
    // Canards
    boxAt(g, 0.14, 0.025, 0.28, accentM, sd * 0.82, 0.28, -2.55, 0.15);
    // Scheinwerfer, Tagfahrlicht auf der schraegen Front
    boxAt(g, 0.38, 0.07, 0.05, headM, sd * 0.55, 0.425, -2.672, 0.913); boxAt(g, 0.42, 0.02, 0.045, glowM, sd * 0.55, 0.49, -2.588, 0.913);
    // Fluegelstuetzen, Endplatten
    boxAt(g, 0.08, 0.42, 0.08, darkM, sd * 0.65, 1.0, 2.6); boxAt(g, 0.03, 0.18, 0.5, darkM, sd * 0.88, 1.2, 2.6);
    // Schweller mit Lichtlinie
    boxAt(g, 0.05, 0.07, 2.8, darkM, sd * 0.925, 0.2, 0.1); boxAt(g, 0.025, 0.015, 1.8, glowM, sd * 0.935, 0.32, -0.1);
    // Lufteinlass, Haubenschlitz
    boxAt(g, 0.03, 0.2, 0.55, darkM, sd * 0.935, 0.55, 1.1, 0.12); boxAt(g, 0.18, 0.02, 0.6, darkM, sd * 0.35, 0.86, -1.7, 0.1);
    // Leuchtring an der Felge
    for (const z of [-1.6, 1.7]) { const ring = meshIn(g, new THREE.TorusGeometry(0.33, 0.02, 8, 32), glowM, sd * 1.19, 0.4, z); ring.rotation.y = Math.PI / 2; }
  }
  // Emblem
  meshIn(g, new THREE.CylinderGeometry(0.09, 0.09, 0.02, 24), chromeM, 0, 0.29, -2.76, -1.19);
  meshIn(g, new THREE.TorusGeometry(0.08, 0.01, 8, 24), glowM, 0, 0.292, -2.772, 0.38);
  // Motorabdeckung faellt mit dem Heck ab
  boxAt(g, 1.15, 0.03, 0.9, darkM, 0, 1.047, 1.6, 0.183);
  for (let i = 0; i < 4; i++) boxAt(g, 1.05, 0.02, 0.04, accentM, 0, 1.12 - i * 0.0333, 1.3 + i * 0.18, 0.183);
  mergeStatic(g);
  const wheels = [[-1.02, -1.6, true], [1.02, -1.6, true], [-1.02, 1.7, false], [1.02, 1.7, false]]
    .map(([x, z, f]) => addWheel(g, x, z, 0.4, 0.32, f, tireM, rimM, 0, 32));
  return { g, wheels };
}
const SPEC_DEEPSEEK = {
  wheels: [[-1.02, -1.6], [1.02, -1.6], [-1.02, 1.7], [1.02, 1.7]], wb: 3.3, track: 2.04, pts: [-1.9, 0, 1.9], R: 1.1, bodyH: 1.3, maxF: 47.2, acc: 18, steer: 0.68,
  jump: true, camD: 8.8, camH: 1.2, seat: [0, 1.1, 0.1]
};
