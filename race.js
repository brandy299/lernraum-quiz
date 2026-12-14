/* ============================================================
   LERNRAUM · Live-Quiz – Rennbahn (Lehreransicht)
   Gezeichnete Pferde (Pixel-Grafik als SVG), Sandbahn mit Startboxen und Zielflagge,
   Tribüne, Siegerpodest, Staub, Konfetti, Überhol-Meldungen.
   Strecke = richtige Antworten (+ Aufholbonus); falsche Antworten bewegen das Pferd nicht. Die Pferde gleiten fließend (siehe M/tick), o.detail zeigt richtig/falsch nur außerhalb des Beamers. Wird von quiz.js benutzt: QuizRace.html / QuizRace.update
   ============================================================ */
(() => {
  "use strict";
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* Pferd mit Reiter im Galopp, 36 × 28 Pixel, zwei Bilder (gestreckt / gesammelt).
     B Fell (Farbe der Bahn), S/F Schatten, L Licht, D Mähne/Schweif/Hufe, M Maul, W/E Auge, K Haut, G Satteldecke, T Stiefel,
     J Jacke und H Helm (Farbe des Reiters) */
  const FRAME_A = ["..................HHHH.....DDB......", "..................HJJH.....DDB......", "..................HHHHH..DDDBBBB....", "..................KKKKHHDDDBBBBB....", "..................KKKKKDDDBBBBBBB...", "..............JJJJJKKKDDDDBBBBWEB...", ".............JJJJJJJJDDDDBBBBBBEBB..", ".......BBBBBJJJJJJJJJJJJBBBBBBBBBBB.", "......BBBBBJJJJJJJJBDJJJKBBB..BBBMM.", "...DDBBLLLLBGJTTGGBBLDLJKBBB...BMME.", ".DDDBBLLLLLLGGTTTGBLLLLLBBB.........", "DDDDBBBLLLLBBBBTTBBBLLLBBB..........", "DDDDBBBBBBBBBBBTTTBBBBBBBB..........", "DDDDSBBBBBBBBBBBTTBBBBBBBS..........", "DDD..SBBBBBBBBBBTTBBBBBBB...........", "DD....SBBSBBSSSSSSSSBBBBB...........", "DD.....SSBBBSSSSSS.SBBBBBF..........", "......FFBBBB.........BBBBBF.FDD.....", ".....FFBBBB...........BBBBBBFDDDD...", "....FFBBBB..............BBBBBDDDD...", "...FFFBBB...................BDDDD...", "..FFFBBB.......................DD...", ".DDFBBB.............................", "DDDDDB..............................", "DD.DD...............................", "D.DD................................", "..DD................................", "...................................."];
  const FRAME_B = ["..................HHHH.....DDB......", "..................HJJH.....DDB......", "..................HHHHH..DDDBBBB....", "..................KKKKHHDDDBBBBB....", "..................KKKKKDDDBBBBBBB...", "..............JJJJJKKKDDDDBBBBWEB...", ".............JJJJJJJJDDDDBBBBBBEBB..", ".......BBBBBJJJJJJJJJJJJBBBBBBBBBBB.", "......BBBBBJJJJJJJJBDJJJKBBB..BBBMM.", "...DDBBLLLLBGJTTGGBBLDLJKBBB...BMME.", ".DDDBBLLLLLLGGTTTGBLLLLLBBB.........", "DDDDBBBLLLLBBBBTTBBBLLLBBB..........", "DDDDBBBBBBBBBBBTTTBBBBBBBB..........", "DDDDSBBBBBBBBBBBTTBBBBBBBS..........", "DDD..SBBBBBBBBBBTTBBBBBBB...........", "DD....SSSBBBBSSSSSSBBBBBS...........", "DD.....SSSSBBBSSSS.BBBSS............", ".........FFBBB.....BBBBF............", ".........FFFBBB.....BBBF............", ".........FFFBBB......BBF............", "..........FF.BB......FBB............", "..........FFFBBB.....DDDD...........", "...........DD.DD.....DDDD...........", "...........DD.DD.....DDDD...........", "...........DD.DD.....DDDD...........", "............D.DD......DDD...........", "...............D........D...........", "...................................."];
  /* Zuschauer, 11 × 9 Pixel: Haare (--hr), Haut (--sk), Shirt (--c); A = Arme unten, B = Arme hoch (jubeln) */
  const FAN_A = ["...HHHHH...", "..HKKKKKH..", "..HKKKKKH..", "...KKKKK...", "..SSSSSSS..", ".KSSSSSSSK.", ".KSSSSSSSK.", "..SSSSSSS..", "..SSSSSSS.."];
  const FAN_B = ["K..HHHHH..K", "K.HKKKKKH.K", "S.HKKKKKH.S", "S..KKKKK..S", "SSSSSSSSSSS", ".SSSSSSSSS.", ".SSSSSSSSS.", "..SSSSSSS..", "..SSSSSSS.."];
  const FAN_PAL = { H: "var(--hr)", K: "var(--sk)", S: "var(--c)" };
  const fanRects = (rows) => rows.map((row, y) => row.split("").map((c, x) => c === "." ? "" : `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${FAN_PAL[c]}"/>`).join("")).join("");
  const MIX = (c, pct, to) => `color-mix(in srgb, ${c} ${pct}%, ${to})`;
  const PAL = {
    B: ["currentColor"], S: ["currentColor", MIX("currentColor", 72, "#000")], F: ["currentColor", MIX("currentColor", 50, "#000")],
    L: ["currentColor", MIX("currentColor", 78, "#fff")], D: ["#2e1b0e"], M: ["#e0bf94"], W: ["#fff"], E: ["#111"],
    K: ["#f2c9a0"], G: ["var(--sc, #fff)"], T: ["#222"], J: ["var(--jc)"], H: ["var(--jc)", MIX("var(--jc)", 70, "#000")]
  };
  function rects(rows) {
    let out = "";
    rows.forEach((row, y) => {
      let x = 0;
      while (x < row.length) {
        const c = row[x];
        if (c === ".") { x++; continue; }
        let e = x; while (e < row.length && row[e] === c) e++;
        const p = PAL[c] || ["#f0f"];
        out += `<rect x="${x}" y="${y}" width="${e - x}" height="1.02" fill="${p[0]}"${p[1] ? ` style="fill:${p[1]}"` : ""}/>`;
        x = e;
      }
    });
    return out;
  }
  /* EPX/Scale2x: verdoppelt die Auflösung eines Pixel-Bildes und glättet Treppen an Diagonalen, Zeichen bleiben Palettenbuchstaben */
  function epx(rows) {
    const h = rows.length, w = rows[0].length, g = (x, y, d) => (x < 0 || y < 0 || x >= w || y >= h ? d : rows[y][x]);
    const out = [];
    for (let y = 0; y < h; y++) {
      let r1 = "", r2 = "";
      for (let x = 0; x < w; x++) {
        const P = rows[y][x], A = g(x, y - 1, P), B = g(x + 1, y, P), C = g(x - 1, y, P), D = g(x, y + 1, P);
        r1 += (C === A && C !== D && A !== B) ? A : P; r1 += (A === B && A !== C && B !== D) ? B : P;
        r2 += (D === C && D !== B && C !== A) ? C : P; r2 += (B === D && B !== A && D !== C) ? D : P;
      }
      out.push(r1, r2);
    }
    return out;
  }
  const SYMBOLS = `<svg class="r-defs" width="0" height="0" aria-hidden="true"><defs>
    <symbol id="rh-a" viewBox="0 0 72 56">${rects(epx(FRAME_A))}</symbol>
    <symbol id="rh-b" viewBox="0 0 72 56">${rects(epx(FRAME_B))}</symbol>
    <symbol id="fan-a" viewBox="0 0 11 9">${fanRects(FAN_A)}</symbol>
    <symbol id="fan-b" viewBox="0 0 11 9">${fanRects(FAN_B)}</symbol>
    <symbol id="rh-crown" viewBox="0 0 9 6"><path d="M0 6V1l2 2 2.5-3L7 3l2-2v5z" fill="#FFD84D" stroke="#1E1E1E" stroke-width=".8" stroke-linejoin="round"/></symbol>
  </defs></svg>`;

  const HORSE = ["#8B5A2B", "#F386A1", "#E9E9E6", "#555555", "#D9A21B", "#C1354F", "#3B82C4", "#0A8F57", "#9B5DE5", "#FF8C42"];
  const SADDLE = ["#fff", "#FFD84D", "#C1354F", "#3B82C4", "#5CE0A8", "#9B5DE5", "#FF8C42", "#F386A1"];
  const JOCKEY = ["#C1354F", "#3B82C4", "#FFD84D", "#0A8F57", "#9B5DE5", "#FF8C42", "#F386A1", "#1E1E1E", "#E9E9E6", "#4DD0E1"];

  const stp = (p) => (p.ok || 0) + (p.bn || 0) - (p.pen || 0);   /* Schritte = richtige Antworten + Aufholbonus − Anti-Cheat-Abzüge */
  const sig = (ps, n, o) => `${n}|${o.hide}|${o.beamer}|${ps.length > 10}|` + ps.map((p) => p.id).join(",");

  function html(ps, n, o) {
    const SHIRT = ["#F386A1", "#FFD84D", "#5CE0A8", "#8EC5FF", "#FF8C42", "#C9A6FF", "#E9E9E6", "#C1354F"], HAIR = ["#2e1b0e", "#6b4220", "#d9a21b", "#111", "#b5532a", "#e9e9e6"], SKIN = ["#f2c9a0", "#e0ac7e", "#c68a5b", "#8d5a3b", "#6b4228"];
    const fan = (i, back) => `<span class="fan${back ? " back" : ""}" style="--c:${SHIRT[(i * 5 + (back ? 3 : 0)) % SHIRT.length]};--hr:${HAIR[(i * 7 + 2) % HAIR.length]};--sk:${SKIN[(i * 3 + (back ? 1 : 0)) % SKIN.length]};--d:${((i * 37) % 10) / 10}s"><svg viewBox="0 0 11 9"><use class="fa" href="#fan-a"/><use class="fb" href="#fan-b"/></svg></span>`;
    const crowd = `<div class="row back">${Array.from({ length: 12 }, (_, i) => fan(i + 20, true)).join("")}</div><div class="row">${Array.from({ length: 12 }, (_, i) => fan(i, false)).join("")}</div>`;
    const lanes = ps.map((p) => `
      <div class="lane${o.me && String(o.me) === String(p.id) ? " me" : ""}" data-id="${esc(p.id)}" style="--c:${HORSE[p.i % HORSE.length]};--jc:${JOCKEY[(p.i + 3) % JOCKEY.length]};--sc:${SADDLE[(p.i * 3 + 1) % SADDLE.length]}">
        <div class="plate"><b>${p.i + 1}</b><span>${esc(o.hide ? `SuS ${p.i + 1}` : p.nick)}</span><em class="streak"></em></div>
        <div class="dirt"><div class="gate"></div>
          <div class="mid" aria-hidden="true"></div><div class="goal"></div>
          <div class="runner" style="--p:0">
            <svg class="crown" width="21" height="14"><use href="#rh-crown"/></svg>
            <svg class="horse" viewBox="0 0 72 56" width="59" height="46"><use class="fa" href="#rh-a"/><use class="fb" href="#rh-b"/><text class="bib" x="30" y="23.5" text-anchor="middle">${p.i + 1}</text></svg>
          </div></div>
        <div class="lsc"><span class="num">0</span><small> Pkt</small><span class="place"></span><span class="okc"></span></div>
      </div>`).join("");
    return `<div class="race${ps.length > 10 ? " many" : ""}${o.watch ? " watch" : ""}" id="race" data-sig="${esc(sig(ps, n, o))}">${SYMBOLS}
      <div class="win"><div class="bar"><span class="d"></span><span class="id">RENNBAHN</span><span class="r r-class">Jede richtige Antwort bringt ein Stück näher ans Ziel</span></div>
        <div class="stand"><div class="crowd">${crowd}</div><div class="bunt" aria-hidden="true"></div></div>
        <div class="r-ticker" aria-live="polite"><span>Die Pferde scharren mit den Hufen …</span></div>
        <div class="r-toasts" aria-live="polite"></div>
        <div class="r-photo" aria-live="polite"></div>
        <div class="course">${lanes}</div>
        <div class="grass"></div>
      </div>
      <div class="podium-wrap"><h3 class="section-head podium-title">Spitzenreiter</h3><div class="podium"></div></div></div>`;
  }

  function rank(ps, fin) {
    const fo = (id) => { const k = fin.indexOf(id); return k < 0 ? 1e9 : k; };
    const lt = (p) => (p.lt == null ? 1e9 : p.lt), ft = (p) => (p.ft == null ? 1e9 : p.ft);   /* gleiche Punkte: wer zuerst im Ziel war, sonst wer schneller war */
    return [...ps].sort((a, b) => stp(b) - stp(a) || ft(a) - ft(b) || lt(a) - lt(b) || fo(a.id) - fo(b.id) || b.ok - a.ok || a.i - b.i);
  }
  function el(cls, parent, text) { const e = document.createElement("i"); e.className = cls; if (text) e.textContent = text; parent.appendChild(e); return e; }
  function toast(box, text) {
    const t = document.createElement("div"); t.className = "r-toast"; t.textContent = text;
    const w = box.querySelector(".r-toasts"); w.prepend(t);
    while (w.children.length > 2) w.lastChild.remove();
    setTimeout(() => t.remove(), 3400);
  }
  function confetti(dirt) {
    const cols = ["#F386A1", "#FFD84D", "#5CE0A8", "#8EC5FF", "#FF8C42", "#C9A6FF"];
    for (let k = 0; k < 26; k++) {
      const c = el("conf", dirt);
      c.style.cssText = `--x:${(Math.random() * 120 - 60).toFixed(0)}px;--y:${(-30 - Math.random() * 60).toFixed(0)}px;--r:${(Math.random() * 720 - 360).toFixed(0)}deg;background:${cols[k % cols.length]};animation-delay:${(Math.random() * .15).toFixed(2)}s`;
      setTimeout(() => c.remove(), 1900);
    }
  }
  const PLACE = ["1.", "2.", "3."];
  /* Zieleinlauf: Stempel mit dem aktuellen Platz in der Wertung (wird bei jedem Update nachgeführt), Pferd steigt, Goldstreifen über die Bahn, Feuerwerk und Konfetti, Tribüne jubelt */
  function finish(box, lane, runner, dirt, k, show) {
    const old = dirt.querySelector(".fin-badge"); if (old) old.remove();
    const b = el(`fin-badge k${Math.min(k, 4)}${show ? "" : " static"}`, dirt, `🏁 Platz ${k}`);
    if (!show) return;
    b.style.animationDelay = ".5s";
    runner.classList.add("finish"); setTimeout(() => runner.classList.remove("finish"), 2000);
    lane.classList.remove("goldsweep"); void lane.offsetWidth; lane.classList.add("goldsweep"); setTimeout(() => lane.classList.remove("goldsweep"), 2600);
    const cols = ["#FFD84D", "#F386A1", "#5CE0A8", "#8EC5FF", "#FF8C42"];
    for (let j = 0; j < 4; j++) { const f = el("fw", dirt); f.style.cssText = `--fc:${cols[(k + j) % cols.length]};animation-delay:${(j * .22).toFixed(2)}s;margin-top:${(j % 2 ? -1 : 1) * 6 - 5}px`; setTimeout(() => f.remove(), 1600); }
    confetti(dirt); setTimeout(() => dirt.isConnected && confetti(dirt), 450);
    box.classList.add("cheer"); clearTimeout(box._cheer); box._cheer = setTimeout(() => box.classList.remove("cheer"), 2600);
  }

  /* Fließende Bewegung mit Bahnpunkten (nur Anzeige, Wertung und Plätze bleiben echt: Punkte + Zeit).
     Jedes Pferd hat einen Bahnwert vis (in Fragen-Schritten), der NIE kleiner wird, also läuft kein Pferd zurück.
     - Stetig, auch ohne richtige Antworten: vis nähert sich mit der Zeit s + CREEP + f · (Abstand zur Spitze).
       f wächst mit dem Abstand von CATCH bis CATCH_MAX, und weit hinten ist der Zug auch schneller (kürzeres τ).
     - Schub: eine richtige Antwort gibt 1 Schritt, hinten bis zu 1 + BOOST Schritte (je nach Abstand), aber nie über die obige Grenze.
     - Fair: wer mehr echte Punkte hat, liegt immer vorn, je Punkt Unterschied mindestens GAP (bis 2 Punkte).
     Die Feder in tick() macht daraus weiche Bewegung. Der Zustand liegt außerhalb der Bahn (M), weil die Bahn neu gebaut wird. */
  const SPRING = 1.4, LAG_SPRING = 2.2, CATCH = 0.3, CATCH_MAX = 0.6, CREEP = 0.6, BOOST = 2, DRIFT_TAU = 15000, GAP = 0.45;
  const M = {};
  const RM = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : null, calm = () => !!(RM && RM.matches);
  function goalOf(m) {
    if (!m.n) return 0;
    const g = m.T ? Math.max(0, Math.min(1, m.vis / m.T)) : 0;
    m.hi = Math.max(m.hi || 0, g);   /* nie rückwärts */
    return m.hi;
  }
  function bahn(ps, n, o, lead, end) {
    const now = Date.now();
    ps.forEach((p) => {
      const s = stp(p);
      const m = M[p.id] || (M[p.id] = { vis: Math.max(0, s), r: s, n, x: n ? Math.max(0, Math.min(1, s / n)) : 0, dAt: now });
      if (!o.closed) {
        const dS = s - m.r;
        const gap = Math.max(0, lead - s), far = Math.min(1, gap / Math.max(3, lead * 0.4));   /* 0 = dicht dran, 1 = weit abgeschlagen */
        const ceil = s + CREEP + (CATCH + (CATCH_MAX - CATCH) * far) * gap;   /* höchstens so weit, sonst läge am Ende das ganze Feld im Ziel */
        if (dS > 0) m.vis = Math.max(m.vis, Math.min(m.vis + dS * (1 + BOOST * Math.min(1, Math.max(0, (lead - s) / Math.max(4, lead)))), ceil));
        if (m.vis < ceil) m.vis += (ceil - m.vis) * (1 - Math.exp(-Math.min(15000, now - m.dAt) / (DRIFT_TAU * (1 - 0.55 * far))));
        m.vis = Math.max(m.vis, s);
      }
      m.dAt = now; m.r = s; m.n = n; m.still = !!o.closed; m.lag = s < lead; m.done = n > 0 && p.done >= n;   /* fertig heißt NICHT im Ziel: die Position hängt nur an den Punkten */
    });
    if (!o.closed) {
      const up = [...ps].sort((a, b) => stp(a) - stp(b));
      let below = -Infinity, sb = 0;
      for (let i = 0; i < up.length;) {
        const s = stp(up[i]); let top = below;
        for (; i < up.length && stp(up[i]) === s; i++) { const m = M[up[i].id]; m.vis = Math.max(m.vis, below + GAP * Math.min(2, s - sb)); top = Math.max(top, m.vis); }
        below = top; sb = s;
      }
    }
    /* Bahnlänge T: im Rennen reicht sie bis zur Zielzahl (die Spitze bleibt davor), am Ende (alle fertig oder beendet) bis zur Spitze.
       Dann läuft das Pferd mit den meisten Punkten ins Ziel und alle anderen rücken im Verhältnis ihrer Punkte nach. */
    const top = ps.length ? Math.max(...ps.map((p) => M[p.id].vis)) : 0;
    const T = end ? Math.max(0.001, top) : Math.max(n + 1, top + 0.4);   /* fest, wächst nur mit Aufholbonus über die Zielzahl hinaus */
    ps.forEach((p) => {
      const m = M[p.id], s = stp(p);
      m.T = T; m.end = end;
      m.lbl = s;   /* Pkt-Anzeige: immer die echten Punkte */
    });
  }
  const lbl = (p) => (M[p.id] && M[p.id].lbl != null ? M[p.id].lbl : stp(p));
  let loopOn = false, lastT = 0, slowUntil = 0, frame = 0;
  function tick(t) {
    const lanes = document.querySelectorAll(".race .lane[data-id]");
    if (!lanes.length) { loopOn = false; return; }
    const now = Date.now(), slow = now < slowUntil;   /* Fotofinish: alles läuft kurz in Zeitlupe */
    const dt = (lastT ? Math.min(100, t - lastT) : 16) * (slow ? 0.25 : 1); lastT = t;
    const still = calm(), h = dt / 1000;
    lanes.forEach((lane) => {
      const m = M[lane.dataset.id], r = lane.querySelector(".runner"); if (!m || !r) return;
      const g = goalOf(m), x0 = m.x;
      /* Weiche Feder: jeder Punkt ist ein Schub über 2–3 s (beschleunigen, auslaufen), kein Sprung; dazwischen trabt das Pferd stetig */
      if (still) { m.x = g; m.v = 0; }
      else { const K = m.lag ? LAG_SPRING : SPRING; m.v = Math.max(0, (m.v || 0) + ((g - m.x) * K * K - 2 * K * (m.v || 0)) * h); m.x = Math.min(Math.max(m.x, g), m.x + m.v * h); if (Math.abs(g - m.x) < 1e-4 && Math.abs(m.v) < 1e-3) { m.x = g; m.v = 0; } }
      r.style.setProperty("--p", m.x.toFixed(4));
      /* Galopp im Takt der Geschwindigkeit: Beine und Wippen laufen per Phase, nicht in festen CSS-Schritten */
      const hs = r._h || (r._h = { horse: r.querySelector(".horse"), a: r.querySelector(".horse .fa"), b: r.querySelector(".horse .fb") });
      const sp = Math.abs(m.x - x0) / h, moving = !still && hs.horse && (m.end ? sp > 0.01 : !m.still);
      r.classList.toggle("js", !!moving);
      if (!moving) { if (r._on) { hs.horse.style.transform = ""; hs.a.style.opacity = ""; hs.b.style.opacity = ""; r._on = false; } return; }
      r._on = true;
      const hz = Math.min(5.5, 1.6 + sp * 60);
      m.ph = ((m.ph || 0) + hz * h) % 1;
      const up = m.ph < 0.5, w = Math.sin(m.ph * Math.PI * 2), amp = Math.min(1.6, 0.5 + sp * 25);
      hs.a.style.opacity = up ? 1 : 0; hs.b.style.opacity = up ? 0 : 1;
      hs.horse.style.transform = `translateY(calc(${(-Math.abs(w) * amp).toFixed(2)}px * var(--s))) rotate(${(w * amp * 0.9).toFixed(2)}deg)`;
    });
    /* Tiefe: die Tribüne wandert mit dem Feld leicht mit; Windschatten: dicht hinter einem anderen Pferd (alle 6 Bilder) */
    if (++frame % 6 === 0) {
      const xs = [];
      lanes.forEach((lane) => { const m = M[lane.dataset.id]; if (m) xs.push(m.x); });
      const race = lanes[0].closest(".race");
      if (race && xs.length) race.style.setProperty("--pan", (xs.reduce((a, x) => a + x, 0) / xs.length).toFixed(3));
      const sorted = [...xs].sort((a, b) => a - b), gaps = [];
      lanes.forEach((lane) => {
        const m = M[lane.dataset.id]; if (!m) return;
        const i = sorted.findIndex((x) => x > m.x + 0.004);
        if (!still && !m.still && m.x > 0.08 && !m.end && i >= 0 && sorted[i] - m.x < 0.035) gaps.push([sorted[i] - m.x, lane]);
      });
      const on = new Set(gaps.sort((a, b) => a[0] - b[0]).slice(0, 2).map((g) => g[1]));   /* höchstens zwei zugleich, sonst wird es unruhig */
      lanes.forEach((lane) => { const r = lane.querySelector(".runner"); if (r) r.classList.toggle("draft", on.has(lane)); });
    }
    requestAnimationFrame(tick);
  }
  function loop() { if (!loopOn) { loopOn = true; lastT = 0; requestAnimationFrame(tick); } }

  /* Kommentator: ein Satz aus Plätzen und Abständen, nie aus richtig/falsch einzelner Personen; wechselt alle 7 s */
  function comment(box, S, rk, ps, n, o, fin, nm) {
    const t = box.querySelector(".r-ticker span"); if (!t) return;
    const top = rk.length ? stp(rk[0]) : 0, c = [];
    if (o.closed) c.push("Das Rennen ist entschieden. Applaus für alle Reiterinnen und Reiter!");
    else if (top <= 0) c.push("Die Pferde scharren mit den Hufen …", "Wer holt sich die erste richtige Antwort?");
    else {
      if (fin) c.push("Schlussspurt! Jetzt zählt jede Antwort!");
      const g01 = rk[1] ? top - stp(rk[1]) : 9;
      if (rk[1] && g01 === 0) c.push("Kopf-an-Kopf-Rennen um die Spitze!");
      else if (g01 >= 3) c.push(`${nm(rk[0])} setzt sich ab. Kann das Feld noch folgen?`);
      else c.push(`${nm(rk[0])} führt knapp, das Feld bleibt dran!`);
      if (rk[2] && stp(rk[1]) === stp(rk[2]) && stp(rk[1]) > 0) c.push("Spannender Kampf um Platz 2!");
      const vis = ps.map(lbl);
      if (ps.length >= 4 && Math.max(...vis) - Math.min(...vis) <= 2) c.push("Das Feld rückt eng zusammen!");
      if (top < n / 2) c.push("Noch ist alles offen!");
      c.push("Die Tribüne tobt!");
    }
    const now = Date.now(), k = S.tk ? c.indexOf(S.tk.txt) : -1;
    let txt;
    if (!S.tk || k < 0 || S.tk.fin !== fin || S.tk.cl !== !!o.closed) txt = c[0];   /* Lage hat sich geändert: wichtigster Satz sofort */
    else if (now - S.tk.at >= 7000) txt = c[(k + 1) % c.length];                   /* sonst alle 7 s der nächste */
    else return;
    if (!S.tk || S.tk.txt !== txt) { t.textContent = txt; t.style.animation = "none"; void t.offsetWidth; t.style.animation = ""; }
    S.tk = { txt, at: now, fin, cl: !!o.closed };
  }
  /* Fotofinish: Blitz, kurze Zeitlupe, Karte mit dem knappen Ausgang */
  function photo(box, a, b, text) {
    const ph = box.querySelector(".r-photo"); if (!ph) return;
    ph.innerHTML = `<div class="ph-flash"></div><div class="ph-card"><b>📸 FOTOFINISH</b><span>${esc(text)}</span></div>`;
    ph.classList.add("on"); box.classList.add("slowmo"); slowUntil = Date.now() + 2600;
    clearTimeout(box._ph); box._ph = setTimeout(() => { ph.classList.remove("on"); ph.innerHTML = ""; box.classList.remove("slowmo"); }, 5200);
  }

  function update(box, ps, n, o) {
    if (!box) return;
    const det = !!o.detail && !o.beamer;   /* Einzelantworten nur auf dem eigenen Bildschirm der Lehrkraft, nie am Beamer */
    box.classList.toggle("detail", det);
    const S = box._s || (box._s = { prev: {}, ok: {}, pen: {}, fin: [], rank: {}, first: true, run: {} });
    const lead0 = ps.length ? Math.max(...ps.map(stp)) : 0;
    const end = n > 0 && ps.length > 0 && (!!o.closed || ps.every((p) => p.done >= n));   /* Rennen entschieden: beendet oder alle haben die Zielzahl beantwortet */
    bahn(ps, n, o, lead0, end);
    ps.forEach((p) => {
      const lane = box.querySelector(`.lane[data-id="${CSS.escape(p.id)}"]`); if (!lane) return;
      const runner = lane.querySelector(".runner"), dirt = lane.querySelector(".dirt");
      const pn = lane.querySelector(".plate span"), pname = o.hide ? `SuS ${p.i + 1}` : p.nick;
      if (pn && pn.textContent !== pname) pn.textContent = pname;
      const old = S.ok[p.id] ?? 0, oldPen = S.pen[p.id] ?? 0;
      const steps = stp(p), pen = p.pen || 0;
      const m = M[p.id], x0 = m.x;
      runner.style.setProperty("--p", m.x.toFixed(4));
      lane.querySelector(".num").textContent = m.lbl;
      /* Ohne Einzelantworten keine Zahl, aus der man richtig/falsch ablesen kann (keine „x Antw.“, kein „/n“) */
      lane.querySelector(".okc").textContent = det
        ? (pen > 0 ? `${p.ok} ✓ · −${pen}` : `${p.ok} ✓ · ${p.done}`)
        : pen > 0 ? `−${pen}` : "";
      lane.classList.toggle("has-pen", pen > 0);
      if (pen > oldPen && !S.first) {
        const dp = pen - oldPen;
        const pop = el("pop pen", runner, `−${dp}`);
        runner.classList.add("pen");
        setTimeout(() => { runner.classList.remove("pen"); pop.remove(); }, 1400);
        toast(box, `${pname}: Fenster verlassen (−${dp})`);
      } else if (steps > old && !S.first) {
        const inc = steps - old;
        runner.classList.add("run"); clearTimeout(S.run[p.id]);
        S.run[p.id] = setTimeout(() => runner.classList.remove("run"), 1150);
        for (let k = 0; k < 4; k++) { const d = el("dust", dirt); d.style.left = `calc(${x0.toFixed(4)} * (100% - var(--w) - 22px) + 12px + ${k * 6}px)`; d.style.animationDelay = `${k * .07}s`; setTimeout(() => d.remove(), 1100); }
        const pop = el("pop", runner, inc > 1 ? `TURBO +${inc}` : "+1"); pop.style.animationDelay = ".15s"; if (inc > 1) { pop.classList.add("turbo"); runner.classList.add("boost"); setTimeout(() => runner.classList.remove("boost"), 1500); toast(box, `${o.hide ? `SuS ${p.i + 1}` : p.nick} holt auf: Aufholbonus!`); }
        setTimeout(() => runner.querySelector(".pop") && runner.querySelector(".pop").remove(), 1300);
        box.classList.add("cheer"); clearTimeout(box._cheer); box._cheer = setTimeout(() => box.classList.remove("cheer"), 1400);
      }
      S.ok[p.id] = steps; S.pen[p.id] = pen;
      let streak = 0; for (let k = p.r.length - 1; k >= 0; k--) { if (p.r[k] === true) streak++; else if (p.r[k] === false) break; }
      const st = lane.querySelector(".streak"); st.textContent = det && streak >= 3 ? `Serie ${streak}` : det && !end && n > 0 && p.done >= n ? "fertig" : "";
    });
    const rk = rank(ps, S.fin), pos = {};
    rk.forEach((p, k) => { pos[p.id] = k; });
    const lead = rk.length && stp(rk[0]) > 0 ? rk[0].id : null;
    ps.forEach((p) => {
      const lane = box.querySelector(`.lane[data-id="${CSS.escape(p.id)}"]`); if (!lane) return;
      lane.classList.toggle("lead", p.id === lead);
      const pl = lane.querySelector(".place"), k = pos[p.id];
      pl.textContent = stp(p) > 0 && k < 3 ? PLACE[k] : ""; pl.dataset.k = k;
    });
    const nm = (x) => (o.hide ? `SuS ${x.i + 1}` : x.nick);
    /* Zieleinlauf erst, wenn das Rennen entschieden ist: Platz 3, 2, 1 nacheinander, jeweils mit Stempel und Feuerwerk */
    if (end && !S.end) {
      const podium = rk.slice(0, 3).filter((p) => stp(p) > 0);
      S.fin = podium.map((p) => p.id); S.endAt = Date.now();
      podium.forEach((p, k) => {
        const go = () => {
          const lane = box.querySelector(`.lane[data-id="${CSS.escape(p.id)}"]`); if (!lane) return;
          lane.classList.add("win"); finish(box, lane, lane.querySelector(".runner"), lane.querySelector(".dirt"), k + 1, !S.first);
        };
        if (S.first) go(); else setTimeout(go, 1800 + (podium.length - 1 - k) * 1000);
      });
    }
    /* Platz gewonnen: Bahn leuchtet kurz, Platzzahl hüpft */
    if (!S.first) ps.forEach((p) => {
      const a = S.rank[p.id]; if (a === undefined || pos[p.id] >= a || stp(p) <= 0) return;
      const lane = box.querySelector(`.lane[data-id="${CSS.escape(p.id)}"]`); if (!lane) return;
      lane.classList.remove("rise"); void lane.offsetWidth; lane.classList.add("rise");
      clearTimeout(lane._rise); lane._rise = setTimeout(() => lane.classList.remove("rise"), 1000);
    });
    /* Fotofinish: beim ersten Pferd im Ziel oder bei „Quiz beenden“, wenn Platz 1 und 2 höchstens einen Punkt auseinander liegen */
    const close = rk[1] && stp(rk[1]) > 0 && stp(rk[0]) - stp(rk[1]) <= 1;
    if (!S.first && !S.photo && close && end && !S.end) {
      S.photo = true;
      photo(box, rk[0], rk[1], stp(rk[0]) === stp(rk[1]) ? `Gleich viele Punkte: ${nm(rk[0])} war schneller als ${nm(rk[1])}!` : `${nm(rk[0])} gewinnt knapp vor ${nm(rk[1])}!`);
    }
    S.end = end;
    /* Schlussspurt: Spitze bei 80 % der Fragen oder letzte Minute */
    const lead1 = rk.length ? stp(rk[0]) : 0;
    const fin = !o.closed && n > 0 && lead1 > 0 && (lead1 >= 0.8 * n || (o.left != null && o.left > 0 && o.left <= 60));
    if (fin !== !!S.fin1) {
      box.classList.toggle("finale", fin);
      if (fin && !S.first) toast(box, "Schlussspurt!");
      if (!o.watch && window.QuizMusic && window.QuizMusic.finale) window.QuizMusic.finale(fin);
      S.fin1 = fin;
    }
    /* Stempel im Ziel zeigen den Platz in der Wertung (Punkte, bei Gleichstand wer zuerst im Ziel war), wie bei der Siegerehrung */
    S.fin.forEach((id) => {
      const lane = box.querySelector(`.lane[data-id="${CSS.escape(id)}"]`); if (!lane || pos[id] == null) return;
      let b = lane.querySelector(".fin-badge");
      if (!b && Date.now() - (S.endAt || 0) > 5000) { lane.classList.add("win"); b = el(`fin-badge k${Math.min(pos[id] + 1, 4)} static`, lane.querySelector(".dirt"), ""); }   /* Bahn neu gebaut: Stempel ohne Feier wieder anbringen */
      if (!b) return;
      const k = pos[id] + 1, t = `🏁 Platz ${k}`;
      if (b.textContent !== t) { b.textContent = t; b.classList.remove("k1", "k2", "k3", "k4"); b.classList.add(`k${Math.min(k, 4)}`); }
    });
    comment(box, S, rk, ps, n, o, fin, nm);
    /* Überholt? */
    if (!S.first) {
      let said = false;
      for (const p of rk) {
        if (said || stp(p) <= 0) continue;
        const a = S.rank[p.id]; if (a === undefined || pos[p.id] >= a) continue;
        const passed = rk.find((q) => q.id !== p.id && S.rank[q.id] !== undefined && S.rank[q.id] < a && pos[q.id] > pos[p.id] && stp(q) > 0);
        if (passed) {
          toast(box, pos[p.id] === 0 ? `${nm(p)} übernimmt die Spitze!` : `${nm(p)} überholt ${nm(passed)}!`); said = true;
        }
      }
    }
    S.rank = pos; S.first = false;
    /* Statt Einzelergebnissen: ein gemeinsamer Zähler für die ganze Klasse (anonym) */
    const cls = box.querySelector(".r-class");
    if (cls && ps.some((p) => p.ok != null)) {
      const tot = ps.reduce((a, p) => a + (p.ok || 0), 0);
      cls.textContent = tot ? `Die Klasse hat schon ${tot} richtige Antwort${tot === 1 ? "" : "en"}` : "Jede richtige Antwort bringt ein Stück näher ans Ziel";
    }
    loop();
    /* Podest */
    const pod = box.querySelector(".podium"), top = rk.slice(0, 3).filter((p) => stp(p) > 0);
    box.querySelector(".podium-title").textContent = o.closed ? "Siegerehrung" : "Spitzenreiter";
    box.querySelector(".podium-wrap").style.display = top.length ? "" : "none";
    const order = [1, 0, 2];
    pod.innerHTML = order.map((k) => { const p = top[k]; return p
      ? `<div class="step s${k + 1}"><span class="who" style="--c:${HORSE[p.i % HORSE.length]}">${esc(o.hide ? `SuS ${p.i + 1}` : p.nick)}</span><span class="pts">${lbl(p)} Punkt${lbl(p) === 1 ? "" : "e"}</span><div class="blk"><b>${k + 1}</b></div></div>`
      : `<div class="step s${k + 1} none"><div class="blk"><b>${k + 1}</b></div></div>`; }).join("");
  }

  window.QuizRace = { html, update, sig, pix: { FRAME_A, FRAME_B, HORSE, JOCKEY }, epx };
})();
