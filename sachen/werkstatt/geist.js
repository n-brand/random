// Werkstatt – Geist: frei durch die Szene fliegen, ohne Kollision. Start an der aktuellen Kamera mit gleicher Blickrichtung.
// Linksklick faengt die Maus, WASD fliegen waagrecht, Leertaste hoch, C runter, Shift dreimal so schnell. Am Handy: Pfeile und ueber das Bild wischen.
"use strict";
const GEIST = { yaw: 0, pitch: 0, TEMPO: 75 };   // m/s
function geistStart() {
  const d = camera.getWorldDirection(new THREE.Vector3());
  GEIST.yaw = Math.atan2(-d.x, -d.z); GEIST.pitch = Math.asin(grenze(d.y, 1));
  toast(TOUCH ? "Geist: Pfeile fliegen, wischen dreht den Blick" : "Geist: Linksklick fängt die Maus, WASD fliegen, Leertaste hoch, C runter, Shift schneller, G oder Esc zurück");
}
// Zurueck zum Ansehen: der Drehpunkt liegt im Blick, so weit weg wie das Objekt (steht es hinter einem, dann 25 m voraus)
function geistEnde() {
  const d = camera.getWorldDirection(new THREE.Vector3()), t = AKT ? new THREE.Vector3(AKT.x, AKT.size.y * 0.45, AKT.z).sub(camera.position).dot(d) : 0;
  controls.target.copy(camera.position).addScaledVector(d, t > 1 ? t : 25); controls.update();
}
function geistStep(dt) {
  const vor = (down("KeyW", "ArrowUp") ? 1 : 0) - (down("KeyS", "ArrowDown") ? 1 : 0), quer = (down("KeyD", "ArrowRight") ? 1 : 0) - (down("KeyA", "ArrowLeft") ? 1 : 0), hoch = (down("Space") ? 1 : 0) - (down("KeyC") ? 1 : 0);
  const weg = GEIST.TEMPO * (down("ShiftLeft", "ShiftRight") ? 3 : 1) * dt, l = Math.hypot(vor, quer) || 1, s = Math.sin(GEIST.yaw), c = Math.cos(GEIST.yaw), p = camera.position;
  p.x += (c * quer - s * vor) / l * weg; p.z -= (c * vor + s * quer) / l * weg;
  p.y = Math.max(0.3, p.y + (hoch + (TOUCH ? vor * Math.sin(GEIST.pitch) : 0)) * weg);   // am Handy geht es dem Blick nach auch hinunter
  camera.rotation.set(GEIST.pitch, GEIST.yaw, 0, "YXZ");
}
