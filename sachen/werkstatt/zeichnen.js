// Werkstatt – Zeichnen: Stellen im Bild farbig markieren, zum Beispiel fuer ein Bildschirmfoto. Knopf oder Taste Z: einschalten (die Ansicht steht still), nochmal: Zeichnung loeschen und beenden.
"use strict";
{
  const flaeche = $("zeichnung"), farben = $("farben"), knopf = $("m-zeichnen"), c = flaeche.getContext("2d");
  let an = false, letzter = null, stift = "#ff2fa8";
  for (const [name, farbe] of [["Pink", "#ff2fa8"], ["Gelb", "#ffe600"], ["Grün", "#39ff14"], ["Cyan", "#00e5ff"], ["Orange", "#ff6a00"], ["Weiss", "#ffffff"]]) {
    const b = document.createElement("button");
    b.type = "button"; b.title = name; b.setAttribute("aria-label", name); b.style.background = farbe; b.setAttribute("aria-pressed", String(farbe === stift));
    b.onclick = () => { stift = farbe; for (const o of farben.children) o.setAttribute("aria-pressed", String(o === b)); };
    farben.appendChild(b);
  }
  // Groesse des Fensters geaendert: Zeichnung behalten
  const anpassen = () => {
    const r = devicePixelRatio || 1, w = Math.round(innerWidth * r), h = Math.round(innerHeight * r); if (flaeche.width === w && flaeche.height === h) return;
    const alt = flaeche.width && flaeche.height ? c.getImageData(0, 0, flaeche.width, flaeche.height) : null;
    flaeche.width = w; flaeche.height = h; if (alt) c.putImageData(alt, 0, 0);
  };
  const schalten = () => {
    an = !an; letzter = null; anpassen(); if (!an) c.clearRect(0, 0, flaeche.width, flaeche.height);
    document.body.classList.toggle("zeichnen", an); knopf.setAttribute("aria-pressed", String(an)); knopf.textContent = an ? "Zeichnung löschen" : "Zeichnen";
  };
  const strich = (von, bis) => { c.strokeStyle = stift; c.lineWidth = 5 * (devicePixelRatio || 1); c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(...von); c.lineTo(...bis); c.stroke(); };
  const punkt = e => { const r = devicePixelRatio || 1; return [e.clientX * r, e.clientY * r]; };
  knopf.onclick = () => { knopf.blur(); schalten(); };
  addEventListener("keydown", e => { if (e.code === "KeyZ" && !e.repeat && !e.ctrlKey && e.target.tagName !== "SELECT") schalten(); });
  addEventListener("resize", anpassen);
  flaeche.addEventListener("pointerdown", e => { if (e.button !== 0) return; flaeche.setPointerCapture(e.pointerId); letzter = punkt(e); strich(letzter, letzter); });
  flaeche.addEventListener("pointermove", e => { if (!letzter) return; const p = punkt(e); strich(letzter, p); letzter = p; });
  for (const t of ["pointerup", "pointercancel"]) flaeche.addEventListener(t, () => { letzter = null; });
  flaeche.addEventListener("contextmenu", e => e.preventDefault());
}
