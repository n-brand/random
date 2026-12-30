// Werkstatt – Motorton aus dem Browser (Web Audio, ohne Klangdateien): zwei Schwingungen mit Zuendtakt durch einen Tiefpass, dazu Rollgeraeusch.
// Die Drehzahl folgt Tempo und Gang, Gas macht lauter und heller. Ein Fahrzeug darf in seinen Werten einen eigenen Klang nennen (ton: { ... }), sonst gilt TON_STANDARD.
"use strict";
// idle / max = Grundton in Hz im Leerlauf und bei hoechster Drehzahl, gears = Tempo der Gangwechsel in m/s, sub = zweiter Ton als Vielfaches,
// cut0 / cut1 = Tiefpass zu und offen (Hz), vol = Lautstaerke, noise = Rollgeraeusch. Auf Wunsch: wave2 / g2 = Form und Anteil des zweiten Tons,
// am = Tiefe des Zuendtakts (0 = gleichmaessig wie ein Elektromotor), soft = weich hochfahren statt anlassen, ev = im Stand fast still
const TON_STANDARD = { idle: 36, max: 118, gears: [0, 9, 18, 28, 40], wave: "sawtooth", sub: 0.5, cut0: 240, cut1: 1150, vol: 0.2, noise: 0.09 };
const TON = { ctx: null, aus: null, rauschen: null, laeuft: null, stumm: false, LAUT: 0.25 };

function tonAnlegen() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC || TON.ctx) return TON.ctx;
  const c = TON.ctx = new AC(), b = TON.rauschen = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), D = b.getChannelData(0);
  for (let i = 0; i < D.length; i++) D[i] = Math.random() * 2 - 1;
  TON.aus = c.createGain(); TON.aus.gain.value = TON.LAUT; TON.aus.connect(c.destination);
  return c;
}
function tonStart(klang) {
  const c = TON.stumm ? null : tonAnlegen(); if (!c) return;
  tonStop(true); if (c.state === "suspended") c.resume();
  const P = klang || TON_STANDARD, t = c.currentTime, regler = wert => { const g = c.createGain(); g.gain.value = wert; return g; };
  const schwingung = (art, f) => { const o = c.createOscillator(); o.type = art; o.frequency.value = f; return o; }, filter = (art, f, q) => { const o = c.createBiquadFilter(); o.type = art; o.frequency.value = f; o.Q.value = q; return o; };
  const out = regler(0), filt = filter("lowpass", P.cut0, 2.2), takt = regler(0.65), o1 = schwingung(P.wave, P.idle), o2 = schwingung(P.wave2 || "square", P.idle * P.sub), g2 = regler(P.g2 ?? 0.3);
  const lfo = schwingung("sine", P.idle / 2), lg = regler(P.am ?? 0.35), ns = c.createBufferSource(), nf = filter("bandpass", 350, 0.7), ng = regler(0);
  ns.buffer = TON.rauschen; ns.loop = true;
  o1.connect(takt); o2.connect(g2).connect(takt); lfo.connect(lg).connect(takt.gain); takt.connect(filt).connect(out).connect(TON.aus); ns.connect(nf).connect(ng).connect(TON.aus);
  for (const o of [o1, o2, lfo, ns]) o.start();
  // Anlassen: kurz hochdrehen, dann Leerlauf (elektrisch: weich)
  out.gain.setValueAtTime(0, t); if (!P.soft) out.gain.linearRampToValueAtTime(P.vol * 1.3, t + 0.25); out.gain.linearRampToValueAtTime(P.vol, t + 0.9);
  o1.frequency.setValueAtTime(P.idle * (P.soft ? 0.6 : 0.5), t); if (!P.soft) o1.frequency.linearRampToValueAtTime(P.idle * 1.7, t + 0.35); o1.frequency.linearRampToValueAtTime(P.idle, t + 0.9);
  TON.laeuft = { P, out, filt, o1, o2, lfo, ns, nf, ng, seit: performance.now() };
}
function tonStop(sofort = false) {
  const n = TON.laeuft; if (!n) return;
  TON.laeuft = null;
  const t = TON.ctx.currentTime;
  n.out.gain.cancelScheduledValues(t); n.out.gain.setTargetAtTime(0, t, sofort ? 0.02 : 0.25); n.ng.gain.setTargetAtTime(0, t, 0.08);
  setTimeout(() => { for (const o of [n.o1, n.o2, n.lfo, n.ns]) o.stop(); n.out.disconnect(); n.ng.disconnect(); }, sofort ? 120 : 1500);
}
// v = Tempo, gas 0 .. 1, luft = im Sprung drehen die Raeder frei
function tonUpdate(v, gas, luft) {
  const n = TON.laeuft; if (!n || performance.now() - n.seit < 900) return;
  const P = n.P, t = TON.ctx.currentTime, G = P.gears, tempo = Math.abs(v), nach = (wert, ziel, traege) => wert.setTargetAtTime(ziel, t, traege);
  let g = 0; while (g < G.length - 2 && tempo > G[g + 1]) g++;
  const im = clamp01((tempo - G[g]) / (G[g + 1] - G[g])), drehzahl = luft ? 1 : clamp01(0.06 + (g ? 0.32 + im * 0.6 : im * 0.9)), f = P.idle + (P.max - P.idle) * drehzahl * (0.78 + 0.22 * gas);
  nach(n.o1.frequency, f, 0.06); nach(n.o2.frequency, f * P.sub, 0.06); nach(n.lfo.frequency, f / 2, 0.06);
  nach(n.filt.frequency, P.cut0 + (P.cut1 - P.cut0) * drehzahl * (0.35 + 0.65 * gas), 0.08); nach(n.out.gain, P.ev ? P.vol * (0.08 + 0.92 * Math.min(1, tempo / 14)) * (0.55 + 0.65 * gas) : P.vol * (0.7 + 0.5 * gas), 0.1);
  nach(n.ng.gain, luft ? 0 : P.noise * Math.min(1, tempo / 18), 0.15); nach(n.nf.frequency, 280 + tempo * 22, 0.2);
}
document.addEventListener("visibilitychange", () => { if (TON.ctx) document.hidden ? TON.ctx.suspend() : TON.ctx.resume(); });
