/* ============================================================
   Renn-Musik: fröhlicher Chiptune-Groove, live im Browser erzeugt.
   Keine Audiodateien, keine Fremdlizenzen: alles entsteht aus einfachen Wellen und Rauschen (Web Audio).
   Bass, Arpeggio, kleine Melodie, Kick und Hi-Hat in C-Dur (C – G – a – F). Im Schlussspurt (finale) wird es schneller,
   dazu kommen Klatscher und doppelte Hi-Hats.
   Standardmäßig AUS, nur die Lehrkraft schaltet zu (z. B. am Beamer). Schüler-Handys bleiben stumm.
   ============================================================ */
(() => {
  "use strict";
  const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);          /* MIDI-Nummer → Hz */
  /* Akkorde je Takt: Grundton (Bass) und Dreiklang (Arpeggio), C – G – a – F */
  const BARS = [{ root: 36, tri: [60, 64, 67] }, { root: 43, tri: [59, 62, 67] }, { root: 45, tri: [60, 64, 69] }, { root: 41, tri: [60, 65, 69] }];
  /* kleine Melodie über 4 Takte, je Takt 8 Achtel (0 = Pause) */
  const MEL = [
    [72, 0, 76, 0, 79, 0, 76, 74], [74, 0, 71, 0, 74, 76, 74, 0],
    [72, 0, 76, 0, 81, 79, 76, 0], [77, 0, 76, 74, 72, 0, 0, 0]
  ];
  const BASS = [0, 0, 12, 0, 0, 7, 12, 7];                         /* Bass-Muster in Achteln (Abstand zum Grundton) */
  let ctx = null, master = null, comp = null, noise = null, running = false, timer = null, hot = false;
  let step = 0, nextT = 0;

  function tone(type, freq, t0, dur, vol, cutoff) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + .008); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    if (cutoff) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = cutoff; o.connect(f); f.connect(g); } else o.connect(g);
    g.connect(comp); o.start(t0); o.stop(t0 + dur + .02);
  }
  function kick(t0) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(150, t0); o.frequency.exponentialRampToValueAtTime(45, t0 + .12);
    g.gain.setValueAtTime(.55, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + .22);
    o.connect(g); g.connect(comp); o.start(t0); o.stop(t0 + .25);
  }
  function hiss(t0, dur, vol, hp) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = "highpass"; f.frequency.value = hp;
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(comp); s.start(t0); s.stop(t0 + dur + .02);
  }

  /* ein Sechzehntel planen */
  function play(k, t0, s16) {
    const bar = Math.floor(k / 16) % 4, i = k % 16, B = BARS[bar];
    if (i % 4 === 0) kick(t0);                                               /* Viertel */
    if (i % 2 === 0) hiss(t0 + (i % 4 === 2 ? 0 : 0), .045, i % 4 === 2 ? .09 : .045, 7000);   /* Achtel-Hi-Hat, Offbeat lauter */
    if (hot && i % 2 === 1) hiss(t0, .03, .03, 9000);                       /* Schlussspurt: Sechzehntel */
    if (hot && (i === 4 || i === 12)) { hiss(t0, .12, .22, 1200); hiss(t0 + .012, .1, .14, 1500); }   /* Klatscher auf 2 und 4 */
    if (i % 2 === 0) { const b = BASS[i / 2]; tone("triangle", NOTE(B.root + b), t0, s16 * 1.8, .26); }
    tone("square", NOTE(B.tri[i % 3] + (i % 6 >= 3 ? 12 : 0)), t0, s16 * .9, .035, 2600);   /* Arpeggio */
    if (i % 2 === 0) { const m = MEL[bar][i / 2]; if (m) tone("square", NOTE(m), t0, s16 * 1.7, .06, 3800); }
  }

  function sched() {
    if (!running) return;
    const s16 = 60 / (hot ? 138 : 116) / 4;
    while (nextT < ctx.currentTime + .12) { play(step, nextT, s16); step++; nextT += s16; }
    timer = setTimeout(sched, 25);
  }

  function start() {
    if (running) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      if (!ctx) {
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
        comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4; comp.connect(master);
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === "suspended") ctx.resume();
    } catch { return false; }
    running = true; step = 0; nextT = ctx.currentTime + .1;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(.55, ctx.currentTime + 1.2);
    sched();
    return true;
  }

  /* Schlussspurt: schneller, mit Klatschern */
  function finale(on) { hot = !!on; }

  function stop() {
    if (!running) return;
    running = false; clearTimeout(timer); timer = null;
    try {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 1);
    } catch { /* ignorieren */ }
    setTimeout(() => { if (!running) try { ctx.suspend(); } catch { /* ignorieren */ } }, 1300);
  }

  window.QuizMusic = { start, stop, finale, toggle() { return running ? (stop(), false) : start(); }, get on() { return running; } };
})();
