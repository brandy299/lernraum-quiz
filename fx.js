/* ============================================================
   LERNRAUM · Live-Quiz – Stimmige Typesafe-Micro-FX (fx.js)
   1. QuizFx.cloud(canvas)          Bayer-8x8-Pixelwolke im Login-Hero
   2. QuizFx.burst(el, opts)        Typesafe-Pixel-Konfetti bei richtiger Antwort
   3. QuizFx.floatPts(el, txt, opt) Schwebendes +1 / +2-Badge an der Punkteleiste
   Respektiert prefers-reduced-motion und pausiert bei document.hidden.
   ============================================================ */
(() => {
  "use strict";

  const PAL = [
    [254, 254, 254],
    [251, 219, 229],
    [248, 176, 201],
    [243, 134, 161],
    [221, 109, 181],
    [212, 91, 182]
  ];

  const BAYER = [
    [0, 32, 8, 40, 2, 34, 10, 42],
    [48, 16, 56, 24, 50, 18, 58, 26],
    [12, 44, 4, 36, 14, 46, 6, 38],
    [60, 28, 52, 20, 62, 30, 54, 22],
    [3, 35, 11, 43, 1, 33, 9, 41],
    [51, 19, 59, 27, 49, 17, 57, 25],
    [15, 47, 7, 39, 13, 45, 5, 37],
    [63, 31, 55, 23, 61, 29, 53, 21]
  ];

  const BLOBS = [
    { x: 0.12, y: 0.30, r: 0.44, a: 1.00, px: 0.4, py: 1.1, sx: 0.45, sy: 0.35 },
    { x: 0.34, y: 0.12, r: 0.36, a: 0.85, px: 1.8, py: 0.3, sx: 0.38, sy: 0.48 },
    { x: 0.88, y: 0.26, r: 0.46, a: 1.00, px: 2.9, py: 2.1, sx: 0.42, sy: 0.32 },
    { x: 0.72, y: 0.74, r: 0.38, a: 0.80, px: 4.1, py: 1.5, sx: 0.36, sy: 0.44 },
    { x: 0.16, y: 0.82, r: 0.38, a: 0.70, px: 0.9, py: 3.4, sx: 0.40, sy: 0.30 },
    { x: 0.54, y: 0.88, r: 0.32, a: 0.52, px: 5.0, py: 2.7, sx: 0.34, sy: 0.40 }
  ];

  const isReduced = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function cloud(canvas) {
    if (!canvas || !canvas.getContext) return () => {};
    const g = canvas.getContext("2d");
    if (!g) return () => {};
    const reduce = isReduced();

    let W = 0, H = 0, img = null, alive = true, raf = 0, lastDraw = 0;

    const measure = () => {
      const box = canvas.getBoundingClientRect();
      const bw = Math.max(240, Math.round(box.width || 390));
      const bh = Math.max(120, Math.round(box.height || 250));
      const nw = bw < 700 ? 92 : 148;
      const nh = Math.max(36, Math.round((nw * bh) / bw));
      if (nw !== W || nh !== H || !img) {
        W = nw; H = nh;
        canvas.width = W; canvas.height = H;
        img = g.createImageData(W, H);
      }
    };

    const draw = (t) => {
      if (!img) return;
      const L = PAL.length;
      const pos = BLOBS.map((b) => ({
        x: b.x + Math.sin(t * b.sx + b.px) * 0.04,
        y: b.y + Math.cos(t * b.sy + b.py) * 0.035,
        r: b.r,
        a: b.a
      }));
      const asp = H / W;
      const data = img.data;
      for (let y = 0; y < H; y++) {
        const ny = y / H;
        const brow = BAYER[y & 7];
        for (let x = 0; x < W; x++) {
          const nx = x / W;
          let d = 0;
          for (let k = 0; k < pos.length; k++) {
            const b = pos[k];
            const dx = nx - b.x;
            const dy = (ny - b.y) * asp;
            const dd = Math.sqrt(dx * dx + dy * dy) / b.r;
            if (dd < 1) d += b.a * (1 - dd * dd);
          }
          d += 0.065 * Math.sin(x * 0.23 + t * 0.4) * Math.cos(y * 0.31 - t * 0.3);
          d = Math.min(1, Math.max(0, d / 1.55));
          const lvl = Math.min(L - 1, Math.max(0, Math.round(d * (L - 1) + (brow[x & 7] / 64 - 0.5))));
          const c = PAL[lvl];
          const i = (y * W + x) * 4;
          data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    };

    measure();
    draw(0.6);

    const onResize = () => {
      if (!alive) return;
      measure();
      draw(lastDraw * 0.001 || 0.6);
    };
    window.addEventListener("resize", onResize);

    if (!reduce) {
      const tick = (now) => {
        if (!alive) return;
        if (!document.hidden && now - lastDraw >= 75) {
          lastDraw = now;
          draw(now * 0.001);
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }

    return () => {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }

  function makeLayer() {
    const layer = document.createElement("div");
    layer.className = "qz-fx-layer";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);
    return layer;
  }

  function burst(anchorEl, opts = {}) {
    if (!anchorEl || isReduced() || typeof anchorEl.animate !== "function") return;
    const rect = anchorEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const layer = makeLayer();
    const cols = opts.bonus
      ? ["#FFD84D", "#F386A1", "#5CE0A8", "#0A8F57"]
      : ["#F386A1", "#5CE0A8", "#FFD84D", "#0A8F57"];
    const count = 14;
    const cx = rect.left + rect.width * 0.5;
    const cy = Math.max(24, Math.min(window.innerHeight - 24, rect.top + Math.min(rect.height * 0.45, 42)));

    for (let i = 0; i < count; i++) {
      const sq = document.createElement("span");
      const sz = i % 3 === 0 ? 8 : 6;
      const ox = (Math.random() - 0.5) * Math.min(rect.width * 0.72, 220);
      const oy = (Math.random() - 0.5) * 18;
      const ang = ((i / count) * Math.PI * 2) + (Math.random() - 0.5) * 0.45;
      const dist = 34 + Math.random() * 58;
      const dx = Math.cos(ang) * dist;
      const dy = Math.sin(ang) * dist * 0.78 - 18;
      const rot = Math.round((Math.random() - 0.5) * 220);

      sq.className = "qz-fx-sq";
      sq.style.width = sz + "px";
      sq.style.height = sz + "px";
      sq.style.left = Math.round(cx + ox - sz / 2) + "px";
      sq.style.top = Math.round(cy + oy - sz / 2) + "px";
      sq.style.background = cols[i % cols.length];
      layer.appendChild(sq);

      sq.animate(
        [
          { transform: "translate(0px, 0px) scale(0.4) rotate(0deg)", opacity: 1 },
          { transform: `translate(${(dx * 0.75).toFixed(1)}px, ${(dy * 0.75).toFixed(1)}px) scale(1.05) rotate(${Math.round(rot * 0.6)}deg)`, opacity: 1, offset: 0.45 },
          { transform: `translate(${dx.toFixed(1)}px, ${(dy + 26).toFixed(1)}px) scale(0.75) rotate(${rot}deg)`, opacity: 0 }
        ],
        { duration: 640 + Math.round(Math.random() * 140), easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" }
      );
    }

    setTimeout(() => layer.remove(), 820);
  }

  function floatPts(anchorEl, text, opts = {}) {
    if (!anchorEl || !text || isReduced() || typeof anchorEl.animate !== "function") return;
    const rect = anchorEl.getBoundingClientRect();
    if (!rect.width && !rect.height) return;

    const layer = makeLayer();
    const badge = document.createElement("span");
    badge.className = "qz-float-pts" + (opts.bonus ? " bonus" : "");
    badge.textContent = text;
    const x = Math.max(12, Math.min(window.innerWidth - 78, rect.left + rect.width * 0.5 - 18));
    const y = Math.min(window.innerHeight - 44, rect.bottom + 4);
    badge.style.left = Math.round(x) + "px";
    badge.style.top = Math.round(y) + "px";
    layer.appendChild(badge);

    badge.animate(
      [
        { transform: "translateY(8px) scale(0.82)", opacity: 0 },
        { transform: "translateY(-4px) scale(1.08)", opacity: 1, offset: 0.22 },
        { transform: "translateY(-14px) scale(1)", opacity: 1, offset: 0.72 },
        { transform: "translateY(-26px) scale(0.95)", opacity: 0 }
      ],
      { duration: 860, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" }
    );

    setTimeout(() => layer.remove(), 900);
  }

  /* Rückwärtskompatible Platzhalter für frühere Aufrufer */
  const NAMES = {};
  const html = () => "";
  const mount = () => ({ stop() {}, setValue() {}, pulse() {} });

  window.QuizFx = { cloud, burst, floatPts, NAMES, html, mount };
})();
