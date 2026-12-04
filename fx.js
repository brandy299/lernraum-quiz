/* ============================================================
   LERNRAUM · Live-Quiz – Algorithmische Code-Animationen (fx.js)
   Reines Canvas-2D ohne Fremdbibliotheken. 7 generative Modi:
   radar, matrix, waves, network, orbit, lissajous, particles.
   Respektiert prefers-reduced-motion und pausiert bei document.hidden.
   API: QuizFx.NAMES, QuizFx.html(mode, opts), QuizFx.mount(root, opts)
   ============================================================ */
(() => {
  "use strict";

  const NAMES = {
    radar: "RADAR // SCHÄTZUNG",
    matrix: "CODE // MATRIX",
    waves: "FOURIER // WAVES",
    network: "GRAPH // NEURAL",
    orbit: "GRAVITY // ORBIT",
    lissajous: "PARAM // LISSAJOUS",
    particles: "VECTOR // FLOW"
  };

  const PAL = {
    bg: "#14141D",
    grid: "rgba(255,255,255,0.055)",
    pink: "#F386A1",
    cyan: "#5CE0E6",
    gold: "#FFD84D",
    mint: "#5CE0A8",
    violet: "#B388FF",
    red: "#FF5C77"
  };

  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* Deterministischer PRNG (Mulberry32) für konsistente, reproduzierbare Muster */
  function mulberry32(seed) {
    let a = (seed >>> 0) || 1;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function resolveMode(mode) {
    const k = String(mode || "").toLowerCase().trim();
    return NAMES[k] ? k : "network";
  }

  function html(mode, opts = {}) {
    const m = resolveMode(mode);
    const label = opts.label || NAMES[m];
    const tall = opts.tall ? " fx-tall" : "";
    return `<div class="fx-card${tall}" data-fx="${esc(m)}" aria-hidden="true">` +
      `<canvas class="fx-canvas"></canvas>` +
      `<span class="fx-badge">${esc(label)}</span>` +
      `</div>`;
  }

  /* ── 7 Algorithmische Renderer ─────────────────────────────── */
  function createRenderer(mode, w, h, seed) {
    const rand = mulberry32(seed);

    if (mode === "matrix") {
      const chars = "01{}<>/#=+*λ∑πΔ[]";
      const cols = Math.max(16, Math.floor(w / 14));
      const drops = Array.from({ length: cols }, () => ({
        y: rand() * h,
        spd: 38 + rand() * 58,
        len: 4 + Math.floor(rand() * 6),
        c: rand() > 0.72 ? PAL.pink : rand() > 0.35 ? PAL.mint : PAL.cyan
      }));
      return (ctx, dt, t, st) => {
        ctx.fillStyle = PAL.bg;
        ctx.fillRect(0, 0, w, h);
        ctx.font = "700 12px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        const cw = w / cols;
        for (let i = 0; i < cols; i++) {
          const d = drops[i];
          d.y = (d.y + d.spd * dt) % (h + d.len * 14);
          const x = i * cw + cw * 0.5;
          for (let k = 0; k < d.len; k++) {
            const yy = d.y - k * 13;
            if (yy < -10 || yy > h + 10) continue;
            const alpha = k === 0 ? 0.95 : Math.max(0.08, 0.75 * (1 - k / d.len));
            ctx.fillStyle = k === 0 ? "#FFFFFF" : d.c;
            ctx.globalAlpha = alpha;
            const ch = chars[(Math.floor(t * 7 + i * 3 + k * 5)) % chars.length];
            ctx.fillText(ch, x, yy);
          }
        }
        ctx.globalAlpha = 1;
        drawPulse(ctx, w, h, st);
      };
    }

    if (mode === "waves") {
      const layers = [
        { amp: h * 0.24, freq: 0.022, spd: 2.1, col: PAL.pink, lw: 2.4 },
        { amp: h * 0.18, freq: 0.034, spd: -1.6, col: PAL.cyan, lw: 2.0 },
        { amp: h * 0.14, freq: 0.051, spd: 2.8, col: PAL.gold, lw: 1.5 },
        { amp: h * 0.10, freq: 0.015, spd: 1.1, col: PAL.violet, lw: 1.4 }
      ];
      return (ctx, dt, t, st) => {
        ctx.fillStyle = PAL.bg;
        ctx.fillRect(0, 0, w, h);
        drawGrid(ctx, w, h, 24);
        /* Spektrum-Balken im Hintergrund */
        const bars = 28;
        const bw = w / bars;
        for (let i = 0; i < bars; i++) {
          const v = 0.5 + 0.5 * Math.sin(t * 3.2 + i * 0.48) * Math.cos(t * 1.4 - i * 0.22);
          const bh = 6 + v * h * 0.42;
          ctx.fillStyle = i % 2 === 0 ? "rgba(243,134,161,0.16)" : "rgba(92,224,230,0.14)";
          ctx.fillRect(i * bw + 2, h - bh, Math.max(2, bw - 4), bh);
        }
        /* Fourier-Wellen */
        for (const L of layers) {
          ctx.beginPath();
          for (let x = 0; x <= w; x += 4) {
            const env = Math.sin((x / w) * Math.PI);
            const y = h * 0.5 + Math.sin(x * L.freq + t * L.spd) * L.amp * (0.45 + 0.55 * env)
              + Math.cos(x * L.freq * 0.5 - t * L.spd * 0.7) * L.amp * 0.28;
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = L.col;
          ctx.lineWidth = L.lw;
          ctx.stroke();
        }
        drawPulse(ctx, w, h, st);
      };
    }

    if (mode === "network") {
      const n = 20;
      const nodes = Array.from({ length: n }, () => ({
        x: rand() * w,
        y: rand() * h,
        vx: (rand() - 0.5) * 34,
        vy: (rand() - 0.5) * 24,
        r: 2 + rand() * 2.2,
        c: rand() > 0.65 ? PAL.pink : rand() > 0.3 ? PAL.cyan : PAL.gold
      }));
      const maxD = Math.min(110, Math.max(72, w * 0.22));
      return (ctx, dt, t, st) => {
        ctx.fillStyle = PAL.bg;
        ctx.fillRect(0, 0, w, h);
        drawGrid(ctx, w, h, 28);
        for (const p of nodes) {
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.x < 6 || p.x > w - 6) { p.vx *= -1; p.x = Math.max(6, Math.min(w - 6, p.x)); }
          if (p.y < 6 || p.y > h - 6) { p.vy *= -1; p.y = Math.max(6, Math.min(h - 6, p.y)); }
        }
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            const dx = nodes[i].x - nodes[j].x, dy = nodes[i].y - nodes[j].y;
            const d = Math.hypot(dx, dy);
            if (d < maxD) {
              const a = (1 - d / maxD) * 0.55;
              ctx.strokeStyle = (i + j) % 3 === 0 ? `rgba(243,134,161,${a.toFixed(2)})` : `rgba(92,224,230,${a.toFixed(2)})`;
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(nodes[i].x, nodes[i].y);
              ctx.lineTo(nodes[j].x, nodes[j].y);
              ctx.stroke();
              /* Datenimpuls auf jeder 4. aktiven Kante */
              if ((i * 7 + j) % 5 === 0) {
                const u = (t * 0.8 + i * 0.3) % 1;
                const px = nodes[i].x + (nodes[j].x - nodes[i].x) * u;
                const py = nodes[i].y + (nodes[j].y - nodes[i].y) * u;
                ctx.fillStyle = PAL.gold;
                ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
              }
            }
          }
        }
        for (const p of nodes) {
          ctx.fillStyle = p.c;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        drawPulse(ctx, w, h, st);
      };
    }

    if (mode === "orbit") {
      const stars = Array.from({ length: 36 }, () => ({ x: rand() * w, y: rand() * h, s: 0.8 + rand() * 1.6, ph: rand() * 6.28 }));
      const bodies = [
        { rx: w * 0.16, ry: h * 0.28, spd: 1.5, ph: 0.4, r: 3.5, col: PAL.cyan },
        { rx: w * 0.28, ry: h * 0.36, spd: -0.95, ph: 2.1, r: 4.5, col: PAL.pink },
        { rx: w * 0.40, ry: h * 0.42, spd: 0.62, ph: 4.3, r: 3.8, col: PAL.mint },
        { rx: w * 0.22, ry: h * 0.18, spd: 2.2, ph: 1.2, r: 2.6, col: PAL.violet }
      ];
      return (ctx, dt, t, st) => {
        ctx.fillStyle = PAL.bg;
        ctx.fillRect(0, 0, w, h);
        const cx = w * 0.5, cy = h * 0.52;
        for (const s of stars) {
          ctx.fillStyle = `rgba(255,255,255,${(0.25 + 0.55 * Math.abs(Math.sin(t * 1.4 + s.ph))).toFixed(2)})`;
          ctx.fillRect(s.x, s.y, s.s, s.s);
        }
        /* Bahnen */
        for (const b of bodies) {
          ctx.strokeStyle = "rgba(255,255,255,0.12)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(cx, cy, b.rx, b.ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        /* Zentrum */
        ctx.fillStyle = PAL.gold;
        ctx.beginPath();
        ctx.arc(cx, cy, 6 + Math.sin(t * 3) * 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,216,77,0.32)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, 10 + Math.sin(t * 3) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
        /* Planeten + Schweif */
        for (const b of bodies) {
          const ang = t * b.spd + b.ph;
          for (let k = 5; k >= 1; k--) {
            const ta = ang - k * 0.08 * Math.sign(b.spd);
            ctx.fillStyle = b.col;
            ctx.globalAlpha = 0.12 * (6 - k) / 5;
            ctx.beginPath();
            ctx.arc(cx + Math.cos(ta) * b.rx, cy + Math.sin(ta) * b.ry, b.r * 0.75, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
          const bx = cx + Math.cos(ang) * b.rx, by = cy + Math.sin(ang) * b.ry;
          ctx.fillStyle = b.col;
          ctx.beginPath();
          ctx.arc(bx, by, b.r, 0, Math.PI * 2);
          ctx.fill();
        }
        drawPulse(ctx, w, h, st);
      };
    }

    if (mode === "lissajous") {
      return (ctx, dt, t, st) => {
        ctx.fillStyle = PAL.bg;
        ctx.fillRect(0, 0, w, h);
        drawGrid(ctx, w, h, 24);
        const cx = w * 0.5, cy = h * 0.5;
        const rx = w * 0.38, ry = h * 0.36;
        const fx = 3, fy = 2;
        const delta = t * 0.75;
        /* Hauptkurve */
        ctx.beginPath();
        for (let i = 0; i <= 180; i++) {
          const u = (i / 180) * Math.PI * 2;
          const x = cx + Math.sin(fx * u + delta) * rx;
          const y = cy + Math.sin(fy * u) * ry;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = PAL.cyan;
        ctx.lineWidth = 2;
        ctx.stroke();
        /* Zweite harmonische Kurve */
        ctx.beginPath();
        for (let i = 0; i <= 160; i++) {
          const u = (i / 160) * Math.PI * 2;
          const x = cx + Math.sin(5 * u - delta * 0.6) * rx * 0.68;
          const y = cy + Math.sin(4 * u + 0.5) * ry * 0.78;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = "rgba(243,134,161,0.55)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
        /* Laufender Leuchtpunkt */
        const u0 = (t * 1.4) % (Math.PI * 2);
        const px = cx + Math.sin(fx * u0 + delta) * rx;
        const py = cy + Math.sin(fy * u0) * ry;
        ctx.fillStyle = PAL.gold;
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
        drawPulse(ctx, w, h, st);
      };
    }

    if (mode === "particles") {
      const n = 48;
      const pts = Array.from({ length: n }, () => ({
        x: rand() * w,
        y: rand() * h,
        life: rand(),
        col: [PAL.pink, PAL.cyan, PAL.gold, PAL.mint][Math.floor(rand() * 4)]
      }));
      return (ctx, dt, t, st) => {
        ctx.fillStyle = "rgba(20,20,29,0.22)";
        ctx.fillRect(0, 0, w, h);
        for (const p of pts) {
          const ang = Math.sin(p.x * 0.018 + t * 0.9) * 1.9 + Math.cos(p.y * 0.028 - t * 0.7) * 1.5;
          const nx = p.x + Math.cos(ang) * 52 * dt;
          const ny = p.y + Math.sin(ang) * 42 * dt;
          ctx.strokeStyle = p.col;
          ctx.globalAlpha = 0.75;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(nx, ny);
          ctx.stroke();
          p.x = nx; p.y = ny; p.life -= dt * 0.25;
          if (p.x < 0 || p.x > w || p.y < 0 || p.y > h || p.life <= 0) {
            p.x = rand() * w; p.y = rand() * h; p.life = 0.7 + rand() * 0.6;
          }
        }
        ctx.globalAlpha = 1;
        drawPulse(ctx, w, h, st);
      };
    }

    /* Default / Signature für Schätzfragen: "radar" (reagiert live auf Slider-Wert st.val ∈ [0,1]) */
    const blips = Array.from({ length: 7 }, () => ({ x: 0.1 + rand() * 0.8, y: 0.2 + rand() * 0.6, ph: rand() * 6.28 }));
    return (ctx, dt, t, st) => {
      ctx.fillStyle = PAL.bg;
      ctx.fillRect(0, 0, w, h);
      drawGrid(ctx, w, h, 20);
      const val = st.val != null ? Math.max(0, Math.min(1, st.val)) : (0.5 + 0.35 * Math.sin(t * 0.8));
      const tx = 18 + val * (w - 36);
      const cy = h * 0.54;

      /* Horizontale Messskala */
      ctx.strokeStyle = "rgba(92,224,230,0.28)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(18, cy); ctx.lineTo(w - 18, cy);
      ctx.stroke();
      for (let i = 0; i <= 20; i++) {
        const x = 18 + (i / 20) * (w - 36);
        const th = i % 5 === 0 ? 11 : 5;
        ctx.beginPath();
        ctx.moveTo(x, cy - th); ctx.lineTo(x, cy + th);
        ctx.stroke();
      }

      /* Scanner-Welle entlang der Achse */
      const scanX = 18 + ((t * 0.45) % 1) * (w - 36);
      const grad = ctx.createLinearGradient(scanX - 48, 0, scanX, 0);
      grad.addColorStop(0, "rgba(92,224,230,0)");
      grad.addColorStop(1, "rgba(92,224,230,0.28)");
      ctx.fillStyle = grad;
      ctx.fillRect(Math.max(0, scanX - 48), 0, Math.min(48, scanX), h);

      /* Hintergrund-Pings */
      for (const b of blips) {
        const bx = b.x * w, by = b.y * h;
        const a = 0.2 + 0.35 * Math.abs(Math.sin(t * 2.1 + b.ph));
        ctx.fillStyle = `rgba(92,224,168,${a.toFixed(2)})`;
        ctx.fillRect(bx - 1.5, by - 1.5, 3, 3);
      }

      /* Aktives Ziel-Fadenkreuz bei Slider-Position */
      const ringR = 11 + ((t * 22) % 18);
      ctx.strokeStyle = `rgba(243,134,161,${(1 - (ringR - 11) / 18).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(tx, cy, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = PAL.pink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tx, 6); ctx.lineTo(tx, h - 6);
      ctx.stroke();

      ctx.fillStyle = PAL.gold;
      ctx.beginPath();
      ctx.arc(tx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      drawPulse(ctx, w, h, st);
    };
  }

  function drawGrid(ctx, w, h, step) {
    ctx.strokeStyle = PAL.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = step; x < w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = step; y < h; y += step) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();
  }

  function drawPulse(ctx, w, h, st) {
    if (!st.pulse || st.pulse.a <= 0) return;
    ctx.save();
    ctx.strokeStyle = st.pulse.col;
    ctx.globalAlpha = st.pulse.a;
    ctx.lineWidth = 3;
    const r = (1 - st.pulse.a) * Math.max(w, h) * 0.65;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    st.pulse.a = Math.max(0, st.pulse.a - 0.035);
  }

  function mount(container, opts = {}) {
    const cards = [...(container || document).querySelectorAll(".fx-card")];
    if (!cards.length) return { stop() {}, setValue() {}, pulse() {} };
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const controllers = [];

    cards.forEach((card, idx) => {
      const canvas = card.querySelector("canvas");
      if (!canvas) return;
      const mode = resolveMode(card.dataset.fx);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const st = { val: opts.val ?? null, pulse: null };
      let w = 0, h = 0, draw = null, raf = 0, alive = true, last = 0, t = 0;

      const resize = () => {
        const rect = card.getBoundingClientRect();
        const nw = Math.max(200, Math.round(rect.width || 320));
        const nh = Math.max(64, Math.round(rect.height || 82));
        if (nw === w && nh === h && draw) return;
        w = nw; h = nh;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const seed = (opts.seed || 1337) + idx * 97 + mode.charCodeAt(0) * 31;
        draw = createRenderer(mode, w, h, seed);
        ctx.fillStyle = PAL.bg;
        ctx.fillRect(0, 0, w, h);
        draw(ctx, 0.016, t || 1.2, st);
      };

      resize();
      const onResize = () => { if (alive) resize(); };
      window.addEventListener("resize", onResize);

      const frame = (now) => {
        if (!alive) return;
        if (!document.hidden && draw) {
          const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
          t += dt;
          draw(ctx, dt, t, st);
        }
        last = now;
        raf = requestAnimationFrame(frame);
      };

      if (!reduce) {
        raf = requestAnimationFrame(frame);
      } else if (draw) {
        /* Statisches, aber reichhaltiges Bild bei reduzierter Bewegung */
        for (let k = 0; k < 12; k++) draw(ctx, 0.05, 1.5 + k * 0.05, st);
      }

      controllers.push({
        stop() {
          alive = false;
          if (raf) cancelAnimationFrame(raf);
          window.removeEventListener("resize", onResize);
        },
        setValue(v) {
          st.val = v;
          if (reduce && draw) draw(ctx, 0.016, t || 1.5, st);
        },
        pulse(ok) {
          st.pulse = { a: 1, col: ok ? PAL.mint : PAL.red };
        }
      });
    });

    return {
      stop() { controllers.forEach((c) => c.stop()); },
      setValue(v) { controllers.forEach((c) => c.setValue(v)); },
      pulse(ok) { controllers.forEach((c) => c.pulse(ok)); }
    };
  }

  window.QuizFx = { NAMES, html, mount };
})();
