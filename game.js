/* ============================================================
   LERNRAUM · Live-Quiz – Warteraum- & Pausen-Spiel „Hürdenritt 2.0“
   Pixel-Spiel auf einem Canvas (240 × 135 Pixel, doppelt scharf skaliert):
   - Direkte Multitouch-Steuerung: Arcade-Knöpfe unter dem Bild (↓ Rutschen · ⚡ Boost · ↑ Springen,
     im Space-Level automatisch ◀ Links · ⚡ Boost · ▶ Rechts) PLUS Tippen/Wischen im Bild und Tastatur.
   - Präzises Spielgefühl: Jump-Cut beim kurzen Tippen, Coyote-Time, Jump- & Slide-Buffer,
     kein Input-Freeze nach Treffern (nur Blink-Schutz), Sturzflug-Stampfer gegen Kisten & Gegner.
   - Aktivierte Boost-Funktion (⚡): lädt sich durch Münzen, Stomps, Boost-Ringe, Portale & Treffer auf;
     aktiviert = +42 % Tempo + 2× Punkte (im Space-Level: 3-fach-Laser + 2× Punkte!), jederzeit abbrechbar.
   - 7 Welten: Steppe → Wüste → Portal-Labor (Blau→Orange Teleport-Portale!) → Stadt →
     Galaxis (vertikales Space-Invaders-Level als Space-Pferd!) → Cyberpunk → Vulkan.
   - Combo-System (×2–×4), Boost-Ringe, 4 Power-ups (Magnet, Schild, Stern, Doppelsprung/Doppellaser),
     Goldrausch (auch von der Lehrkraft per stop.rush()), Missionen und lokal freischaltbare Skins
     (Einhorn, Goldpferd, Cyber-Ross). Keine Töne (Beschluss yb).
   Benutzt von quiz.js: QuizGame.html() liefert den Kasten, QuizGame.mount(root, seed, opts) startet ihn und gibt stop() zurück.
   Die Pferde-Pixel kommen aus race.js (QuizRace.pix).
   ============================================================ */
(() => {
  "use strict";
  const W = 240, H = 135, S = 4, GROUND = 112;   /* S = 4: Canvas 960 × 540, schärfer auf Handy und Beamer */
  const BEST_KEY = "quiz.game.best", HORSE_KEY = "quiz.game.horse";
  const GRAV = 740, JUMP = -268, HORSE_X = 34, HOLD_MAX = .21, HOLD_G = .42;
  const SPEED0 = 72, SPEED_UP = 2.5, SPEED_MAX = 205;
  const BLEN = 20;

  /* 5 Grundfarben + 3 lokal über Rekord freischaltbare Spezial-Skins */
  const SKINS = [
    { id: 0, name: "Braun", unlock: 0 },
    { id: 1, name: "Rosa", unlock: 0 },
    { id: 2, name: "Weiß", unlock: 0 },
    { id: 6, name: "Blau", unlock: 0 },
    { id: 7, name: "Grün", unlock: 0 },
    { id: 101, name: "Einhorn", unlock: 400, special: "unicorn", swatch: "#FFF4FA", badge: "🦄" },
    { id: 102, name: "Goldpferd", unlock: 1000, special: "gold", swatch: "#FFD84D", badge: "✨" },
    { id: 103, name: "Cyber-Ross", unlock: 1800, special: "cyber", swatch: "#1E1042", badge: "⚡" }
  ];

  const rnd = (a, b) => a + Math.random() * (b - a);
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (h, to, k) => {
    const a = hex(h), b = hex(to);
    return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, "0")).join("");
  };

  function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, String(v)); } catch { /* ignorieren */ } }
  const skinById = (id) => SKINS.find((s) => s.id === id) || SKINS[0];

  /* Pferd + Reiter aus den Pixel-Bildern von race.js in zwei Offscreen-Canvas zeichnen (inkl. Spezial-Skins) */
  function horseSprites(skinId) {
    const P = window.QuizRace && window.QuizRace.pix;
    if (!P) return null;
    const sk = skinById(skinId);
    let base, jc, mane = "#2e1b0e", saddle = "#ffffff", eye = "#111111";
    if (sk.special === "unicorn") {
      base = "#F8F4FF"; jc = "#F386A1"; mane = "#FF6EC7"; saddle = "#8EC5FF";
    } else if (sk.special === "gold") {
      base = "#F2B705"; jc = "#C1354F"; mane = "#FFF2A6"; saddle = "#FFFFFF";
    } else if (sk.special === "cyber") {
      base = "#25144D"; jc = "#00E5FF"; mane = "#FF2BD6"; saddle = "#00E5FF"; eye = "#00E5FF";
    } else {
      base = P.HORSE[sk.id % P.HORSE.length];
      jc = P.JOCKEY[(sk.id * 3 + 1) % P.JOCKEY.length];
    }
    const pal = {
      B: base, S: mix(base, "#000000", .28), F: mix(base, "#000000", .5), L: mix(base, "#ffffff", .26),
      D: mane, M: sk.special === "cyber" ? "#6040A0" : "#e0bf94", W: "#ffffff", E: eye,
      K: "#f2c9a0", G: saddle, T: "#222222", J: jc, H: mix(jc, "#000000", .28)
    };
    return [P.FRAME_A, P.FRAME_B].map((r1) => {
      const E = window.QuizRace.epx, rows = E ? E(r1) : r1;
      const c = document.createElement("canvas"); c.width = rows[0].length; c.height = rows.length;
      const x = c.getContext("2d");
      rows.forEach((row, y) => {
        for (let i = 0; i < row.length; i++) {
          const k = row[i];
          if (k === "." || !pal[k]) continue;
          let col = pal[k];
          if (sk.special === "unicorn" && k === "D") col = ["#FF6EC7", "#FFD84D", "#5CE0A8", "#8EC5FF"][(i + y) >> 3 & 3];
          x.fillStyle = col; x.fillRect(i, y, 1, 1);
        }
      });
      /* Einhorn-Horn / Cyber-Visier / Gold-Krone direkt aufs Sprite */
      if (sk.special === "unicorn") {
        x.fillStyle = "#FFD84D"; x.fillRect(62, 6, 4, 2); x.fillRect(65, 4, 4, 2); x.fillRect(68, 2, 3, 2);
        x.fillStyle = "#FFF8CC"; x.fillRect(64, 5, 4, 1);
      } else if (sk.special === "cyber") {
        x.fillStyle = "#00E5FF"; x.fillRect(58, 10, 9, 3);
        x.fillStyle = "#FFFFFF"; x.fillRect(60, 10, 4, 1);
      } else if (sk.special === "gold") {
        x.fillStyle = "#FFD84D"; x.fillRect(36, 0, 8, 2); x.fillRect(36, -1, 2, 2); x.fillRect(39, -1, 2, 2); x.fillRect(42, -1, 2, 2);
      }
      return c;
    });
  }
  const skinSwatch = (sk) => {
    if (sk.swatch) return sk.swatch;
    const P = window.QuizRace && window.QuizRace.pix;
    return P ? P.HORSE[sk.id % P.HORSE.length] : "#8B5A2B";
  };

  /* 7 Welten: Steppe → Wüste → Portal-Labor → Stadt → Galaxis (Space-Invaders!) → Cyberpunk → Vulkan */
  const WORLDS = [
    { name: "STEPPE",    short: "STEPPE", a: "#7EC4FF", b: "#D4EEFF", gnd: "#5CC183", soil: "#D9B27C", rail1: "#FFFFFF", rail2: "#C1354F", post: "#6b4220", crate: "#C48A4A", crate2: "#8A5A26", dark: false },
    { name: "WÜSTE",     short: "WÜSTE",  a: "#F59E56", b: "#FFE5A8", gnd: "#E8C070", soil: "#C98D44", rail1: "#FFF3D1", rail2: "#B84A27", post: "#7A451D", crate: "#B57234", crate2: "#7A451D", dark: false },
    { name: "PORTAL",    short: "PORTAL", a: "#B8C7D9", b: "#EAF0F7", gnd: "#566376", soil: "#323C4A", rail1: "#00C8FF", rail2: "#FF7A00", post: "#2D3748", crate: "#DDE5EE", crate2: "#718096", dark: false, portalWorld: true },
    { name: "STADT",     short: "STADT",  a: "#8FA8C8", b: "#F3D7B3", gnd: "#7A8190", soil: "#4F5766", rail1: "#FFD84D", rail2: "#1E1E1E", post: "#6B7280", crate: "#5B6577", crate2: "#3B4252", dark: false },
    { name: "GALAXIS",   short: "SPACE",  a: "#040414", b: "#141046", gnd: "#9096AB", soil: "#646A7F", rail1: "#E9E9F5", rail2: "#4DA3FF", post: "#8A8FA3", crate: "#9AA0B5", crate2: "#6B7085", dark: true,  space: true },
    { name: "CYBERPUNK", short: "CYBER",  a: "#11042A", b: "#6E188F", gnd: "#2A0F4D", soil: "#150833", rail1: "#00E5FF", rail2: "#FF2BD6", post: "#2B0F55", crate: "#3A1580", crate2: "#FF2BD6", dark: true  },
    { name: "VULKAN",    short: "VULKAN", a: "#24080E", b: "#9E2A1C", gnd: "#473D44", soil: "#2B2429", rail1: "#FF8C42", rail2: "#1E1E1E", post: "#3B3138", crate: "#5E433E", crate2: "#3A2724", dark: true  }
  ];

  /* Splash-Screen: eigene 5×7-Pixelschrift (per Code gezeichnet, keine Fremd-Schrift) */
  const GAME_NAME = "HYPERHUF";
  const F57 = {
    A: "01110 10001 10001 11111 10001 10001 10001", B: "11110 10001 10001 11110 10001 10001 11110", C: "01110 10001 10000 10000 10000 10001 01110",
    D: "11110 10001 10001 10001 10001 10001 11110", E: "11111 10000 10000 11110 10000 10000 11111", F: "11111 10000 10000 11110 10000 10000 10000",
    G: "01110 10001 10000 10111 10001 10001 01111", H: "10001 10001 10001 11111 10001 10001 10001", I: "01110 00100 00100 00100 00100 00100 01110",
    J: "00111 00010 00010 00010 00010 10010 01100", K: "10001 10010 10100 11000 10100 10010 10001", L: "10000 10000 10000 10000 10000 10000 11111",
    M: "10001 11011 10101 10101 10001 10001 10001", N: "10001 11001 10101 10011 10001 10001 10001", O: "01110 10001 10001 10001 10001 10001 01110",
    P: "11110 10001 10001 11110 10000 10000 10000", Q: "01110 10001 10001 10001 10101 10010 01101", R: "11110 10001 10001 11110 10100 10010 10001",
    S: "01111 10000 10000 01110 00001 00001 11110", T: "11111 00100 00100 00100 00100 00100 00100", U: "10001 10001 10001 10001 10001 10001 01110",
    V: "10001 10001 10001 10001 10001 01010 00100", W: "10001 10001 10001 10101 10101 10101 01010", X: "10001 10001 01010 00100 01010 10001 10001",
    Y: "10001 10001 01010 00100 00100 00100 00100", Z: "11111 00001 00010 00100 01000 10000 11111", "Ü": "01010 00000 10001 10001 10001 10001 01110",
    "Ä": "01010 00000 01110 10001 11111 10001 10001", "Ö": "01010 00000 01110 10001 10001 10001 01110",
    0: "01110 10011 10101 10101 11001 10001 01110", 1: "00100 01100 00100 00100 00100 00100 01110", 2: "01110 10001 00001 00110 01000 10000 11111",
    3: "11110 00001 00001 01110 00001 00001 11110", 4: "00010 00110 01010 10010 11111 00010 00010", 5: "11111 10000 11110 00001 00001 10001 01110",
    6: "00110 01000 10000 11110 10001 10001 01110", 7: "11111 00001 00010 00100 01000 01000 01000", 8: "01110 10001 10001 01110 10001 10001 01110",
    9: "01110 10001 10001 01111 00001 00010 01100", "!": "00100 00100 00100 00100 00100 00000 00100", ".": "00000 00000 00000 00000 00000 00000 00100",
    "·": "00000 00000 00000 00100 00000 00000 00000", "-": "00000 00000 00000 01110 00000 00000 00000", ":": "00000 00100 00000 00000 00000 00100 00000", " ": "00000 00000 00000 00000 00000 00000 00000"
  };

  /* Porträt „Herr Brand“ als Pixel-Bild (32 Spalten, von Hand gezeichnet) */
  const FACE = [
    "...........KKKKKKKK.KKK.........",
    ".........KKHHHhhhHHKKHHKK.......",
    ".......KKHHHhhHHHHHHHHhHHK......",
    "......KHHHhHHHHHHHHHhhHHHHK.....",
    ".....KHHHhHHHHHHHHHHHHhHHHHK....",
    "....KHHHhHHHHHHHHHHHHHHhHHHK....",
    "....KHHhHHHHHKHHHHHHHHHHHHHHK...",
    "...KHHHHHHHKKSKKHHHHHHHHHHHHK...",
    "...KHHHHHKKSSSSSKKKKHHHHHHHHK...",
    "...KcHHHKSSSSSSSSSSSKKHHHHHcK...",
    "...KcHHKSSSSSSSSSSSSSSKHHHHcK...",
    "...KcHKSSSSSSSSSSSSSSSSKHHcK....",
    "....KKSKKKKSSSSSSSSKKKKSKKK.....",
    "...KSKSSSSSSSSSSSSSSSSSSKSK.....",
    "...KSKGGGGSSSSSSSSSSGGGGKSK.....",
    "...KSGKWWWGSSSSSSSSGWWWKGSK.....",
    "...KSGWiiiWGGGGGGGGWiiiWGSK.....",
    "...KSGWiKWiGSSSSSSGiWKiWGSK.....",
    "...KSGWiiiWGSSSSSSGWiiiWGSK.....",
    "....KSGWWWGSSSssSSSGWWWGSK......",
    "....KSSGGGSSSSSsSSSSGGGSSK......",
    "....KSSSSSSSSSsssSSSSSSSSK......",
    "....KSBSSSSSSSSSSSSSSSSBSK......",
    "....KSBBSSBBBBBBBBBBSSBBSK......",
    "....KBBBSBBBMMMMMMBBBSBBBK......",
    "....KBBBBBBBBBBBBBBBBBBBBK......",
    ".....KBBBBBBBBbBBBBBBBBBK.......",
    ".....KBBBBBBBbbbBBBBBBBBK.......",
    "......KKBBBBBBBBBBBBBBKK........",
    "........KKBBBBBBBBBBKK..........",
    ".........KsKKKKKKKKsK...........",
    ".......KKNssssssssssNKK.........",
    "....KKKNNNNsssssssNNNNNKKK......",
    "..KKNNNnNNNNKKKKKNNNNnNNNNKK....",
    ".KNNNNNNnNNNNNNNNNNNNNnNNNNNK...",
    "KNNNNNNNNnNNNNNNNNNNNNNnNNNNNK.."
  ];
  const FACE_PAL = { K: "#140A26", H: "#2B1B2E", h: "#6B3A78", c: "#00E5FF", S: "#F2CBAA", s: "#D49C7C", G: "#E8C26A", W: "#F4F8FF", i: "#5E8A4E", B: "#3A2620", b: "#6A4634", M: "#B8665C", N: "#1E2433", n: "#3D5280" };
  /* Optionale hochaufgelöste Boss-Bilder (falls vorhanden): assets/brand-happy.png usw. Fehlen sie, wird das Pixel-Porträt gezeichnet. */
  const BOSS_HI = {};
  const BOSS_HI_FILES = ["happy", "angry", "surprised", "sad"];   /* assets/brand-<ausdruck>.png: Herr Brand als Cyber-Herkules (KI-Bild aus seinem Foto, mit seiner Erlaubnis) */
  try { for (const f of BOSS_HI_FILES) { const im = new Image(); im.onerror = () => { delete BOSS_HI[f]; }; im.src = `assets/brand-${f}.png?v=1`; BOSS_HI[f] = im; } } catch { /* ignorieren */ }
  /* Startbild: zwei KI-Bilder (Herr Brand als Cyber-Herkules gegen das Cyberpferd), wechseln im Takt */
  const DUELL = ["a", "b"].map((k) => { const im = new Image(); try { im.src = `assets/duell-${k}.jpg?v=2`; } catch { /* ignorieren */ } return im; });
  const BRAND_PORTRAIT = new Image();
  try { BRAND_PORTRAIT.src = "assets/brand-portrait.jpg?v=1"; } catch { /* ignorieren */ }
  const GLYPH = {};
  for (const k in F57) GLYPH[k] = F57[k].split(" ").map((r) => [...r].map(Number));
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  function html() {
    return `<section class="game" aria-label="Spiel Hürdenritt">
      <div class="game-hud" aria-live="off"><span class="g-hearts" id="gHearts" aria-label="Leben"></span><span class="g-score">Punkte <b id="gScore">0</b></span><span class="g-best">Rekord <b id="gBest">0</b></span></div>
      <canvas id="gCanvas" class="game-canvas" width="${W * S}" height="${H * S}" role="img" aria-label="Pixel-Pferd, das über Hürden springt. Knöpfe unter dem Bild oder direkt ins Bild tippen: Rutschen, Boost und Springen."></canvas>
      <div class="game-pad" id="gPad" role="group" aria-label="Steuerung">
        <button type="button" class="gpad-btn duck" id="gBtnSlide" aria-label="Rutschen oder Sturzflug">↓ <span>Rutschen</span></button>
        <button type="button" class="gpad-btn boost" id="gBtnBoost" aria-label="Boost aktivieren (schneller, 2x Punkte)" disabled><i class="gb-fill" id="gBoostFill"></i><span id="gBoostTxt">⚡ Boost</span></button>
        <button type="button" class="gpad-btn jump" id="gBtnJump" aria-label="Springen">↑ <span>Springen</span></button>
      </div>
      <p class="game-hint" id="gHint">↑ Springen · ↓ Rutschen / Stampfen · ⚡ Boost = 2× Punkte</p>
      <div class="game-colors" role="group" aria-label="Pferde-Auswahl">${SKINS.map((sk) => `<button type="button" class="gc${sk.special ? " sp" : ""}" data-c="${sk.id}" aria-label="${sk.name}" title="${sk.name}"><i></i>${sk.badge ? `<em>${sk.badge}</em>` : ""}</button>`).join("")}</div>
    </section>`;
  }

  function mount(root, seed, opts) {
    const cv = root.querySelector("#gCanvas");
    if (!cv) return () => {};
    opts = opts || {};
    const ctx = cv.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    const el = (id) => root.querySelector(id);
    const elScore = el("#gScore"), elBest = el("#gBest"), elHearts = el("#gHearts"), elHint = el("#gHint");
    const btnSlide = el("#gBtnSlide"), btnBoost = el("#gBtnBoost"), btnJump = el("#gBtnJump");
    const boostFill = el("#gBoostFill"), boostTxt = el("#gBoostTxt");

    let best = Number(lsGet(BEST_KEY)) || 0;
    elBest.textContent = best;

    /* Pferde-Skin (gemerkt; Spezial-Skins schalten sich lokal über Rekord frei) */
    const isUnlocked = (sk) => best >= sk.unlock;
    let horseIdx = Number(lsGet(HORSE_KEY));
    const savedSkin = SKINS.find((s) => s.id === horseIdx);
    if (!savedSkin || !isUnlocked(savedSkin)) horseIdx = SKINS[(seed || 0) % 5].id;
    let hs = horseSprites(horseIdx);

    const markColors = () => root.querySelectorAll(".gc").forEach((b) => {
      const sk = skinById(Number(b.dataset.c));
      const open = isUnlocked(sk);
      b.classList.toggle("on", sk.id === horseIdx);
      b.classList.toggle("locked", !open);
      b.setAttribute("aria-pressed", sk.id === horseIdx ? "true" : "false");
      b.setAttribute("title", open ? sk.name : `${sk.name} (ab ${sk.unlock} Punkte)`);
      b.setAttribute("aria-label", open ? `Pferd ${sk.name}` : `${sk.name} gesperrt, ab ${sk.unlock} Punkte`);
      b.firstElementChild.style.background = skinSwatch(sk);
    });
    root.querySelectorAll(".gc").forEach((b) => {
      b.onclick = () => {
        const sk = skinById(Number(b.dataset.c));
        if (!isUnlocked(sk)) {
          elHint.textContent = `🔒 ${sk.name} wird ab ${sk.unlock} Punkten freigeschaltet (dein Rekord: ${best}).`;
          return;
        }
        horseIdx = sk.id; lsSet(HORSE_KEY, horseIdx); hs = horseSprites(horseIdx); markColors();
      };
    });
    markColors();

    /* Zustand */
    let mode = "ready";            /* ready | run | over */
    let t = 0, last = 0, raf = 0, alive = true, rt = 0, speed = SPEED0, dist = 0, distPts = 0, bonusPts = 0;
    let nextAt = 150, hearts = 3, coins = 0, score = 0, level = 1, bannerT = 0, bannerTxt = "", bannerCol = "#FFD84D";
    let world = 0, skyA = WORLDS[0].a, skyB = WORLDS[0].b, portal = 0, sc = 0;
    let hy = 0, vy = 0, onGround = true, holding = false, holdT = 0, invuln = 0, hitstop = 0;
    let buffer = 0, slideBuf = 0, shake = 0, newBest = false, overT = 0, heartAt = 22;
    let hyPrev = 0, riding = null, falling = false, coyote = 0, hxo = 0, landT = 0, stomps = 0;
    let slideT = 0, slideHeld = false, slamming = false, lvl = 1, goalAt = BLEN, goalOut = false;
    let airJumped = false, puAt = 11, rushT = 0, rushAt = 46, rushSpawn = 0;
    let boost = 25, boosting = false, boostUiT = 0;
    let combo = 0, comboT = 0, maxCombo = 0;
    let fx = { magnet: 0, star: 0, dbl: 0 }, shield = false, missions = [], cnt = {}, hintT = 0, zoneT = 0;
    let things = [], dust = [], pops = [], conf = [], birds = [], meteors = [], embers = [];
    let portalSeq = 1, warpFx = null;
    /* Vertikales Space-Invaders-Level (Welt „GALAXIS“ / Space-Pferd) */
    let boss = null, bossLvlDone = 0;          /* Zwischenboss „Herr Brand“ */
    let inSpace = false, spX = W / 2, spVx = 0, spFireT = 0, spManualCd = 0, spFlash = 0;
    let spShots = [], spEshots = [], spAliens = [], spDrops = [], spUfo = null, spGate = null;
    let spDir = 1, spWave = 0, spUfoT = 6, spShootT = 1.1, spWaveDelay = 0, spScroll = 0;
    let spDragPid = null, spDragX = null;
    const clouds = Array.from({ length: 5 }, (_, i) => ({ x: i * 55 + rnd(0, 20), y: rnd(10, 42), w: rnd(22, 38) }));
    const stars = Array.from({ length: 42 }, () => ({ x: rnd(0, W), y: rnd(2, 96), s: Math.random() < .22 ? 2 : 1, ph: rnd(0, 6) }));
    const spStars = Array.from({ length: 48 }, () => ({ x: rnd(0, W), y: rnd(0, H), s: Math.random() < .25 ? 2 : 1, v: rnd(30, 95), ph: rnd(0, 6) }));
    let groundOff = 0;

    /* Echtes Multitouch: getrennte Pointer-IDs für Springen/Rutschen bzw. Links/Rechts im Space-Level */
    const jumpPids = new Set(), slidePids = new Set(), leftPids = new Set(), rightPids = new Set();
    const isJumpDown = () => jumpPids.size > 0 || keyJump;
    const isSlideDown = () => slidePids.size > 0 || keySlide;
    const isLeftDown = () => leftPids.size > 0 || keyLeft;
    const isRightDown = () => rightPids.size > 0 || keyRight;
    let keyJump = false, keySlide = false, keyLeft = false, keyRight = false;

    const syncPadMode = () => {
      if (btnSlide) {
        btnSlide.innerHTML = inSpace ? "◀ <span>Links</span>" : "↓ <span>Rutschen</span>";
        btnSlide.setAttribute("aria-label", inSpace ? "Nach links fliegen" : "Rutschen oder Sturzflug");
      }
      if (btnJump) {
        btnJump.innerHTML = inSpace ? "▶ <span>Rechts</span>" : "↑ <span>Springen</span>";
        btnJump.setAttribute("aria-label", inSpace ? "Nach rechts fliegen" : "Springen");
      }
    };

    const drawHearts = () => { elHearts.textContent = "♥".repeat(Math.max(0, hearts)) + "♡".repeat(Math.max(0, 3 - hearts)); };
    const setScore = () => { elScore.textContent = score; };
    const showBanner = (txt, dur = 1.6, col = "#FFD84D") => { bannerTxt = txt; bannerT = dur; bannerCol = col; };
    const addDust = (x, y, vx, vy, l, c) => { if (dust.length < 90) dust.push({ x, y, vx, vy, l, c }); };
    const burst = (x, y, n, cols, sp = 42) => {
      for (let i = 0; i < n; i++) {
        const a = rnd(0, Math.PI * 2), v = rnd(sp * .35, sp);
        addDust(x, y, Math.cos(a) * v, Math.sin(a) * v - 10, rnd(.28, .55), cols[i % cols.length]);
      }
    };

    const paintBoostUI = () => {
      if (!btnBoost) return;
      const pct = Math.round(Math.max(0, Math.min(100, boost)));
      if (boostFill) boostFill.style.width = pct + "%";
      const ready = mode === "run" && (boosting || boost >= 35);
      btnBoost.disabled = !ready;
      btnBoost.classList.toggle("ready", mode === "run" && !boosting && boost >= 35);
      btnBoost.classList.toggle("active", boosting);
      if (boostTxt) boostTxt.textContent = boosting ? "⚡ 2× AN!" : boost >= 35 ? "⚡ BOOST!" : `⚡ ${pct}%`;
    };

    const addBoost = (v) => { if (!boosting) boost = Math.min(100, boost + v); };
    const toggleBoost = () => {
      if (mode !== "run") { startJump(); return; }
      if (boosting) { boosting = false; paintBoostUI(); return; }
      if (boost < 35) return;
      boosting = true; bump("boost");
      showBanner(inSpace ? "⚡ 3× LASER + 2× PUNKTE" : "⚡ BOOST 2× PUNKTE", 1.3, "#FF85B3");
      burst(inSpace ? spX : HORSE_X + 12, inSpace ? H - 24 : GROUND - 12 + hy, 12, ["#FFD84D", "#FF6EC7", "#FFFFFF"], 65);
      if (navigator.vibrate) { try { navigator.vibrate(15); } catch { /* ignorieren */ } }
      paintBoostUI();
    };

    /* Missionen: drei pro Runde, jede +100 */
    const MISSIONS = [
      { k: "coins", n: 25, t: "25 Münzen", i: "●" },
      { k: "stomps", n: 3, t: "3× Gegner/Kiste", i: "▼" },
      { k: "bars", n: 3, t: "3× unter Balken", i: "↓" },
      { k: "lvl", n: 3, t: "Level 3 erreichen", i: "⚑" },
      { k: "pu", n: 2, t: "2 Power-ups", i: "★" },
      { k: "spring", n: 2, t: "2 Sprungfedern", i: "↑" },
      { k: "boost", n: 2, t: "2× Boost nutzen", i: "⚡" },
      { k: "ring", n: 2, t: "2 Boost-Ringe", i: "◎" }
    ];
    function pickMissions() {
      const pool = MISSIONS.slice(), out = [], used = new Set();
      while (out.length < 3 && pool.length) {
        const m = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
        if (used.has(m.k)) continue;
        used.add(m.k); out.push({ ...m, done: false });
      }
      return out;
    }
    const hintMissions = () => {
      if (inSpace && mode === "run") {
        elHint.textContent = "🚀 SPACE-PFERD: ◀/▶ oder ziehen zum Steuern · Auto-Laser · ⚡ = 3-fach-Laser (2× Punkte)";
        return;
      }
      elHint.textContent = "Missionen: " + missions.map((m) => `${m.done ? "✓" : m.i} ${m.t}${m.done ? "" : ` (${Math.min(cnt[m.k] || 0, m.n)}/${m.n})`}`).join(" · ");
    };
    const bump = (k, v) => {
      cnt[k] = v === undefined ? (cnt[k] || 0) + 1 : v;
      for (const m of missions) if (!m.done && m.k === k && cnt[k] >= m.n) {
        m.done = true; bonusPts += 100; showBanner("MISSION ✓ +100", 1.8, "#5CE0A8");
        pops.push({ x: inSpace ? spX - 10 : HORSE_X + 10, y: inSpace ? H - 48 : GROUND - 50 + hy, l: 1, s: "+100", c: "#5CE0A8" });
      }
      hintT = 0;
    };

    const scoreNow = () => Math.floor(distPts) + bonusPts;
    const addCombo = () => { combo = Math.min(4, combo + 1); comboT = 3.2; if (combo > maxCombo) maxCombo = combo; return combo; };

    /* Space-Invaders-Modus: Welle erzeugen, feuern, betreten & verlassen */
    const spawnSpaceWave = () => {
      spWave++;
      spAliens = [];
      const cols = 6, rows = 3, gapX = 25, gapY = 15, x0 = (W - (cols - 1) * gapX) / 2;
      const types = [
        { ty: "squid", pts: 30, hp: spWave >= 2 ? 2 : 1 },
        { ty: "crab",  pts: 20, hp: 1 },
        { ty: "bug",   pts: 15, hp: 1 }
      ];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          spAliens.push({
            x: x0 + c * gapX - 6, y: -34 + r * gapY, tyY: 24 + r * gapY,
            w: 12, h: 9, ty: types[r].ty, pts: types[r].pts, hp: types[r].hp, maxHp: types[r].hp,
            c, r, flash: 0, ph: (r * 3 + c) * .5
          });
        }
      }
      spDir = 1;
    };

    const fireSpaceShot = (manual) => {
      if (!inSpace || mode !== "run") return;
      if (manual) { if (spManualCd > 0) return; spManualCd = .16; }
      const y = H - 36;
      spFlash = .08;
      if (boosting) {
        spShots.push({ x: spX, y, vx: 0, vy: -275, c: "#FFD84D" });
        spShots.push({ x: spX - 5, y: y + 3, vx: -52, vy: -265, c: "#FF6EC7" });
        spShots.push({ x: spX + 5, y: y + 3, vx: 52, vy: -265, c: "#FF6EC7" });
      } else if (fx.dbl > 0) {
        spShots.push({ x: spX - 5, y: y + 2, vx: 0, vy: -255, c: "#5CE0A8" });
        spShots.push({ x: spX + 5, y: y + 2, vx: 0, vy: -255, c: "#5CE0A8" });
      } else {
        spShots.push({ x: spX, y, vx: 0, vy: -255, c: "#00E5FF" });
      }
    };

    const enterSpace = () => {
      inSpace = true; spX = W / 2; spVx = 0; spFireT = .28; spManualCd = 0; spFlash = 0;
      spShots = []; spEshots = []; spAliens = []; spDrops = []; spUfo = null; spGate = null;
      spWave = 0; spUfoT = 5.5; spShootT = 1.05; spWaveDelay = 0;
      things = []; dust = []; warpFx = null; invuln = Math.max(invuln, 1.15);
      jumpPids.clear(); slidePids.clear(); leftPids.clear(); rightPids.clear(); spDragPid = null; spDragX = null;
      syncPadMode(); spawnSpaceWave(); hintMissions();
      showBanner(`LEVEL ${lvl} · SPACE-PFERD!`, 2.4, "#00E5FF");
    };

    const exitSpace = (ptMult) => {
      inSpace = false;
      lvl++; goalAt = rt + BLEN; goalOut = false; world = (world + 1) % WORLDS.length; portal = .55;
      bonusPts += 50 * ptMult; hearts = Math.min(3, hearts + 1); drawHearts(); addBoost(25); bump("lvl", lvl);
      spShots = []; spEshots = []; spAliens = []; spDrops = []; spUfo = null; spGate = null;
      hy = -26; vy = -45; hyPrev = -26; onGround = false; falling = false; riding = null; slamming = false; airJumped = false;
      invuln = 1.2; nextAt = 95;
      leftPids.clear(); rightPids.clear(); jumpPids.clear(); slidePids.clear(); spDragPid = null; spDragX = null;
      syncPadMode(); hintMissions();
      showBanner(`LEVEL ${lvl} · ${WORLDS[world].name}`, 2.2, "#5CE0A8");
      for (let i = 0; i < 32; i++) conf.push({ x: rnd(20, W - 20), y: rnd(-20, 10), vx: rnd(-22, 22), vy: rnd(20, 62), c: ["#FFD84D", "#F386A1", "#5CE0A8", "#8EC5FF"][i % 4], l: 1.6 });
    };

    const reset = () => {
      mode = "run"; rt = 0; world = 0; skyA = WORLDS[0].a; skyB = WORLDS[0].b; speed = SPEED0; dist = 0; distPts = 0; bonusPts = 0;
      nextAt = 155; hearts = 3; coins = 0; score = 0; level = 1; hy = 0; vy = 0; onGround = true; invuln = 0; hitstop = 0;
      holding = false; newBest = false; heartAt = 22; things = []; pops = []; conf = []; dust = []; meteors = []; embers = [];
      hyPrev = 0; riding = null; falling = false; coyote = 0; hxo = 0; landT = 0; stomps = 0; buffer = 0; slideBuf = 0;
      slideT = 0; slideHeld = false; slamming = false; lvl = 1; goalAt = BLEN; goalOut = false; airJumped = false;
      puAt = 11; rushT = 0; rushAt = 46; boost = 25; boosting = false; combo = 0; comboT = 0; maxCombo = 0;
      fx = { magnet: 0, star: 0, dbl: 0 }; shield = false; zoneT = 4.5; warpFx = null;
      boss = null; bossLvlDone = 0;
      inSpace = false; spShots = []; spEshots = []; spAliens = []; spDrops = []; spUfo = null; spGate = null;
      spDragPid = null; spDragX = null; leftPids.clear(); rightPids.clear();
      cnt = { coins: 0, stomps: 0, bars: 0, lvl: 1, pu: 0, spring: 0, boost: 0, ring: 0 };
      missions = pickMissions();
      syncPadMode(); setScore(); drawHearts(); hintMissions(); paintBoostUI();
      if (t < rushPend) { rushPend = -1; startRush(); }
    };

    const jumpNow = () => {
      const boostSp = boosting ? speed * 1.25 : speed;
      vy = JUMP - Math.max(0, boostSp - SPEED0) * .22;          /* Schwung: schneller = weiter */
      onGround = false; riding = null; falling = false; slamming = false;
      holding = isJumpDown(); holdT = 0; coyote = 0; buffer = 0; slideT = 0;
      for (let i = 0; i < 5; i++) addDust(HORSE_X + 8, GROUND + hy, rnd(-34, -8), rnd(-24, -6), .38);
    };
    const startJump = () => {
      if (mode === "ready" || mode === "over") { if (mode === "over" && overT < .45) return; reset(); return; }
      if (inSpace) { fireSpaceShot(true); return; }
      slideT = 0; slideBuf = 0;
      if (onGround || coyote > 0 || (falling && hy < 10)) { jumpNow(); airJumped = false; }
      else if (fx.dbl > 0 && !airJumped && !falling) {
        airJumped = true; slamming = false; vy = JUMP * .94; holding = isJumpDown(); holdT = 0;
        burst(HORSE_X + 16 + hxo, GROUND + hy, 7, ["#5CE0A8", "#FFFFFF"], 38);
      } else buffer = .15;
    };
    const releaseJump = () => {
      holding = false;
      /* Knackiger Jump-Cut: kurzes Tippen = kontrollierter flacher Sprung */
      if (mode === "run" && !inSpace && !onGround && vy < -105) vy = Math.max(vy * .56, -110);
    };
    /* Rutschen am Boden (unter Balken durch), in der Luft: Sturzflug-Stampfer! */
    const startSlide = () => {
      if (mode !== "run") { startJump(); return; }
      if (inSpace) return;
      slideHeld = true; buffer = 0;
      if (onGround) {
        slideT = Math.max(slideT, .52);
        for (let i = 0; i < 4; i++) addDust(HORSE_X + 20, GROUND + hy, rnd(-54, -20), rnd(-14, -2), .3);
      } else if (!falling) {
        vy = Math.max(vy, 365); holding = false; slamming = true; slideBuf = .16;
      }
    };
    const releaseSlide = () => { slideHeld = false; };

    /* Hindernisse, Portale, Boost-Ringe und Münzen: Abstand wächst sauber mit effektivem Tempo */
    const hurdle = (x) => things.push({ k: "hurdle", x, w: 14, h: 15 });
    const arc = (x, n, hi) => { for (let i = 0; i < n; i++) things.push({ k: "coin", x: x + i * 7, y: GROUND - hi - (i > 0 && i < n - 1 ? 6 : 0), got: false }); };
    const row = (x, n, y) => { for (let i = 0; i < n; i++) things.push({ k: "coin", x: x + i * 9, y, got: false }); };
    /* ── Zwischenboss „Herr Brand“: in jedem zweiten Level vor der Zielflagge. Wirft Hefte (drüberspringen oder drunter durchrutschen),
       stürzt dann herab: 3× auf den Kopf springen. Gesichter: happy, angry, surprised, sad. ── */
    const BW = 48, BH = 72;   /* Boss-Größe in Spielpixeln (Bild 2:3) */
    const startBoss = () => {
      const hpMax = 3 + Math.min(2, Math.floor((lvl - 2) / 2));      /* Level 2: 3 Leben, Level 4: 4, ab Level 6: 5 */
      boss = { x: W + 30, y: 18, hp: hpMax, hpMax, sc: 1, dir: -1, legs: 0, st: "enter", tt: 0, face: "happy", faceT: 0, inv: 0, throwT: 1.3, throws: 0, low: true };
      things = things.filter((o) => o.k === "coin" || o.k === "heart" || o.k === "pu" || o.x > W + 4);
      showBanner("ZWISCHENBOSS: HERR BRAND", 2.4, "#FF6EC7");
    };
    const bossFace = (f, d) => { boss.face = f; boss.faceT = d; };
    function updateBoss(dt) {
      const b = boss; b.tt += dt; b.inv = Math.max(0, b.inv - dt);
      if (b.faceT > 0) { b.faceT -= dt; if (b.faceT <= 0 && b.st !== "dead") b.face = "happy"; }
      const rage = b.hp <= Math.ceil(b.hpMax / 2), dif = Math.max(0, lvl / 2 - 1);   /* Schwierigkeit steigt mit dem Level: Level 2 = 0, 4 = 1, 6 = 2 … */
      const small = b.st === "land" || b.st === "walk" || b.st === "flee";
      b.sc += ((small ? .5 : 1) - b.sc) * Math.min(1, dt * 5);                 /* am Boden läuft er klein herum: leicht draufzuspringen */
      const floorY = () => GROUND + 2 - BH * b.sc;
      const to = (tx, ty, k) => { b.x += (tx - b.x) * Math.min(1, dt * k); b.y += (ty - b.y) * Math.min(1, dt * k); };
      if (b.st === "enter") { to(W - 58, 6, 2.4); if (b.tt > 1.6) { b.st = "hover"; b.tt = 0; } }
      else if (b.st === "hover") {
        to(W - 58, 4 + Math.sin(t * 2.2) * 5, 4);
        b.throwT -= dt;
        if (b.throwT <= 0) {
          b.throws++; bossFace("angry", .7);
          b.low = Math.random() < .5 ? !b.low : b.low;                            /* nicht immer abwechselnd: mitdenken! */
          const fire = (low, d) => things.push({ k: "heft", x: b.x + 2 + (d || 0) * 70, y: low ? GROUND - 9 : GROUND - 31, w: 11, h: 8, v: 50 + lvl * 3 + (rage ? 10 : 0) });
          fire(b.low);
          if (dif >= 2 && b.throws % 2 === 0) fire(!b.low, 1);                    /* ab Level 6: Doppelwurf unten + oben */
          b.throwT = Math.max(.65, 1.5 - lvl * .09) * (rage ? .85 : 1);
          if (b.throws >= 2 + Math.min(3, Math.floor(dif))) { b.st = "land"; b.tt = 0; b.throwT = 1.2; }
        }
      } else if (b.st === "land") {                                              /* Phase 2: Boss springt hinunter auf den Boden */
        to(W - 58, floorY(), 5);
        if (b.tt > .8) { b.st = "walk"; b.tt = 0; b.dir = -1; b.legs = 0; bossFace("happy", 1.2); }
      } else if (b.st === "walk") {                                              /* läuft zum Pferd und zurück: einfach draufspringen! */
        b.y = floorY() - Math.abs(Math.sin(t * 9)) * 2;
        b.x += b.dir * Math.min(70, 30 + dif * 6 + (rage ? 10 : 0)) * dt;
        if (dif >= 2 && b.dir < 0) { b.throwT -= dt; if (b.throwT <= 0 && b.x > HORSE_X + 60) { things.push({ k: "heft", x: b.x + 2, y: GROUND - 9, w: 11, h: 8, v: 50 + lvl * 3 }); b.throwT = Math.max(1.3, 2.6 - dif * .2); } }   /* ab Level 6: wirft beim Laufen noch flache Feuerbälle */
        if (b.dir < 0 && b.x <= HORSE_X + 4) { b.dir = 1; b.legs++; }
        if (b.dir > 0 && b.x >= W - 58) { b.x = W - 58; b.dir = -1; b.legs++; }
        if (b.legs >= 3) { b.st = "rise"; b.tt = 0; }
      } else if (b.st === "flee") {                                              /* getroffen: rennt weg und kommt wieder hoch */
        b.y = floorY(); b.x += 95 * dt;
        if (b.x >= W - 58) { b.x = W - 58; b.st = "rise"; b.tt = 0; }
      } else if (b.st === "rise") { to(W - 58, 6, 3); if (b.tt > 1.1) { b.st = "hover"; b.tt = 0; b.throwT = 1; b.throws = 0; } }
      else if (b.st === "dead") { b.y += 90 * dt * Math.min(3, b.tt * 2); b.x += 30 * dt; if (b.tt > 1.6) { boss = null; nextAt = 40; } }
    }
    function hitBoss(gainMult) {
      const b = boss; b.hp--; b.inv = 1.1; hitstop = .06; shake = .16;
      burst(b.x + BW / 2, b.y + 6, 14, ["#FF6EC7", "#FFD84D", "#FFFFFF"], 60);
      if (b.hp <= 0) {
        b.st = "dead"; b.tt = 0; bossFace("sad", 99); bossLvlDone = lvl;
        const gain = 200 * gainMult; bonusPts += gain; addBoost(40); stomps++; bump("stomps", stomps);
        pops.push({ x: b.x, y: b.y - 6, l: 1.2, s: `+${gain}`, c: "#FFD84D" });
        showBanner("HERR BRAND BESIEGT", 2.2, "#5CE0A8");
        for (let i = 0; i < 40; i++) conf.push({ x: rnd(20, W - 20), y: rnd(-20, 10), vx: rnd(-22, 22), vy: rnd(20, 62), c: ["#FFD84D", "#F386A1", "#5CE0A8", "#8EC5FF"][i % 4], l: 1.8 });
        things = things.filter((o) => o.k !== "heft");
      } else {
        bossFace("surprised", .9); b.st = b.st === "walk" ? "flee" : "rise"; b.tt = 0;
        const gain = 50 * gainMult; bonusPts += gain; pops.push({ x: b.x, y: b.y - 6, l: .9, s: `+${gain}`, c: "#FFD84D" });
      }
    }

    const spawn = () => {
      const x = W + 22;
      const effSp = boosting ? speed * 1.42 : speed;
      if (boss) { nextAt = 60; return; }
      if (rt >= goalAt && !goalOut && lvl % 2 === 0 && bossLvlDone !== lvl) { startBoss(); nextAt = 60; return; }
      if (rt >= goalAt && !goalOut) { things.push({ k: "goal", x: x + 32, w: 10 }); goalOut = true; nextAt = 155; return; }
      if (rushT > 0) { nextAt = 38; return; }
      /* Portal-Labor (Welt 2): häufige Blau→Orange Teleport-Portale! */
      if (WORLDS[world].portalWorld && Math.random() < .58) {
        const pid = portalSeq++;
        const modeP = Math.floor(Math.random() * 3);
        let w = 136;
        if (modeP === 0) {
          /* Boden → Himmel: Blaues Portal unten, Barriere dazwischen, Oranges Portal hoch oben über Plattform */
          things.push({ k: "pIn", pid, x, y: GROUND - 16, w: 12, h: 26, used: false });
          things.push({ k: "crate", x: x + 28, w: 16, h: 21 });
          things.push({ k: "pOut", pid, x: x + 70, y: GROUND - 66, w: 12, h: 26, vy: -70 });
          things.push({ k: "plat", x: x + 84, w: 62, lv: 34 });
          row(x + 86, 5, GROUND - 50);
          w = 148;
        } else if (modeP === 1) {
          /* Sprung-Portal: Blaues Portal in der Luft, überspringt Hindernis-Block, Oranges Portal sicher dahinter */
          row(x - 16, 2, GROUND - 44);
          things.push({ k: "pIn", pid, x: x + 4, y: GROUND - 50, w: 12, h: 26, used: false });
          hurdle(x + 26); things.push({ k: "crate", x: x + 50, w: 16, h: 21 });
          things.push({ k: "pOut", pid, x: x + 82, y: GROUND - 20, w: 12, h: 26, vy: -35 });
          things.push({ k: "ring", x: x + 104, y: GROUND - 40, got: false });
          w = 130;
        } else {
          /* Abgrund-Warp: Blaues Portal vor breiter Grube, Oranges Portal sicher auf der anderen Seite */
          things.push({ k: "pIn", pid, x, y: GROUND - 20, w: 12, h: 26, used: false });
          things.push({ k: "pit", x: x + 20, w: 54, filled: false });
          things.push({ k: "pOut", pid, x: x + 84, y: GROUND - 44, w: 12, h: 26, vy: -80 });
          arc(x + 96, 4, 46);
          w = 128;
        }
        if (rt > heartAt && hearts < 3) { things.push({ k: "heart", x: x + w + 26, y: GROUND - 30, got: false }); heartAt = rt + 24; }
        else if (rt > puAt) { const ty = ["magnet", "shield", "star", "dbl"][Math.floor(Math.random() * 4)]; things.push({ k: "pu", ty, x: x + w + 28, y: GROUND - 34, got: false }); puAt = rt + rnd(13, 18); }
        nextAt = w + rnd(62, 96) + effSp * .48;
        return;
      }
      const kinds = ["hurdle", "bush", "coins"];
      if (rt > 4) kinds.push("plat", "ring");
      if (rt > 6) kinds.push("pit", "spring");
      if (rt > 9) kinds.push("walker", "crate");
      if (rt > 12) kinds.push("bar");
      if (lvl >= 2) kinds.push("crate", "stairs", "fence", "spiker", "barrel", "mover", "bar", "ring");
      if (lvl >= 3) kinds.push("bridge", "flyer", "frog", "diver", "frog");
      if (lvl >= 4 && speed > 105) kinds.push("double", "diver");
      const k = kinds[Math.floor(Math.random() * kinds.length)];
      let w = 18;
      if (k === "hurdle") { hurdle(x); arc(x + 1, 3, 32); w = 14; }
      else if (k === "bush") { things.push({ k: "bush", x, w: 18, h: 12 }); arc(x + 3, 3, 30); }
      else if (k === "crate") { things.push({ k: "crate", x, w: 16, h: 21 }); arc(x + 2, 3, 42); w = 16; }
      else if (k === "fence") { things.push({ k: "fence", x, w: 34, h: 15 }); arc(x + 8, 4, 36); w = 34; }
      else if (k === "double") { const gap = 36 + effSp * .45; hurdle(x); hurdle(x + 14 + gap); arc(x + 8, 5, 38); w = 28 + gap; }
      else if (k === "plat") { things.push({ k: "plat", x, w: 56, lv: 28 }); row(x + 8, 4, GROUND - 28 - 13); w = 56; }
      else if (k === "mover") { things.push({ k: "plat", x, w: 48, lv: 34, lb: 34, mv: 14, ph: Math.random() * 6 }); row(x + 6, 4, GROUND - 62); w = 48; }
      else if (k === "stairs") { things.push({ k: "plat", x, w: 44, lv: 28 }, { k: "plat", x: x + 58, w: 50, lv: 52 }); row(x + 6, 3, GROUND - 28 - 13); row(x + 64, 4, GROUND - 52 - 13); w = 108; }
      else if (k === "pit") { const pw = Math.round(26 + effSp * .1); things.push({ k: "pit", x, w: pw, filled: false }); row(x + pw / 2 - 18, 5, GROUND - 36); w = pw; }
      else if (k === "bridge") { things.push({ k: "pit", x, w: 88, filled: false }, { k: "plat", x: x + 30, w: 30, lv: 28 }); row(x + 30, 3, GROUND - 28 - 13); w = 88; }
      else if (k === "walker") { things.push({ k: "walker", x, w: 14, h: 12, v: 26, ph: Math.random() * 6 }); arc(x - 4, 3, 36); w = 14; }
      else if (k === "spiker") { things.push({ k: "spiker", x, w: 14, h: 11, v: 8, ph: Math.random() * 6 }); arc(x - 4, 3, 34); w = 14; }
      else if (k === "flyer") { things.push({ k: "flyer", x, w: 14, h: 10, lift: 34, v: 14, ph: Math.random() * 6 }); row(x - 6, 4, GROUND - 9); w = 14; }
      else if (k === "frog") { things.push({ k: "frog", x, w: 14, h: 11, v: 12, ph: Math.random() * 1.1 }); arc(x - 2, 3, 46); w = 14; }
      else if (k === "barrel") { things.push({ k: "barrel", x: x + 30, w: 12, h: 12, v: 58, ph: 0 }); arc(x + 20, 3, 32); w = 40; }
      else if (k === "diver") { things.push({ k: "diver", x, w: 14, h: 10, lift: 62, v: 18, ph: Math.random() * 6 }); w = 14; }
      else if (k === "bar") { things.push({ k: "bar", x, w: 26 }); row(x + 2, 3, GROUND - 8); w = 26; }
      else if (k === "spring") { things.push({ k: "spring", x, w: 12 }); arc(x + 18, 5, 92); w = 40; }
      else if (k === "ring") { things.push({ k: "ring", x: x + 8, y: GROUND - 46, got: false }); row(x + 28, 3, GROUND - 42); w = 48; }
      else { const hi = Math.random() < .5 ? 34 : 12; row(x, 5, GROUND - hi); w = 45; }
      if (rt > heartAt && hearts < 3) { things.push({ k: "heart", x: x + w + 30, y: GROUND - 30, got: false }); heartAt = rt + 24; }
      else if (rt > puAt) { const ty = ["magnet", "shield", "star", "dbl"][Math.floor(Math.random() * 4)]; things.push({ k: "pu", ty, x: x + w + 34, y: GROUND - 34, got: false }); puAt = rt + rnd(13, 18); }
      nextAt = w + rnd(72, 114) + effSp * .54;
    };

    /* Goldrausch: Münzregen für 7 Sekunden (zufällig oder von der Lehrkraft für alle) */
    let rushPend = -1;
    const startRush = () => {
      if (mode !== "run") { rushPend = t + 8; elHint.textContent = "Goldrausch! Schnell aufs Spiel tippen und Münzen sammeln."; return; }
      rushT = 7; rushSpawn = 0; showBanner("GOLDRAUSCH", 2, "#FFD84D");
      if (inSpace) spEshots = [];
      else things = things.filter((o) => o.k === "coin" || o.k === "heart" || o.k === "pu" || o.k === "goal" || o.k === "ring" || o.k === "pIn" || o.k === "pOut" || o.x > W + 4);
    };

    const finish = () => {
      mode = "over"; overT = 0; boosting = false; paintBoostUI();
      if (inSpace) { inSpace = false; syncPadMode(); }
      const prevBest = best;
      if (score > best) {
        best = score; lsSet(BEST_KEY, best); elBest.textContent = best; newBest = true;
        for (let i = 0; i < 48; i++) conf.push({ x: rnd(0, W), y: rnd(-30, 0), vx: rnd(-20, 20), vy: rnd(22, 72), c: ["#FFD84D", "#F386A1", "#5CE0A8", "#8EC5FF", "#fff"][i % 5], l: 2.3 });
      }
      const newlyUnlocked = SKINS.filter((s) => s.unlock > 0 && prevBest < s.unlock && best >= s.unlock);
      markColors();
      if (newlyUnlocked.length) elHint.textContent = `🎉 Neu freigeschaltet: ${newlyUnlocked.map((s) => `${s.badge} ${s.name}`).join(", ")}! Unten auswählen.`;
      else elHint.textContent = newBest ? `Neuer Rekord: ${score} Punkte! Tippe für noch eine Runde.` : `${score} Punkte. Tippe für noch eine Runde.`;
      if (opts.onScore && score > 0) { try { opts.onScore(score); } catch { /* ignorieren */ } }
    };

    const onPlat = (p) => p.x < HORSE_X + hxo + 28 && p.x + p.w > HORSE_X + hxo + 12;
    const pitUnder = () => { const cx = HORSE_X + 20; for (const o of things) if (o.k === "pit" && !o.filled && cx > o.x + 3 && cx < o.x + o.w - 3) return o; return null; };
    const platUnder = () => { for (const o of things) if (o.k === "plat" && onPlat(o) && hyPrev <= -o.lv + 2 && hy >= -o.lv) return o; return null; };
    const ENEMY = new Set(["walker", "spiker", "flyer", "frog", "barrel", "diver"]);
    const STOMP = new Set(["walker", "flyer", "frog", "diver"]);
    const frogUp = (o) => { const ph = ((t + o.ph) % 1.1) / 1.1; return ph < .45 ? Math.sin((ph / .45) * Math.PI) * 30 : 0; };
    const diveLift = (o) => { const d = o.x - (HORSE_X + 20); const k = d > 0 ? Math.max(0, Math.min(1, (120 - d) / 70)) : Math.max(0, 1 + d / 50); return o.lift - 52 * k; };
    const eb = (o) => o.k === "flyer" ? GROUND - o.lift - Math.round(Math.sin(t * 4 + o.ph) * 3)
      : o.k === "frog" ? GROUND - Math.round(frogUp(o)) : o.k === "diver" ? GROUND - Math.round(diveLift(o)) : GROUND;

    /* Update für das vertikale Space-Invaders-Level (Space-Pferd) */
    function updateSpace(dt) {
      const ptMult = boosting ? 2 : 1;
      rt += dt;
      spScroll += (boosting ? 115 : 65) * dt;
      distPts += (speed * dt * ptMult) / 12;
      if (boosting) {
        boost -= 24 * dt;
        if (boost <= 0) { boost = 0; boosting = false; }
      } else addBoost(3.8 * dt);
      boostUiT -= dt; if (boostUiT <= 0) { boostUiT = .1; paintBoostUI(); }
      if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
      for (const k in fx) fx[k] = Math.max(0, fx[k] - dt);
      invuln = Math.max(0, invuln - dt); shake = Math.max(0, shake - dt); bannerT = Math.max(0, bannerT - dt);
      spManualCd = Math.max(0, spManualCd - dt); spFlash = Math.max(0, spFlash - dt);
      portal = Math.max(0, portal - dt);
      hintT -= dt; if (hintT <= 0) { hintT = .5; hintMissions(); }

      /* Sterne vertikal scrollen */
      const starMult = boosting ? 2.1 : 1;
      for (const st of spStars) { st.y += st.v * starMult * dt; if (st.y > H + 2) { st.y = -2; st.x = rnd(0, W); } }

      /* Steuerung: Links/Rechts-Knöpfe, Tastatur oder Finger-Ziehen auf dem Spielfeld */
      const moveSp = boosting ? 195 : 158;
      let vx = ((isRightDown() ? 1 : 0) - (isLeftDown() ? 1 : 0)) * moveSp;
      if (vx === 0 && spDragX != null) {
        const diff = spDragX - spX;
        if (Math.abs(diff) > 2) vx = Math.max(-240, Math.min(240, diff * 11));
      }
      spVx = vx;
      spX = Math.max(16, Math.min(W - 16, spX + vx * dt));

      /* Triebwerks-Funken */
      if (Math.random() < dt * (boosting ? 34 : 20)) {
        addDust(spX + rnd(-6, 6), H - 10, rnd(-14, 14), rnd(35, 75), .22, boosting ? "#FF6EC7" : Math.random() < .5 ? "#00E5FF" : "#FFD84D");
      }

      /* Auto-Laser */
      spFireT -= dt;
      if (spFireT <= 0 && !spGate) {
        spFireT = boosting ? .16 : .27;
        fireSpaceShot(false);
      }

      /* Goldrausch im Weltraum: Münzregen von oben */
      if (rushT > 0) {
        rushT -= dt; rushSpawn -= dt;
        if (rushSpawn <= 0) {
          rushSpawn = .18;
          spDrops.push({ k: "coin", x: rnd(18, W - 18), y: -6, vy: rnd(56, 76) });
        }
      }

      /* Level-Ende: Warp-Tor erscheint oben und zieht das Space-Pferd ins nächste Level */
      if (rt >= goalAt && !spGate) {
        spGate = { x: W / 2, y: -18, t: 0 };
        spEshots = [];
        showBanner("WARP-TOR VORAUS!", 1.8, "#5CE0A8");
      }
      if (spGate) {
        spGate.y = Math.min(34, spGate.y + 42 * dt);
        spGate.t += dt;
        spAliens.forEach((a) => { a.y -= 55 * dt; });
        spAliens = spAliens.filter((a) => a.y > -20);
        if (spGate.t > 2.2) { exitSpace(ptMult); return; }
      }

      /* Alien-Formation: klassisches Space-Invaders-Marschieren */
      if (!spGate) {
        if (!spAliens.length) {
          if (spWaveDelay <= 0) {
            bonusPts += 75 * ptMult; addBoost(18);
            showBanner(`WELLE ${spWave} CLEAR! +${75 * ptMult}`, 1.4, "#FFD84D");
            for (let i = 0; i < 20; i++) conf.push({ x: rnd(20, W - 20), y: rnd(10, 40), vx: rnd(-35, 35), vy: rnd(15, 55), c: ["#00E5FF", "#FFD84D", "#FF6EC7", "#5CE0A8"][i % 4], l: 1.2 });
            spWaveDelay = .75;
          } else {
            spWaveDelay -= dt;
            if (spWaveDelay <= 0) spawnSpaceWave();
          }
        } else {
          const march = (26 + spWave * 5 + Math.min(24, (18 - spAliens.length) * 1.4)) * dt;
          let hitEdge = false;
          for (const a of spAliens) {
            if (a.y < a.tyY) a.y = Math.min(a.tyY, a.y + 72 * dt);
            a.x += spDir * march;
            a.flash = Math.max(0, a.flash - dt);
            if (a.x < 10 || a.x + a.w > W - 10) hitEdge = true;
          }
          if (hitEdge) {
            spDir *= -1;
            for (const a of spAliens) { a.x += spDir * 3; a.y += 4.5; a.tyY += 4.5; }
          }
          /* Zufälliges Alien in der untersten Reihe schießt nach unten */
          spShootT -= dt;
          if (spShootT <= 0 && rushT <= 0) {
            spShootT = Math.max(.48, 1.05 - spWave * .08) * rnd(.8, 1.25);
            const cols = new Map();
            for (const a of spAliens) if (!cols.has(a.c) || a.y > cols.get(a.c).y) cols.set(a.c, a);
            const shooters = [...cols.values()];
            if (shooters.length) {
              const s = shooters[Math.floor(Math.random() * shooters.length)];
              spEshots.push({ x: s.x + s.w / 2, y: s.y + s.h + 1, vy: 82 + spWave * 6 });
            }
          }
        }
        /* Bonus-UFO oben */
        spUfoT -= dt;
        if (!spUfo && spUfoT <= 0) {
          const fromL = Math.random() < .5;
          spUfo = { x: fromL ? -18 : W + 4, y: 12, vx: fromL ? 52 : -52, w: 18, h: 8 };
          spUfoT = rnd(7, 11);
        }
        if (spUfo) {
          spUfo.x += spUfo.vx * dt;
          if (spUfo.x < -26 || spUfo.x > W + 26) spUfo = null;
        }
      }

      /* Spieler-Schüsse & Treffer */
      for (const b of spShots) { b.x += b.vx * dt; b.y += b.vy * dt; }
      for (const b of spShots) {
        if (b.dead) continue;
        if (spUfo && b.x >= spUfo.x - 1 && b.x <= spUfo.x + spUfo.w + 1 && b.y >= spUfo.y && b.y <= spUfo.y + spUfo.h + 2) {
          b.dead = true;
          const cb = addCombo(), gain = Math.round(80 * ptMult * (cb > 1 ? 1 + (cb - 1) * .25 : 1));
          bonusPts += gain; addBoost(25); stomps++; bump("stomps", stomps);
          pops.push({ x: spUfo.x, y: spUfo.y, l: .9, s: `UFO +${gain}`, c: "#FFD84D" });
          burst(spUfo.x + 9, spUfo.y + 4, 14, ["#FF2BD6", "#FFD84D", "#00E5FF", "#FFFFFF"], 64);
          const ty = hearts < 3 && Math.random() < .4 ? "heart" : ["shield", "dbl", "star", "magnet"][Math.floor(Math.random() * 4)];
          spDrops.push({ k: ty === "heart" ? "heart" : "pu", ty, x: spUfo.x + 6, y: spUfo.y + 6, vy: 46 });
          spUfo = null;
          continue;
        }
        for (const a of spAliens) {
          if (a.dead) continue;
          if (b.x >= a.x - 2 && b.x <= a.x + a.w + 2 && b.y >= a.y - 1 && b.y <= a.y + a.h + 2) {
            b.dead = true; a.hp--; a.flash = .09;
            if (a.hp <= 0) {
              a.dead = true; stomps++; const cb = addCombo();
              const gain = Math.round(a.pts * ptMult * (cb > 1 ? 1 + (cb - 1) * .25 : 1));
              bonusPts += gain; addBoost(8); bump("stomps", stomps);
              pops.push({ x: a.x, y: a.y - 4, l: .65, s: cb > 1 ? `+${gain} ×${cb}` : `+${gain}`, c: cb > 1 ? "#5CE0A8" : "#FFD84D" });
              const col = a.ty === "squid" ? "#00E5FF" : a.ty === "crab" ? "#5CE0A8" : "#FF6EC7";
              burst(a.x + 6, a.y + 4, 8, [col, "#FFD84D", "#FFFFFF"], 48);
              if (Math.random() < .26) spDrops.push({ k: "coin", x: a.x + 4, y: a.y + 4, vy: 52 });
              else if (Math.random() < .07) spDrops.push({ k: "pu", ty: ["shield", "dbl", "star", "magnet"][Math.floor(Math.random() * 4)], x: a.x + 2, y: a.y + 4, vy: 44 });
            } else {
              burst(b.x, b.y, 4, ["#FFFFFF", "#00E5FF"], 30);
            }
            break;
          }
        }
      }
      spShots = spShots.filter((b) => !b.dead && b.y > -8 && b.x > -8 && b.x < W + 8);
      spAliens = spAliens.filter((a) => !a.dead);

      /* Treffer auf das Space-Pferd */
      const hyC = H - 24;
      const spaceHurt = () => {
        if (fx.star > 0) return;
        if (shield) {
          shield = false; invuln = .85; shake = .14;
          pops.push({ x: spX - 14, y: hyC - 16, l: .9, s: "SCHILD!", c: "#8EC5FF" });
          burst(spX, hyC, 10, ["#8EC5FF", "#FFFFFF"], 52);
          return;
        }
        hearts--; invuln = 1.2; hitstop = .045; shake = .24; combo = 0; boosting = false;
        drawHearts(); paintBoostUI();
        burst(spX, hyC, 12, ["#FF6B81", "#FFD84D", "#FFFFFF"], 50);
        if (navigator.vibrate) { try { navigator.vibrate(35); } catch { /* ignorieren */ } }
        if (hearts <= 0) { score = scoreNow(); setScore(); finish(); }
      };

      for (const e of spEshots) {
        e.y += e.vy * dt;
        if (mode === "run" && Math.abs(e.x - spX) < 10 && Math.abs(e.y - hyC) < 11) {
          e.dead = true;
          if (invuln <= 0) spaceHurt();
        }
      }
      spEshots = spEshots.filter((e) => !e.dead && e.y < H + 8);

      for (const a of spAliens) {
        if (a.y + a.h >= H - 35 && Math.abs(a.x + a.w / 2 - spX) < 15) {
          a.dead = true;
          if (fx.star > 0) { bonusPts += 25 * ptMult; burst(a.x + 6, a.y + 4, 8, ["#FFD84D", "#FFFFFF"], 48); }
          else if (invuln <= 0) spaceHurt();
        } else if (a.y > H + 6) a.dead = true;
      }
      spAliens = spAliens.filter((a) => !a.dead);

      /* Fallende Münzen, Herzen & Power-ups einsammeln */
      for (const d of spDrops) {
        d.y += d.vy * dt;
        const distP = Math.hypot(spX - d.x, hyC - d.y);
        if (d.k === "coin" && distP < (fx.magnet > 0 ? 110 : 34)) {
          const m = Math.min(1, (fx.magnet > 0 ? 250 : 120) * dt / Math.max(1, distP));
          d.x += (spX - d.x) * m; d.y += (hyC - d.y) * m;
        }
        if (distP < 16) {
          d.got = true;
          if (d.k === "coin") {
            coins++; const gain = 15 * ptMult; bonusPts += gain; addBoost(7); bump("coins", coins);
            pops.push({ x: d.x, y: d.y, l: .6, s: "+" + gain, c: "#FFD84D" });
            burst(d.x, d.y, 4, ["#FFD84D", "#FFF3B0"], 28);
          } else if (d.k === "heart") {
            hearts = Math.min(3, hearts + 1); drawHearts();
            pops.push({ x: d.x, y: d.y, l: .8, s: "♥", c: "#FF6B81" });
            burst(d.x, d.y, 7, ["#FF6B81", "#FFFFFF"], 36);
          } else {
            bump("pu"); addBoost(15);
            if (d.ty === "shield") shield = true; else fx[d.ty] = d.ty === "star" ? 6 : d.ty === "magnet" ? 9 : 12;
            showBanner({ magnet: "MAGNET", shield: "SCHILD", star: "STERN", dbl: "DOPPEL-LASER" }[d.ty], 1.4);
            burst(d.x, d.y, 10, ["#FFD84D", "#5CE0A8", "#FFFFFF"], 48);
          }
        }
      }
      spDrops = spDrops.filter((d) => !d.got && d.y < H + 12);

      /* Partikel, Pops, Konfetti */
      for (const d of dust) { d.x += d.vx * dt; d.y += d.vy * dt; d.l -= dt; }
      dust = dust.filter((d) => d.l > 0);
      for (const p of pops) { p.y -= 28 * dt; p.l -= dt; }
      pops = pops.filter((p) => p.l > 0);
      for (const c of conf) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 42 * dt; c.l -= dt; }
      conf = conf.filter((c) => c.l > 0 && c.y < H);
      if (mode === "run") { score = scoreNow(); setScore(); }
    }

    function update(dt) {
      t += dt;
      if (hitstop > 0) { hitstop = Math.max(0, hitstop - dt); return; }
      if (inSpace && mode === "run") { updateSpace(dt); return; }
      const run = mode === "run";
      const spMult = boosting ? 1.42 : 1;
      const ptMult = boosting ? 2 : 1;
      if (run) {
        rt += dt;
        speed = Math.min(SPEED_MAX, SPEED0 + rt * SPEED_UP);
        const lv = 1 + Math.floor((speed - SPEED0) / 18);
        if (lv > level) { level = lv; showBanner("TEMPO " + level, 1.3); }
        const sp = speed * spMult;
        /* Boost-Verbrauch bzw. passives Aufladen */
        if (boosting) {
          boost -= 24 * dt;
          if (boost <= 0) { boost = 0; boosting = false; }
          if (Math.random() < dt * 26) addDust(HORSE_X + 4 + hxo, GROUND - rnd(6, 20) + hy, rnd(-90, -40), rnd(-10, 10), .24, Math.random() < .5 ? "#FFD84D" : "#FF6EC7");
        } else addBoost(3.5 * dt);
        boostUiT -= dt; if (boostUiT <= 0) { boostUiT = .1; paintBoostUI(); }
        if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }

        /* Zielflagge erreicht: nächstes Level, nächste Welt */
        for (const o of things) if (o.k === "goal" && !o.passed && o.x < HORSE_X + 22) {
          o.passed = true; lvl++; goalAt = rt + BLEN; goalOut = false; world = (world + 1) % WORLDS.length; portal = .45;
          bonusPts += 50 * ptMult; hearts = Math.min(3, hearts + 1); drawHearts(); addBoost(25); bump("lvl", lvl);
          for (let i = 0; i < 32; i++) conf.push({ x: rnd(20, W - 20), y: rnd(-20, 10), vx: rnd(-22, 22), vy: rnd(20, 62), c: ["#FFD84D", "#F386A1", "#5CE0A8", "#8EC5FF"][i % 4], l: 1.6 });
          if (WORLDS[world].space) { enterSpace(); return; }
          showBanner(`LEVEL ${lvl} · ${WORLDS[world].name}`, 2.2, WORLDS[world].portalWorld ? "#00C8FF" : "#5CE0A8");
        }
        if (rushT > 0) {
          rushT -= dt; rushSpawn -= dt;
          if (rushSpawn <= 0) { rushSpawn = .22; const y = GROUND - rnd(8, 70); for (let i = 0; i < 3; i++) things.push({ k: "coin", x: W + 6 + i * 8, y: y - Math.sin(i) * 3, got: false }); }
        } else if (rt > rushAt) { rushAt = rt + rnd(45, 70); startRush(); }
        for (const k in fx) fx[k] = Math.max(0, fx[k] - dt);
        zoneT = Math.max(0, zoneT - dt);
        hintT -= dt; if (hintT <= 0) { hintT = .5; hintMissions(); }
        dist += sp * dt;
        distPts += (sp * dt * ptMult) / 10;
        nextAt -= sp * dt;
        if (nextAt <= 0) spawn();
        for (const o of things) { o.x -= (sp + (o.v || 0)) * dt; if (o.dead) o.dt -= dt; if (o.squash > 0) o.squash -= dt; if (o.mv) o.lv = o.lb + Math.sin(t * 2.2 + o.ph) * o.mv; }
        things = things.filter((o) => o.x + (o.w || 16) > -24 && !(o.dead && o.dt <= 0));
      }

      /* Bewegung: Boden, Plattformen, Abgründe */
      hyPrev = hy; coyote = Math.max(0, coyote - dt); landT = Math.max(0, landT - dt);
      buffer = Math.max(0, buffer - dt); slideBuf = Math.max(0, slideBuf - dt);
      if (slideT > 0) { slideT -= dt; if (isSlideDown() && onGround) slideT = Math.max(slideT, .12); if (!onGround) slideT = 0; }
      const land = (top, p) => {
        const wasSlam = slamming;
        hy = top; vy = 0; holding = false; riding = p || null; onGround = true; landT = wasSlam ? .18 : .11; airJumped = false; slamming = false;
        if (isSlideDown() || slideBuf > 0) { slideT = .46; slideBuf = 0; }
        for (let i = 0; i < (wasSlam ? 9 : 5); i++) addDust(HORSE_X + (wasSlam ? rnd(6, 28) : 6), GROUND + hy, rnd(-46, wasSlam ? 34 : -8), rnd(-28, -4), .36);
        if (wasSlam) shake = Math.max(shake, .09);
        if (buffer > 0 && run) jumpNow();
      };
      if (riding) {
        if (!onPlat(riding)) { riding = null; onGround = false; vy = 0; coyote = .11; holding = false; }
        else hy = -riding.lv;
      } else if (onGround && run && pitUnder()) { falling = true; onGround = false; vy = 0; coyote = .11; }
      if (!onGround) {
        let g = GRAV;
        if (holding && vy < 0 && holdT < HOLD_MAX) g = GRAV * HOLD_G;
        else if (holding && !falling && Math.abs(vy) < 55) g = GRAV * .7;
        holdT += dt; vy += g * dt; hy += vy * dt;
        if (vy >= 0 && !falling) { const p = platUnder(); if (p) land(-p.lv, p); }
        if (!onGround && !falling && hy >= 0 && vy >= 0) { if (pitUnder()) falling = true; else land(0, null); }
        if (falling && hy > 36) {
          if (shield) { shield = false; pops.push({ x: HORSE_X, y: GROUND - 50, l: .9, s: "SCHILD!", c: "#8EC5FF" }); }
          else { hearts--; combo = 0; }
          drawHearts(); invuln = 1.15; shake = .22; vy = 0; hy = -44; falling = false; slamming = false;
          for (const o of things) if (o.k === "pit" && o.x < HORSE_X + 70 && o.x + o.w > HORSE_X - 30) o.filled = true;
          if (hearts <= 0) { score = scoreNow(); setScore(); finish(); }
        }
      } else if (!riding) hy = 0;

      const targetX = (onGround ? 0 : 6) + (boosting ? 14 : 0);
      hxo += (targetX - hxo) * Math.min(1, dt * 8);
      invuln = Math.max(0, invuln - dt); shake = Math.max(0, shake - dt); bannerT = Math.max(0, bannerT - dt); overT += dt;
      if (warpFx) { warpFx.l -= dt; if (warpFx.l <= 0) warpFx = null; }

      /* Kollisionen, Portale, Gegner, Kisten-Stampfer, Boost-Ringe & Sammelstücke */
      if (run) {
        const sliding = slideT > 0 && onGround;
        const hx0 = HORSE_X + 10 + hxo, hx1 = HORSE_X + 30 + hxo, hyTop = GROUND - (sliding ? 12 : 24) + hy, hyBot = GROUND - 2 + hy, prevBot = GROUND - 2 + hyPrev;
        const cx = HORSE_X + 20 + hxo, cy = GROUND - 12 + hy;
        const hurt = (o) => {
          if (fx.star > 0) { o.hit = true; return; }
          if (shield) {
            o.hit = true; shield = false; invuln = .85; shake = .14; vy = Math.min(vy, -120); onGround = false; riding = null;
            pops.push({ x: HORSE_X + 10, y: GROUND - 40 + hy, l: .9, s: "SCHILD!", c: "#8EC5FF" });
            burst(cx, cy, 10, ["#8EC5FF", "#FFFFFF"], 50);
            return;
          }
          o.hit = true; hearts--; invuln = 1.15; hitstop = .045; shake = .24; combo = 0; boosting = false;
          vy = Math.min(vy, -95); onGround = false; holding = false; riding = null; slamming = false;
          drawHearts(); paintBoostUI();
          burst(cx, cy, 10, ["#FF6B81", "#FFFFFF"], 45);
          if (navigator.vibrate) { try { navigator.vibrate(35); } catch { /* ignorieren */ } }
          if (hearts <= 0) { score = scoreNow(); setScore(); finish(); }
        };
        if (boss) {
          updateBoss(dt);
        }
        if (boss) {
          /* Kopf = Trefferzone von oben (Sprungfeder nutzen!), Körper = Schaden, von unten durchfliegen ist erlaubt */
          const b = boss, bw = BW * b.sc, bh = BH * b.sc, yt = b.y + 3 * b.sc, yb = b.y + bh - 6 * b.sc, hz = b.sc < 1 ? 17 : 12, sl = b.sc < 1 ? 26 : 10;
          if (b.st !== "dead" && b.x + bw / 2 + hz > hx0 && b.x + bw / 2 - hz < hx1 && b.inv <= 0 && vy > 0 && prevBot <= yt + sl && hyBot > yt) {
            hitBoss(ptMult); vy = isJumpDown() ? -250 : -200; holding = isJumpDown(); holdT = 0; onGround = false; riding = null; slamming = false; airJumped = false;
          } else if (b.st !== "dead" && b.x + bw - 8 * b.sc > hx0 && b.x + 8 * b.sc < hx1 && hyBot > yt + 12 * b.sc && hyTop < yb) {
            if (fx.star > 0 && b.inv <= 0) hitBoss(ptMult);
            else if (vy >= 0 && b.inv <= 0 && invuln <= 0) { const tmp = {}; hurt(tmp); bossFace("happy", 1); }
          }
        }
        for (const o of things) {
          if (mode !== "run") break;
          if (o.k === "heft") {
            if (o.hit || o.x + o.w - 2 <= hx0 || o.x + 2 >= hx1) continue;
            if (hyBot > o.y + 1 && hyTop < o.y + o.h - 1) { if (fx.star > 0) { o.hit = true; o.dead = true; o.dt = .01; } else if (invuln <= 0) hurt(o); }
            continue;
          }
          if (o.k === "pIn") {
            /* Blaues Portal: teleportiert direkt zum gepaarten Orangenen Portal! */
            if (o.used) continue;
            if (cx >= o.x - 4 && cx <= o.x + o.w + 5 && Math.abs(cy - o.y) < 19) {
              const out = things.find((p) => p.k === "pOut" && p.pid === o.pid);
              if (!out) continue;
              o.used = true; out.used = true;
              const dx = Math.max(0, out.x - o.x);
              const oldY = cy;
              if (dx > 0) {
                for (const it of things) it.x -= dx;
                sc += dx; dist += dx; groundOff = (groundOff + dx) % 16; nextAt -= dx;
              }
              hy = Math.min(0, out.y - (GROUND - 14));
              hyPrev = hy; vy = out.vy || -75;
              onGround = false; riding = null; falling = false; slamming = false; airJumped = false; holding = false; slideT = 0;
              invuln = Math.max(invuln, .55); hitstop = .035; shake = .1; portal = .22;
              const newY = GROUND - 12 + hy;
              warpFx = { x: cx, y1: oldY, y2: newY, l: .36 };
              burst(cx, oldY, 12, ["#00C8FF", "#80E8FF", "#FFFFFF"], 58);
              burst(cx, newY, 14, ["#FF7A00", "#FFD066", "#FFFFFF"], 64);
              const cb = addCombo(), gain = Math.round(35 * ptMult * (cb > 1 ? 1 + (cb - 1) * .25 : 1));
              bonusPts += gain; addBoost(20);
              pops.push({ x: cx - 8, y: newY - 16, l: .9, s: `WARP +${gain}`, c: "#00C8FF" });
              paintBoostUI();
              if (navigator.vibrate) { try { navigator.vibrate(14); } catch { /* ignorieren */ } }
              break;
            }
            continue;
          } else if (o.k === "pOut") { continue; }
          if (o.k === "coin" || o.k === "heart") {
            if (o.got) continue;
            const ox = o.x + (o.k === "heart" ? 4.5 : 2.5), oy = o.y + (o.k === "heart" ? 4 : 2.5), d = Math.hypot(cx - ox, cy - oy);
            if (d < 15.5) {
              o.got = true;
              if (o.k === "coin") {
                coins++; const gain = 10 * ptMult; bonusPts += gain; addBoost(7); bump("coins", coins);
                pops.push({ x: o.x, y: o.y, l: .6, s: "+" + gain, c: boosting ? "#FF85B3" : "#FFD84D" });
                burst(ox, oy, 4, ["#FFD84D", "#FFF3B0"], 28);
              } else {
                hearts = Math.min(3, hearts + 1); drawHearts();
                pops.push({ x: o.x, y: o.y, l: .8, s: "♥", c: "#FF6B81" });
                burst(ox, oy, 7, ["#FF6B81", "#FFFFFF"], 36);
              }
            } else if (d < (fx.magnet > 0 ? 100 : 38)) {
              const m = Math.min(1, (fx.magnet > 0 ? 250 : 125) * dt / d); o.x += (cx - ox) * m; o.y += (cy - oy) * m;
            }
          } else if (o.k === "ring") {
            if (o.got) continue;
            if (Math.hypot(cx - (o.x + 8), cy - o.y) < 19) {
              o.got = true; const cb = addCombo(); const gain = 40 * ptMult * (cb > 1 ? 1 + (cb - 1) * .25 : 1);
              bonusPts += Math.round(gain); addBoost(35); bump("ring");
              vy = Math.min(vy, -135); hitstop = .025;
              pops.push({ x: o.x, y: o.y - 10, l: .85, s: `+${Math.round(gain)} ⚡`, c: "#FFD84D" });
              burst(o.x + 8, o.y, 12, ["#FFD84D", "#FF6EC7", "#FFFFFF"], 60);
              paintBoostUI();
            }
          } else if (o.k === "pu") {
            if (o.got) continue;
            if (Math.hypot(cx - (o.x + 5), cy - (o.y + 5)) < 16) {
              o.got = true; bump("pu"); addBoost(15);
              if (o.ty === "shield") shield = true; else fx[o.ty] = o.ty === "star" ? 6 : o.ty === "magnet" ? 9 : 12;
              showBanner({ magnet: "MAGNET", shield: "SCHILD", star: "STERN", dbl: "DOPPELSPRUNG" }[o.ty], 1.4);
              burst(o.x + 5, o.y + 5, 10, ["#FFD84D", "#5CE0A8", "#FFFFFF"], 48);
            }
          } else if (ENEMY.has(o.k)) {
            if (o.dead || falling) continue;
            const yb = eb(o), yt = yb - o.h;
            if (o.x + o.w - 3 <= hx0 || o.x + 3 >= hx1) continue;
            if (fx.star > 0 && hyBot > yt + 2 && hyTop < yb - 2) {
              o.dead = true; o.dt = .45; stomps++; const cb = addCombo(); const gain = 25 * ptMult * cb; bonusPts += gain; addBoost(20); bump("stomps", stomps);
              pops.push({ x: o.x, y: yt - 6, l: .75, s: cb > 1 ? `+${gain} ×${cb}` : `+${gain}`, c: "#FFD84D" });
              burst(o.x + 7, yb - 5, 8, ["#FFD84D", "#FF6EC7", "#FFFFFF"], 48);
              continue;
            }
            if (STOMP.has(o.k) && vy > 0 && prevBot <= yt + 8 && hyBot > yt) {
              o.dead = true; o.dt = .45; stomps++; const cb = addCombo(); const gain = (slamming ? 35 : 25) * ptMult * cb;
              bonusPts += gain; addBoost(22); bump("stomps", stomps); hitstop = .035; airJumped = false;
              pops.push({ x: o.x, y: yt - 8, l: .8, s: cb > 1 ? `+${gain} ×${cb}` : `+${gain}`, c: cb > 1 ? "#5CE0A8" : "#FFD84D" });
              vy = isJumpDown() ? -245 : -190; holding = isJumpDown(); holdT = 0; onGround = false; riding = null; slamming = false;
              hy = Math.min(hy, yt - GROUND + 2);
              burst(o.x + 7, yb - 2, 10, ["#FFD84D", "#5CE0A8", "#FFFFFF"], 46);
              if (navigator.vibrate) { try { navigator.vibrate(14); } catch { /* ignorieren */ } }
            } else if (invuln <= 0 && !o.hit && hyBot > yt + 2 && hyTop < yb - 2) hurt(o);
          } else if (o.k === "pit" || o.k === "plat" || o.k === "goal") { /* eigene Physik oben */ }
          else if (o.k === "bar") {
            if (o.x + o.w - 3 > hx0 && o.x + 3 < hx1) {
              if (fx.star <= 0 && invuln <= 0 && !o.hit && hyTop < GROUND - 15 && hyBot > GROUND - 84) hurt(o);
            } else if (!o.cnt && o.x + o.w < hx0 && !o.hit) { o.cnt = true; addBoost(14); bump("bars"); }
          } else if (o.k === "spring") {
            if (!o.used && o.x + o.w - 2 > hx0 && o.x + 2 < hx1 && hyBot >= GROUND - 10 && vy >= 0 && !falling) {
              o.used = true; o.squash = .25; vy = -400; onGround = false; riding = null; holding = false; slideT = 0; slamming = false; airJumped = false;
              addBoost(10); bump("spring");
              burst(o.x + 6, GROUND - 4, 8, ["#E8334F", "#FFFFFF", "#FFD84D"], 44);
            }
          } else if (o.k === "crate" && !o.dead && (slamming || fx.star > 0) && o.x + o.w - 3 > hx0 && o.x + 3 < hx1 && hyBot > GROUND - o.h - 2) {
            /* Sturzflug-Stampfer oder Stern zerschmettert Holzkisten! */
            o.dead = true; o.dt = .01; stomps++; const cb = addCombo(); const gain = 30 * ptMult * cb; bonusPts += gain; addBoost(18); bump("stomps", stomps);
            hitstop = .035; shake = .12; vy = -175; slamming = false; onGround = false;
            pops.push({ x: o.x, y: GROUND - 26, l: .8, s: `SMASH +${gain}`, c: "#FF8C42" });
            burst(o.x + 8, GROUND - 10, 12, [WORLDS[world].crate, WORLDS[world].crate2, "#FFD84D"], 56);
          } else if (fx.star > 0) { /* Stern: durch Hindernisse durch */ }
          else if (invuln <= 0 && !o.hit && o.x + o.w - 4 > hx0 && o.x + 4 < hx1 && hyBot > GROUND - o.h + 3) hurt(o);
        }
        things = things.filter((o) => !((o.k === "coin" || o.k === "heart" || o.k === "pu" || o.k === "ring") && o.got));
        if (mode === "run") { score = scoreNow(); setScore(); }
      }

      /* Partikel & Welt-Atmosphäre */
      const sk = skinById(horseIdx);
      if (run && onGround && Math.random() < dt * (boosting ? 24 : 13)) {
        const dc = sk.special === "unicorn" ? ["#FF6EC7", "#FFD84D", "#8EC5FF"][Math.floor(Math.random() * 3)]
          : sk.special === "gold" ? "#FFD84D" : sk.special === "cyber" ? "#00E5FF" : null;
        addDust(HORSE_X + 4 + hxo, GROUND, rnd(-46, -16), rnd(-12, -2), .3, dc);
      }
      for (const d of dust) { d.x += d.vx * dt; d.y += d.vy * dt; d.l -= dt; }
      dust = dust.filter((d) => d.l > 0);
      for (const p of pops) { p.y -= 28 * dt; p.l -= dt; }
      pops = pops.filter((p) => p.l > 0);
      for (const c of conf) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 42 * dt; c.l -= dt; }
      conf = conf.filter((c) => c.l > 0 && c.y < H);

      /* Vögel (Steppe), Sternschnuppen (Galaxis), Glut-Funken (Vulkan) */
      if (world === 0 && Math.random() < dt * .28 && birds.length < 3) birds.push({ x: W + 10, y: rnd(14, 50), v: rnd(18, 34), ph: rnd(0, 6) });
      for (const b of birds) b.x -= b.v * dt;
      birds = birds.filter((b) => b.x > -10);
      if (world === 4 && Math.random() < dt * .45 && meteors.length < 2) meteors.push({ x: rnd(80, W + 20), y: rnd(4, 34), vx: -130, vy: 55, l: .55 });
      for (const m of meteors) { m.x += m.vx * dt; m.y += m.vy * dt; m.l -= dt; }
      meteors = meteors.filter((m) => m.l > 0);
      if (world === 6 && Math.random() < dt * 10 && embers.length < 18) embers.push({ x: rnd(0, W), y: GROUND + 4, vx: rnd(-24, -8), vy: rnd(-30, -12), l: rnd(.7, 1.4) });
      for (const e of embers) { e.x += e.vx * dt; e.y += e.vy * dt; e.l -= dt; }
      embers = embers.filter((e) => e.l > 0);

      /* Hintergrund wandert immer */
      const bg = (mode === "run" ? speed * spMult : 26) * dt;
      for (const c of clouds) { c.x -= bg * .12; if (c.x < -c.w) { c.x = W + rnd(0, 30); c.y = rnd(10, 42); } }
      sc += bg;
      portal = Math.max(0, portal - dt);
      const k = Math.min(1, dt * 4); skyA = mix(skyA, WORLDS[world].a, k); skyB = mix(skyB, WORLDS[world].b, k);
      groundOff = (groundOff + bg) % 16;
    }

    const hp = (v) => Math.round(v * 2) / 2;
    const px = (c, x, y, w, h, al) => { if (al) ctx.globalAlpha = al; ctx.fillStyle = c; ctx.fillRect(hp(x), hp(y), w, h); if (al) ctx.globalAlpha = 1; };
    const circle = (cx, cy, r, c) => { for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); px(c, cx - w, cy + y, w * 2 + 1, 1); } };
    const win = (x, y, w, h, base, lit, n, th) => {
      for (let yy = y + 2.5; yy < y + h - 3; yy += 4.5) for (let xx = x + 2.5; xx < x + w - 3; xx += 3.5) {
        const on = hash(n * 31 + xx * 3.1 + yy * 7.7) > th; px(on ? lit : base, xx, yy, 1.5, 2.5);
      }
    };
    const OUT = () => WORLDS[world].dark ? "#FFFFFF" : "#1E1E1E";

    /* 7-Welt-Farbpaletten (Steppe, Wüste, Portal, Stadt, Galaxis, Cyberpunk, Vulkan) */
    const WK = [["#C1354F", "#F2DDB6"], ["#D96B27", "#FFE5A8"], ["#EEF4FA", "#FF7A00"], ["#8E9BB1", "#FF4D4D"], ["#58B368", "#E9F4FF"], ["#FF2BD6", "#00E5FF"], ["#E84A27", "#FFD84D"]];
    const SP = [["#8A5A26", "#F2DDB6"], ["#9E5B24", "#FFE5A8"], ["#4A5568", "#00C8FF"], ["#7A8190", "#E9E9E9"], ["#6B7085", "#C9CDE0"], ["#2B0F55", "#FF2BD6"], ["#3A2724", "#FF6B2B"]];
    const FL = [["#FFD84D", "#1E1E1E"], ["#F2A93B", "#5A2E0E"], ["#FFFFFF", "#00C8FF"], ["#9AA6B8", "#FF4D4D"], ["#58B368", "#E9F4FF"], ["#00E5FF", "#FF2BD6"], ["#FF6B2B", "#24080E"]];
    const FR = [["#4CB050", "#C8F08F"], ["#D9A21B", "#FFF1B8"], ["#00C8FF", "#FFE4C4"], ["#E8334F", "#FFD0D8"], ["#9B7BFF", "#E0D4FF"], ["#39FF88", "#14062E"], ["#FF5733", "#FFD84D"]];
    const BR = [["#A0662E", "#5A3412"], ["#B87333", "#6B3E17"], ["#DDE5EE", "#FF7A00"], ["#C1354F", "#E9E9E9"], ["#8C8FA3", "#4C5063"], ["#FF2BD6", "#00E5FF"], ["#4A3B3D", "#FF6B2B"]];
    const DV = [["#F4F4F4", "#9AA6B8"], ["#C97A3D", "#6B3A18"], ["#E2ECF5", "#00C8FF"], ["#8E9BB1", "#5B677C"], ["#FFB347", "#FFE9A3"], ["#8A1AFF", "#00E5FF"], ["#FF4D2B", "#FFD84D"]];

    function drawEnemy(o, x) {
      const f = Math.floor(t * 8 + o.ph * 3) % 2, yb = eb(o), OL = OUT();
      if (!o.dead) px("rgba(20,20,20,.25)", x + 1, GROUND + 1, o.w - 2, 2);
      if (o.dead) {
        const c = (o.k === "walker" ? WK : o.k === "spiker" ? SP : o.k === "frog" ? FR : o.k === "barrel" ? BR : FL)[world][0];
        px(OL, x, yb - 4, 14, 4); px(c, x + 1, yb - 3, 12, 2); return;
      }
      if (o.k === "walker") {
        const [b, a] = WK[world];
        px(OL, x, yb - 10, 14, 9); px(OL, x + 2, yb - 12, 10, 2); px(b, x + 1, yb - 9, 12, 7); px(b, x + 3, yb - 11, 8, 2);
        if (world <= 1) { px(a, x + 3, yb - 10, 2, 2); px(a, x + 9, yb - 10, 2, 2); }
        else { px(OL, x + 6, yb - 15, 2, 4); px(a, x + 5, yb - 16, 4, 2); }
        px("#fff", x + 3, yb - 8, 3, 3); px("#fff", x + 8, yb - 8, 3, 3); px("#1E1E1E", x + 4, yb - 7, 2, 2); px("#1E1E1E", x + 8, yb - 7, 2, 2);
        px(OL, x + (f ? 1 : 3), yb - 2, 4, 2); px(OL, x + (f ? 9 : 7), yb - 2, 4, 2);
      } else if (o.k === "spiker") {
        const [b, a] = SP[world], p = f ? 0 : 1;
        px(OL, x, yb - 9, 14, 9); px(b, x + 1, yb - 8, 12, 7);
        for (let i = 0; i < 4; i++) { px(OL, x + 1 + i * 3.5, yb - 12 - p, 2, 3); px(a, x + 1.5 + i * 3.5, yb - 11 - p, 1, 2); }
        px(a, x - 2 - p, yb - 6, 2, 2); px("#fff", x + 8, yb - 6, 3, 3); px("#E8334F", x + 9, yb - 5, 2, 2);
      } else if (o.k === "frog") {
        const [b, a] = FR[world], air = frogUp(o) > 1;
        px(OL, x + 1, yb - 10, 12, 8); px(b, x + 2, yb - 9, 10, 6); px(a, x + 4, yb - 5, 6, 2);
        px(OL, x + 2, yb - 13, 4, 4); px(OL, x + 8, yb - 13, 4, 4); px("#fff", x + 3, yb - 12, 2, 2); px("#fff", x + 9, yb - 12, 2, 2);
        px("#1E1E1E", x + 3, yb - 11, 1, 1); px("#1E1E1E", x + 9, yb - 11, 1, 1);
        if (air) { px(OL, x - 1, yb - 3, 4, 3); px(OL, x + 11, yb - 3, 4, 3); px(b, x, yb - 2, 2, 1); px(b, x + 12, yb - 2, 2, 1); }
        else { px(OL, x, yb - 3, 5, 3); px(OL, x + 9, yb - 3, 5, 3); px(b, x + 1, yb - 2, 3, 1); px(b, x + 10, yb - 2, 3, 1); }
      } else if (o.k === "barrel") {
        const [b, a] = BR[world], r = Math.floor(t * 10) % 4;
        px(OL, x + 2, yb - 12, 8, 12); px(OL, x, yb - 10, 12, 8); px(b, x + 3, yb - 11, 6, 10); px(b, x + 1, yb - 9, 10, 6);
        px(a, x + 1, yb - 7 + (r % 2), 10, 1); px(a, x + 3 + r, yb - 11, 1, 10);
        px("#ffffff", x + 3, yb - 10, 2, 1, .5);
      } else if (o.k === "diver") {
        const [b, a] = DV[world], dive = diveLift(o) < o.lift - 20;
        px(OL, x + 1, yb - 8, 12, 7); px(b, x + 2, yb - 7, 10, 5); px(OL, x - 2, yb - 6, 4, 3); px("#FFB347", x - 2, yb - 5, 3, 1);
        px("#fff", x + 2, yb - 6, 2, 2); px("#1E1E1E", x + 2, yb - 5, 1, 1);
        if (dive) { px(a, x + 6, yb - 10, 8, 3); px(OL, x + 6, yb - 11, 8, 1); }
        else if (f) { px(a, x + 4, yb - 14, 3, 7); px(a, x + 9, yb - 14, 3, 7); } else { px(a, x + 2, yb - 3, 4, 3); px(a, x + 9, yb - 3, 4, 3); }
      } else {
        const [b, a] = FL[world];
        px(OL, x + 2, yb - 8, 10, 8); px(b, x + 3, yb - 7, 8, 6); px(a, x + 5, yb - 7, 2, 6); px(a, x + 9, yb - 7, 2, 6);
        if (world === 4) { px(OL, x + 4, yb - 12, 6, 4); px("#9BE3FF", x + 5, yb - 11, 4, 3); }
        else if (f) { px("#E9F4FF", x + 3, yb - 13, 3, 5); px("#E9F4FF", x + 8, yb - 13, 3, 5); }
        else { px("#E9F4FF", x + 1, yb - 10, 4, 2); px("#E9F4FF", x + 9, yb - 10, 4, 2); }
        px("#fff", x + 1, yb - 5, 2, 2); px("#1E1E1E", x + 1, yb - 4, 1, 1);
      }
    }

    function drawPit(o) {
      const x = Math.round(o.x), w = Math.round(o.w), dh = H - GROUND;
      if (o.filled) {
        px(OUT(), x - 1, GROUND - 1, w + 2, 5); px("#C48A4A", x, GROUND, w, 3);
        for (let i = 3; i < w; i += 6) px("#8A5A26", x + i, GROUND, 1, 3);
        return;
      }
      px(["#2A1A10", "#4A2B14", "#121C29", "#14161C", "#000000", "#05010F", "#300505"][world], x, GROUND, w, dh);
      px("#1E1E1E", x - 1, GROUND, 1, dh); px("#1E1E1E", x + w, GROUND, 1, dh);
      if (world === 0) { px("#3A2616", x, GROUND + 14, w, dh); for (let i = 0; i < w; i += 7) px("#4A3220", x + i, GROUND + 6 + (i % 3) * 4, 4, 2); }
      else if (world === 1) { px("#7A451D", x, GROUND + 10, w, dh); for (let i = 0; i < w; i += 8) px("#D99B4E", x + i, GROUND + 6 + (i % 2) * 3, 5, 2); }
      else if (world === 2) {
        /* Portal-Labor: Energie-Schacht mit Cyan/Orange Kanten */
        px("#00C8FF", x, GROUND, 1, dh); px("#FF7A00", x + w - 1, GROUND, 1, dh);
        px("#1D334A", x + 1, GROUND + 9, w - 2, dh);
        for (let i = 3; i < w - 3; i += 8) px("#00C8FF", x + i, GROUND + 11 + ((i + Math.floor(t * 5)) % 3), 4, 1, .65);
      }
      else if (world === 3) { for (let i = 0; i < w; i += 6) { px("#FFD84D", x + i, GROUND - 1, 3, 1); px("#FFD84D", x + i, GROUND + 5, 3, 1); } px("#2B3140", x, GROUND + 24, w, dh); }
      else if (world === 5) { px("#00E5FF", x, GROUND, 1, dh); px("#00E5FF", x + w - 1, GROUND, 1, dh); for (let i = 1; i < 6; i++) px("#FF2BD6", x, GROUND + i * i * 1.2, w, 1); }
      else if (world === 6) {
        /* Glühende Lava-Grube */
        const g = Math.sin(t * 7) * 1.5;
        px("#FF4D1A", x, GROUND + 7 + g, w, dh); px("#FFD84D", x + 2, GROUND + 9 + g, w - 4, 3);
        for (let i = 0; i < w; i += 9) px("#FFF3B0", x + i + (Math.floor(t * 6) % 3), GROUND + 11, 3, 1);
      } else {
        for (let i = 0; i < 6; i++) px("#FFF8D6", x + (i * 11 + 3) % w, GROUND + 6 + (i * 13) % (dh - 8), 1, 1);
        circle(x + w / 2, GROUND + 26, 4, "#2A1B5C");
      }
    }

    function drawPU(ty, x, y, bubble) {
      if (bubble) {
        const pulse = Math.sin(t * 6) > 0 ? 1 : 0;
        circle(x + 5, y + 5, 8 + pulse * .5, OUT());
        circle(x + 5, y + 5, 7, ["#FFE3EA", "#E3F0FF", "#FFF6C9", "#E6FFF1"][["magnet", "shield", "star", "dbl"].indexOf(ty)]);
        px("#ffffff", x + 1, y, 3, 2);
      }
      if (ty === "magnet") { px("#1E1E1E", x + 1, y + 1, 9, 9); px("#E8334F", x + 2, y + 2, 7, 7); px("#FFE3EA", x + 4, y + 2, 3, 5); px("#E9E9E9", x + 2, y + 7, 2, 2); px("#E9E9E9", x + 7, y + 7, 2, 2); }
      else if (ty === "shield") { px("#1E1E1E", x + 1, y + 1, 9, 7); px("#1E1E1E", x + 3, y + 8, 5, 2); px("#3E7CD6", x + 2, y + 2, 7, 5); px("#3E7CD6", x + 4, y + 7, 3, 2); px("#9BC6FF", x + 3, y + 3, 2, 2); }
      else if (ty === "star") { px("#1E1E1E", x + 4, y, 3, 11); px("#1E1E1E", x, y + 3, 11, 4); px("#FFD84D", x + 5, y + 1, 1, 9); px("#FFD84D", x + 1, y + 4, 9, 2); px("#FFD84D", x + 3, y + 3, 5, 5); px("#FFF3B0", x + 4, y + 4, 1, 1); }
      else { px("#1E1E1E", x, y + 2, 11, 7); px("#5CE0A8", x + 1, y + 3, 4, 5); px("#5CE0A8", x + 6, y + 3, 4, 5); px("#FFFFFF", x + 2, y + 4, 2, 1); px("#FFFFFF", x + 7, y + 4, 2, 1); }
    }

    function drawPortalOval(x, y, isOut, used) {
      const cx = x + 6, cy = Math.round(y), pulse = Math.sin(t * 7 + (isOut ? 2 : 0)) * 1;
      const cMain = isOut ? "#FF7A00" : "#00C8FF";
      const cLight = isOut ? "#FFD066" : "#9BEBFF";
      const cCore = isOut ? "#3D1500" : "#08203E";
      ctx.save();
      if (used) ctx.globalAlpha = .45;
      /* Äußerer Glow + dunkler Kern + leuchtender Ring */
      ctx.fillStyle = cCore; ctx.beginPath(); ctx.ellipse(cx, cy, 5, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#1E1E1E"; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(cx, cy, 6, 13, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = cMain; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(cx, cy, 6 + pulse * .3, 13, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = cLight; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx, cy, 4.2, 10.5, 0, 0, Math.PI * 2); ctx.stroke();
      /* Wirbelnde Energie-Funken im Portal */
      for (let i = 0; i < 3; i++) {
        const a = t * (isOut ? -5 : 5) + i * 2.1;
        px(cLight, cx + Math.cos(a) * 3 - .5, cy + Math.sin(a) * 8 - .5, 1.5, 1.5);
      }
      ctx.restore();
    }

    /* Boss-Gesichter: Pixel-Porträt + Ausdruck (später ersetzbar durch hochaufgelöste Bilder in assets/brand-<ausdruck>.png) */
    const bossCv = {};
    const FACE_FX = {
      happy: [["M", 11, 23], ["M", 18, 23], ["K", 7, 17], ["K", 20, 17]],
      angry: [["K", 6, 11], ["K", 7, 11], ["K", 8, 12], ["K", 9, 12], ["K", 10, 13], ["K", 22, 11], ["K", 21, 11], ["K", 20, 12], ["K", 19, 12], ["K", 18, 13],
        ["K", 12, 24], ["K", 13, 24], ["K", 14, 24], ["K", 15, 24], ["K", 16, 24], ["K", 17, 24]],
      surprised: [["S", 7, 12], ["S", 8, 12], ["S", 9, 12], ["S", 10, 12], ["S", 19, 12], ["S", 20, 12], ["S", 21, 12], ["S", 22, 12], ["K", 7, 11], ["K", 8, 10], ["K", 9, 10], ["K", 10, 11], ["K", 19, 11], ["K", 20, 10], ["K", 21, 10], ["K", 22, 11],
        ["W", 7, 16], ["W", 9, 16], ["W", 7, 18], ["W", 9, 18], ["W", 19, 16], ["W", 21, 16], ["W", 19, 18], ["W", 21, 18],
        ["B", 12, 24], ["B", 17, 24], ["K", 13, 24], ["K", 14, 24], ["K", 15, 24], ["K", 16, 24], ["K", 13, 25], ["M", 14, 25], ["M", 15, 25], ["K", 16, 25], ["K", 14, 26], ["K", 15, 26]],
      sad: [["K", 7, 16], ["K", 9, 16], ["K", 8, 17], ["K", 7, 18], ["K", 9, 18], ["W", 8, 16], ["W", 7, 17], ["W", 9, 17], ["W", 8, 18],
        ["K", 19, 16], ["K", 21, 16], ["K", 20, 17], ["K", 19, 18], ["K", 21, 18], ["W", 20, 16], ["W", 19, 17], ["W", 21, 17], ["W", 20, 18],
        ["B", 12, 24], ["B", 17, 24], ["M", 12, 25], ["M", 17, 25]]
    };
    const bossImg = (f) => {
      if (bossCv[f]) return bossCv[f];
      const c = document.createElement("canvas"); c.width = 32; c.height = FACE.length; const x = c.getContext("2d");
      FACE.forEach((row, y) => { for (let i = 0; i < 32; i++) { const col = FACE_PAL[row[i]]; if (col) { x.fillStyle = col; x.fillRect(i, y, 1, 1); } } });
      for (const [k, cx, cy] of FACE_FX[f] || []) { x.fillStyle = FACE_PAL[k]; x.fillRect(cx, cy, 1, 1); }
      return (bossCv[f] = c);
    };
    function drawBoss() {
      const b = boss, blink = b.inv > 0 && Math.floor(t * 16) % 2 === 0;
      const x = Math.round(b.x), y = Math.round(b.y);
      /* Schwebe-Plattform (Pult) unter dem Kopf */
      if (b.st !== "dead") px(`rgba(0,229,255,${(.25 + .2 * Math.sin(t * 9)).toFixed(2)})`, x + 10 * b.sc, y + BH * b.sc + 1, (BW - 20) * b.sc, 2);
      if (!blink) {
        const img = BOSS_HI[b.face];
        ctx.save(); ctx.imageSmoothingEnabled = true;
        if (img && img.complete && img.naturalWidth) {
          ctx.drawImage(img, b.x, b.y, BW * b.sc, BH * b.sc);
          /* Kopf größer (Comic-Proportionen), damit man Herrn Brand erkennt: Kopf rund ausgeschnitten und vergrößert */
          const k = BW * b.sc / img.naturalWidth, Z = 2.3, cw = 62, ch = 66, ew = cw * k * Z, eh = ch * k * Z, ecx = b.x + 119 * k, ecy = b.y + 8 * b.sc;
          ctx.beginPath(); ctx.ellipse(ecx, ecy, ew * .5, eh * .5, 0, 0, Math.PI * 2); ctx.clip();
          ctx.drawImage(img, 88, 0, cw, ch, ecx - ew / 2, ecy - eh / 2, ew, eh);
        }
        else ctx.drawImage(bossImg(b.face), b.x + 8, b.y + 8, 32, 36);
        ctx.restore();
      }
      /* Lebensleiste */
      if (b.st !== "dead") for (let i = 0; i < b.hpMax; i++) px(i < b.hp ? "#FF6B81" : "rgba(30,30,30,.5)", x + 24 - b.hpMax * 4.5 + i * 9, y - 5, 7, 3);
    }
    function drawThing(o) {
      if (o.k === "heft") {                                  /* geworfener Feuerball */
        const x = Math.round(o.x), y = Math.round(o.y), f = Math.floor(t * 14) % 2;      /* Feuerball mit Schweif */
        px("#FF5A1F", x + 7, y + 1 + f, 6, 2); px("#FF5A1F", x + 9, y + 5 - f, 5, 2); px("#FFB347", x + 5, y + 2, 4, 4);
        px("#1E1E1E", x - 1, y - 1, 10, o.h + 2); px("#FF5A1F", x, y, 8, o.h); px("#FFB347", x + 1, y + 1, 6, o.h - 2); px("#FFF3B0", x + 2, y + 2, 3, o.h - 4);
        return;
      }
      const x = Math.round(o.x), W_ = WORLDS[world];
      if (o.k === "pit") return;
      if (o.k === "pIn" || o.k === "pOut") {
        if (o.k === "pIn" && !o.used) {
          /* Dezente gepunktete Verbindung zum Orangenen Ausgangsportal */
          const out = things.find((p) => p.k === "pOut" && p.pid === o.pid);
          if (out && out.x < W + 24) {
            for (let i = 1; i <= 5; i++) {
              const f = ((i / 6) + (t * .8 % (1 / 6)));
              const lx = o.x + 6 + (out.x - o.x) * f, ly = o.y + (out.y - o.y) * f - Math.sin(f * Math.PI) * 14;
              px(f < .5 ? "#00C8FF" : "#FF7A00", lx, ly, 2, 2, .65);
            }
          }
        }
        drawPortalOval(x, o.y, o.k === "pOut", !!o.used);
        return;
      }
      if (ENEMY.has(o.k)) { drawEnemy(o, x); return; }
      if (o.k === "ring") {
        const yy = Math.round(o.y + Math.sin(t * 5 + o.x * .06) * 2);
        const glow = Math.floor(t * 8) % 2 ? "#FFD84D" : "#FF85B3";
        ctx.strokeStyle = OUT(); ctx.lineWidth = 3.5; ctx.beginPath(); ctx.ellipse(x + 8, yy, 5.5, 11, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = glow; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x + 8, yy, 5.5, 11, 0, 0, Math.PI * 2); ctx.stroke();
        px("#FFFFFF", x + 6, yy - 9, 2, 2);
        return;
      }
      if (o.k === "goal") {
        px(OUT(), x - 1, GROUND - 58, 4, 58); px("#E9E9E9", x, GROUND - 57, 2, 57); circle(x + 1, GROUND - 59, 2, "#FFD84D");
        const wv = Math.floor(t * 6) % 2;
        for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) px((r + c) % 2 ? "#1E1E1E" : "#FFFFFF", x + 2 + c * 3, GROUND - 56 + r * 3 + ((c + wv) % 2), 3, 3);
        px(OUT(), x + 2, GROUND - 57, 18, 1);
        return;
      }
      if (o.k === "bar") {
        const c1 = ["#C1354F", "#B84A27", "#00C8FF", "#FFD84D", "#C9CDE0", "#FF2BD6", "#FF6B2B"][world];
        const c2 = WORLDS[world].dark ? "#14062E" : world === 2 ? "#FF7A00" : "#FFFFFF";
        for (let y = 0; y < GROUND - 30; y += 4) { px(OUT(), x + 3, y, 2, 3); px(OUT(), x + o.w - 5, y, 2, 3); }
        px(OUT(), x - 1, GROUND - 31, o.w + 2, 16);
        for (let i = 0; i < o.w; i += 6) { px(c1, x + i, GROUND - 30, 3, 14); px(c2, x + i + 3, GROUND - 30, 3, 14); }
        if (Math.floor(t * 4) % 2) { ctx.fillStyle = OUT(); ctx.font = "bold 8px monospace"; ctx.textAlign = "center"; ctx.fillText("↓", x + o.w / 2, GROUND - 42); ctx.textAlign = "left"; }
        return;
      }
      if (o.k === "spring") {
        const sq = o.squash > 0 ? 4 : 0;
        px(OUT(), x - 1, GROUND - 4, o.w + 2, 4); px("#5B6577", x, GROUND - 3, o.w, 3);
        for (let i = 0; i < 3; i++) px(i % 2 ? "#9AA6B8" : "#E9E9E9", x + 2, GROUND - 6 - i * (3 - sq / 3), o.w - 4, 2);
        px(OUT(), x - 1, GROUND - 14 + sq, o.w + 2, 4); px("#E8334F", x, GROUND - 13 + sq, o.w, 2);
        if (!o.used && Math.floor(t * 3) % 2) { ctx.fillStyle = OUT(); ctx.font = "bold 8px monospace"; ctx.textAlign = "center"; ctx.fillText("↑", x + o.w / 2, GROUND - 24); ctx.textAlign = "left"; }
        return;
      }
      if (o.k === "pu") { drawPU(o.ty, x, Math.round(o.y + Math.sin(t * 4 + o.x * .05) * 2), true); return; }
      if (o.k === "plat") {
        const y = GROUND - o.lv;
        const TOP = ["#5CC183", "#FFE5A8", "#00C8FF", "#FFD84D", "#C9CDE0", "#00E5FF", "#FF6B2B"][world];
        const BODY = ["#C48A4A", "#A8662B", "#E2E8F0", "#5B6577", "#7C8199", "#14062E", "#4A3B3D"][world];
        px(OUT(), x - 1, y - 1, o.w + 2, 8); px(BODY, x, y + 1, o.w, 5); px(TOP, x, y, o.w, 2);
        for (let i = 5; i < o.w - 3; i += 8) px(mix(BODY, "#000000", .35), x + i, y + 2, 1, 4);
        return;
      }
      if (o.k === "hurdle") {
        px("rgba(20,20,20,.2)", x, GROUND + 1, 14, 2);
        px(W_.post, x, GROUND - 15, 2, 15); px(W_.post, x + 12, GROUND - 15, 2, 15);
        px(W_.rail1, x, GROUND - 14, 14, 3); px(W_.rail2, x + 3, GROUND - 14, 4, 3); px(W_.rail2, x + 10, GROUND - 14, 4, 3);
        px(W_.rail1, x, GROUND - 8, 14, 3); px(W_.rail2, x, GROUND - 8, 3, 3); px(W_.rail2, x + 6, GROUND - 8, 4, 3);
        px("#1E1E1E", x, GROUND - 15, 14, 1); px("#1E1E1E", x, GROUND - 11, 14, 1); px("#1E1E1E", x, GROUND - 5, 14, 1);
      } else if (o.k === "fence") {
        for (let i = 0; i < 4; i++) px(W_.post, x + i * 10, GROUND - 15, 3, 15);
        px(W_.rail1, x, GROUND - 13, 34, 3); px(W_.rail1, x, GROUND - 7, 34, 3);
        for (let i = 0; i < 6; i++) { px(W_.rail2, x + 2 + i * 6, GROUND - 13, 3, 3); px(W_.rail2, x + 5 + i * 6, GROUND - 7, 3, 3); }
        px("#1E1E1E", x, GROUND - 14, 34, 1); px("#1E1E1E", x, GROUND - 4, 34, 1);
      } else if (o.k === "crate") {
        px("rgba(20,20,20,.25)", x + 1, GROUND + 1, 14, 2);
        px(OUT(), x, GROUND - 21, 16, 21); px(W_.crate, x + 1, GROUND - 20, 14, 19); px(W_.crate2, x + 1, GROUND - 20, 14, 2); px(W_.crate2, x + 1, GROUND - 3, 14, 2);
        px(W_.crate2, x + 1, GROUND - 20, 2, 19); px(W_.crate2, x + 13, GROUND - 20, 2, 19);
        if (world === 2) {
          /* Portal-Labor: Begleiter-Würfel mit rosa Herz-Emblem */
          px("#FFFFFF", x + 5, GROUND - 14, 6, 6);
          px("#FF6EC7", x + 6, GROUND - 13, 2, 2); px("#FF6EC7", x + 8, GROUND - 13, 2, 2); px("#FF6EC7", x + 6, GROUND - 11, 4, 2); px("#FF6EC7", x + 7, GROUND - 9, 2, 1);
        } else {
          for (let i = 0; i < 12; i++) px(W_.crate2, x + 2 + i, GROUND - 19 + i, 1, 1);
        }
      } else if (o.k === "bush") {
        if (world === 0) {
          px("#0A6F43", x + 2, GROUND - 8, 14, 8); px("#0A8F57", x, GROUND - 6, 18, 6); px("#0A8F57", x + 4, GROUND - 12, 10, 6);
          px("#5CE0A8", x + 5, GROUND - 11, 3, 2); px("#5CE0A8", x + 11, GROUND - 7, 3, 2); px("#C1354F", x + 8, GROUND - 5, 2, 2); px("#C1354F", x + 3, GROUND - 3, 2, 2);
          px("#1E1E1E", x, GROUND - 1, 18, 1);
        } else if (world === 1) {                       /* Wüsten-Kaktus */
          px("#1E1E1E", x + 6, GROUND - 14, 6, 14); px("#2E8B57", x + 7, GROUND - 13, 4, 13);
          px("#1E1E1E", x + 2, GROUND - 10, 4, 5); px("#2E8B57", x + 3, GROUND - 9, 3, 3);
          px("#1E1E1E", x + 12, GROUND - 11, 4, 5); px("#2E8B57", x + 12, GROUND - 10, 3, 3);
          px("#7CE09B", x + 8, GROUND - 12, 1, 10);
        } else if (world === 2) {                       /* Portal-Labor Energie-Pylon */
          px("#1E1E1E", x + 2, GROUND - 12, 14, 12); px("#EEF4FA", x + 3, GROUND - 11, 12, 10);
          px("#00C8FF", x + 4, GROUND - 9, 4, 6); px("#FF7A00", x + 10, GROUND - 9, 4, 6);
          px("#1E1E1E", x + 8, GROUND - 11, 2, 10);
        } else if (world === 3) {                       /* Stadt-Absperrung */
          px("#1E1E1E", x, GROUND - 12, 18, 12); px("#FFD84D", x + 1, GROUND - 11, 16, 10);
          for (let i = 0; i < 4; i++) px("#1E1E1E", x + 2 + i * 4, GROUND - 11, 2, 10);
          px("#1E1E1E", x + 2, GROUND - 14, 2, 3); px("#1E1E1E", x + 14, GROUND - 14, 2, 3);
        } else if (world === 5) {                       /* Cyberpunk Neon-Block */
          const f = Math.floor(t * 8 + o.x) % 9 === 0;
          px("#FFFFFF", x - 2, GROUND - 14, 22, 15); px(f ? "#8A1AFF" : "#FF2BD6", x - 1, GROUND - 13, 20, 14); px("#14062E", x, GROUND - 12, 18, 12); px("#00E5FF", x + 2, GROUND - 10, 14, 2); px("#00E5FF", x + 2, GROUND - 5, 8, 2);
        } else if (world === 6) {                       /* Vulkan Magma-Kristall */
          px("#FFFFFF", x + 1, GROUND - 13, 16, 13); px("#3B2B2E", x + 2, GROUND - 12, 14, 12);
          px("#FF5722", x + 5, GROUND - 11, 8, 9); px("#FFD84D", x + 7, GROUND - 9, 4, 5);
        } else {                                        /* Mondfelsen */
          px("#1E1E1E", x, GROUND - 11, 18, 11); px("#A1A6BC", x + 1, GROUND - 10, 16, 10); px("#7C8199", x + 1, GROUND - 6, 16, 6); px("#C9CDE0", x + 4, GROUND - 9, 5, 2); px("#6B7085", x + 10, GROUND - 4, 4, 2);
        }
      } else if (o.k === "heart") {
        const b = Math.round(Math.sin(t * 5 + o.x) * 1.5), y = Math.round(o.y) + b;
        px("#1E1E1E", x - 1, y - 1, 11, 10); px("#E8334F", x, y, 4, 4); px("#E8334F", x + 5, y, 4, 4); px("#E8334F", x, y + 3, 9, 3); px("#E8334F", x + 2, y + 6, 5, 2); px("#E8334F", x + 4, y + 8, 1, 1);
        px("#FFB3C0", x + 1, y + 1, 2, 1);
      } else {
        const sq = Math.abs(Math.sin(t * 6 + o.x * .1));
        const w = Math.max(1, Math.round(5 * (.25 + .75 * sq)));
        const cx = Math.round(o.x) + 2 - Math.floor(w / 2);
        px(WORLDS[world].dark ? "#FFFFFF" : "#1E1E1E", cx - 1, Math.round(o.y) - 1, w + 2, 7);
        px("#FFD84D", cx, Math.round(o.y), w, 5);
        if (w > 2) px("#FFF3B0", cx + 1, Math.round(o.y) + 1, 1, 2);
      }
    }

    function layerBuildings(f, tile, minH, maxH, colorFn, seedBase, winLit) {
      const k0 = Math.floor((sc * f) / tile), off = (sc * f) % tile;
      for (let i = -1; i < Math.ceil(W / tile) + 2; i++) {
        const n = k0 + i, x = Math.round(i * tile - off), h = Math.round(minH + hash(n + seedBase) * (maxH - minH)), w = tile - 2;
        colorFn(x, GROUND - h, w, h, n);
        if (winLit) win(x, GROUND - h, w, h, winLit[0], winLit[1], n, winLit[2] || .45);
      }
    }
    function drawPyramid(cx, baseY, halfW, h, c1, c2) {
      for (let y = 0; y < h; y += 2) {
        const hw = Math.round(halfW * (y / h));
        px(c1, cx - hw, baseY - h + y, hw, 2);
        px(c2, cx, baseY - h + y, hw + 1, 2);
      }
    }
    function drawWorld(w) {
      if (w === 0) {                                      /* Steppe */
        circle(202, 20, 12, "rgba(255,244,180,.35)"); circle(202, 20, 7, "#FFE9A3"); circle(202, 20, 5, "#FFD84D");
        for (const c of clouds) { const x = Math.round(c.x), y = Math.round(c.y); px("#fff", x + 4, y, c.w - 8, 5); px("#fff", x, y + 4, c.w, 5); px("#E4F1FF", x + 2, y + 8, c.w - 4, 2); }
        for (const b of birds) { const f = Math.floor(t * 6 + b.ph) % 2, x = Math.round(b.x), y = Math.round(b.y); px("#1E1E1E", x, y + (f ? 0 : 1), 2, 1); px("#1E1E1E", x + 2, y + (f ? 1 : 0), 2, 1); px("#1E1E1E", x + 4, y + (f ? 0 : 1), 2, 1); }
        { const tile = 56, f = .15, k0 = Math.floor(sc * f / tile), off = sc * f % tile; for (let i = -1; i < 6; i++) { const h = 8 + hash(k0 + i) * 8; px("#9FD8B8", i * tile - off, GROUND - 30 - h, 60, h + 30); px("#9FD8B8", i * tile - off + 10, GROUND - 34 - h, 40, 4); } }
        { const tile = 50, f = .3, k0 = Math.floor(sc * f / tile), off = sc * f % tile; for (let i = -1; i < 7; i++) { const h = 14 + hash(k0 + i + 99) * 16, x = i * tile - off; px("#7BD9A0", x, GROUND - h, 56, h); px("#7BD9A0", x + 6, GROUND - h - 4, 44, 4); px("#7BD9A0", x + 14, GROUND - h - 7, 28, 3); } }
      } else if (w === 1) {                               /* Wüste: Sonne, Pyramiden, Dünen */
        circle(188, 28, 15, "rgba(255,235,160,.32)"); circle(188, 28, 9, "#FFF0B3");
        { const tile = 90, f = .14, k0 = Math.floor(sc * f / tile), off = sc * f % tile; for (let i = -1; i < 4; i++) { const h = 28 + Math.round(hash(k0 + i + 3) * 20); drawPyramid(Math.round(i * tile - off + 44), GROUND - 10, Math.round(h * 1.15), h, "#E0AE62", "#C48A3B"); } }
        { const tile = 54, f = .32, k0 = Math.floor(sc * f / tile), off = sc * f % tile; for (let i = -1; i < 6; i++) { const h = 10 + hash(k0 + i + 21) * 12, x = i * tile - off; px("#E6B566", x, GROUND - h, 60, h); px("#F2C97D", x + 8, GROUND - h - 3, 40, 3); } }
      } else if (w === 2) {                               /* Portal-Labor: Testkammer-Paneele, Beobachtungsfenster, Leuchtstreifen */
        const tile = 44, f = .22, k0 = Math.floor(sc * f / tile), off = sc * f % tile;
        for (let i = -1; i < 7; i++) {
          const n = k0 + i, x = Math.round(i * tile - off);
          px("#D5E0EC", x + 1, 14, tile - 2, GROUND - 14);
          px("#A5B6C8", x, 14, 1, GROUND - 14);
          px("#A5B6C8", x + 1, 56, tile - 2, 1);
          if (Math.abs(n) % 3 === 0) {
            /* Beobachtungsfenster oben */
            px("#3A4C63", x + 6, 22, tile - 14, 24);
            px("#6E88A6", x + 8, 24, tile - 18, 20);
            px("#B8D4EE", x + 10, 26, 6, 14, .45);
          } else {
            /* Leuchtender Testkammer-Indikator (Blau / Orange) */
            const col = Math.abs(n) % 2 === 0 ? "#00C8FF" : "#FF7A00";
            px(col, x + 8, 26, tile - 18, 3, .75);
            px("#94A6BA", x + 8, 34, tile - 18, 2);
          }
          /* Schienen-Streifen unten an der Wand */
          px("#9EB0C4", x + 2, GROUND - 16, tile - 4, 14);
          px(Math.abs(n) % 2 === 0 ? "#00C8FF" : "#FF7A00", x + 6, GROUND - 12, tile - 12, 2, .7);
        }
      } else if (w === 3) {                               /* Stadt */
        for (const c of clouds) { const x = Math.round(c.x), y = Math.round(c.y); px("#E6EAF2", x + 4, y, c.w - 8, 4); px("#E6EAF2", x, y + 3, c.w, 4); }
        layerBuildings(.12, 22, 22, 56, (x, y, bw, bh) => px("#9DAAC0", x, y, bw, bh), 5, ["#8E9BB1", "#B4C0D6", .8]);
        layerBuildings(.3, 30, 28, 78, (x, y, bw, bh) => { px("#1E1E1E", x - 1, y - 1, bw + 2, bh + 1); px("#6F7C93", x, y, bw, bh); px("#5B677C", x, y, bw, 3); }, 17, ["#55607A", "#A9B6CF", .72]);
        px("#B8C4D6", 0, 0, W, GROUND, .34);
      } else if (w === 5) {                               /* Cyberpunk */
        for (let i = 0; i < 6; i++) px(i % 2 ? "#FF2BD6" : "#FF7A59", 176 + i, 12 + i * 3, 28 - i * 2, 2);
        layerBuildings(.12, 24, 28, 70, (x, y, bw, bh, n) => { px("#2B0F55", x, y, bw, bh); px(hash(n) > .5 ? "#00E5FF" : "#FF2BD6", x, y, bw, 1); px("#1D0A3C", x + bw - 3, y, 3, bh); }, 23, ["#3A1580", "#7A3FD0", .8]);
        layerBuildings(.32, 34, 36, 92, (x, y, bw, bh, n) => {
          px("#00E5FF", x - 1, y - 1, bw + 2, bh + 1); px("#12062B", x, y, bw, bh);
          const c = hash(n + 7) > .5 ? "#FF2BD6" : "#00E5FF", fl = Math.floor(t * 6 + n) % 11 === 0;
          px(fl ? "#12062B" : c, x + 4, y + 8, bw - 8, 3); px(fl ? "#12062B" : c, x + 4, y + 16, Math.round((bw - 8) / 2), 3);
        }, 41, ["#2A1058", "#6B3FB8", .75]);
        px("#0A0420", 0, 0, W, GROUND, .46);
      } else if (w === 6) {                               /* Vulkan: rauchende Berge & Glut */
        { const tile = 96, f = .16, k0 = Math.floor(sc * f / tile), off = sc * f % tile; for (let i = -1; i < 4; i++) {
          const cx = Math.round(i * tile - off + 48), h = 34 + Math.round(hash(k0 + i + 7) * 24);
          drawPyramid(cx, GROUND - 4, Math.round(h * 1.1), h, "#3B1B1F", "#240F12");
          px("#FF5722", cx - 5, GROUND - 4 - h, 10, 3); px("#FFD84D", cx - 3, GROUND - 4 - h, 6, 2);
          px("rgba(80,60,65,.45)", cx - 7 + Math.sin(t * 2 + i) * 3, GROUND - 12 - h, 14, 5);
        } }
        for (const e of embers) px(e.l > .4 ? "#FFD84D" : "#FF5722", e.x, e.y, 1.5, 1.5);
      } else {                                            /* Galaxis (Fallback) */
        for (const st of stars) { const x = ((st.x - sc * (.03 + st.s * .02)) % W + W) % W; const tw = .5 + .5 * Math.sin(t * 2 + st.ph); if (tw > .3) px("#FFF8D6", x, st.y, st.s, st.s); }
        for (const m of meteors) { px("#FFFFFF", m.x, m.y, 2, 2); px("rgba(255,248,214,.55)", m.x + 2, m.y - 1, 8, 1); }
        circle(54, 38, 15, "#C98A5B"); px("#A8693F", 40, 34, 28, 3); px("#E4B58A", 44, 42, 20, 2); px("#E9D9A8", 36, 38, 36, 1); px("#E9D9A8", 38, 40, 32, 1);
        circle(190, 28, 9, "#3E7CD6"); px("#58B368", 185, 25, 5, 4); px("#58B368", 192, 30, 4, 3); px("#E9F4FF", 187, 22, 6, 1);
      }
    }

    function drawGround(w) {
      const W_ = WORLDS[w];
      px(W_.gnd, -4, GROUND, W + 8, 6); px("#1E1E1E", -4, GROUND + 5, W + 8, 1);
      px(W_.soil, -4, GROUND + 6, W + 8, H - GROUND);
      if (w === 0) {
        for (let i = -1; i < 16; i++) { const x = i * 16 - groundOff; px("#C49A63", x + 4, GROUND + 12, 5, 2); px("#C49A63", x + 11, GROUND + 18, 3, 2); }
        for (let i = -1; i < 30; i++) { const x = i * 8 - (groundOff % 8); px("#3FA96B", x, GROUND - 1, 2, 1); }
        for (let i = 0; i < 6; i++) { const x = ((i * 48 + 9 - groundOff * 3) % 288 + 288) % 288 - 20; if (x > -4 && x < W) { px("#2F8F58", x + 1, GROUND + 1, 1, 3); px(["#F386A1", "#FFD84D", "#fff"][i % 3], x, GROUND - 1, 3, 2); } }
      } else if (w === 1) {
        for (let i = -1; i < 16; i++) { const x = i * 16 - groundOff; px("#B57733", x + 3, GROUND + 12, 7, 2); px("#E6B566", x + 10, GROUND + 17, 4, 1); }
        for (let i = -1; i < 24; i++) { const x = i * 10 - (groundOff % 10); px("#F7DA96", x, GROUND, 4, 1); }
      } else if (w === 2) {
        /* Portal-Labor: Metall-Kacheln mit Cyan/Orange Leitlinie */
        px("#00C8FF", -4, GROUND, W + 8, 1.5);
        for (let i = -1; i < 16; i++) {
          const x = i * 16 - groundOff;
          px("#252E3A", x, GROUND + 6, 1, H - GROUND);
          px("#465366", x + 3, GROUND + 10, 10, 3);
          px(i % 2 ? "#00C8FF" : "#FF7A00", x + 5, GROUND + 16, 6, 1.5, .7);
        }
      } else if (w === 3) {
        for (let i = -1; i < 16; i++) { const x = i * 16 - groundOff; px("#E9E9E9", x + 2, GROUND + 14, 9, 2); }
        for (let i = -1; i < 30; i++) { const x = i * 8 - (groundOff % 8); px("#8C94A4", x, GROUND, 4, 1); }
        for (let i = 0; i < 3; i++) {
          const x = ((i * 96 + 40 - sc * .9) % 288 + 288) % 288 - 20;
          if (x > -6 && x < W) {
            px("rgba(255,233,163,.16)", x + 1, GROUND - 33, 13, 33);
            px("#2B3140", x, GROUND - 38, 2, 38); px("#2B3140", x, GROUND - 38, 8, 2); px("#FFE9A3", x + 5, GROUND - 36, 5, 3);
          }
        }
      } else if (w === 5) {
        px("#00E5FF", -4, GROUND, W + 8, 1); px("#FF2BD6", -4, GROUND + 6, W + 8, 1);
        for (let i = -1; i < 16; i++) { const x = i * 16 - groundOff; px("#7B2CD6", x, GROUND + 7, 1, H); }
        for (let i = 1; i < 5; i++) px("#7B2CD6", -4, GROUND + 6 + i * i * 2, W + 8, 1);
      } else if (w === 6) {
        px("#FF5722", -4, GROUND, W + 8, 1);
        for (let i = -1; i < 14; i++) { const x = i * 18 - (groundOff * 1.125 % 18); px("#1F191C", x + 2, GROUND + 11, 9, 3); px("#FF6B2B", x + 5, GROUND + 17, 5, 1, .6); }
      } else {
        for (let i = -1; i < 12; i++) { const x = ((i * 24 - groundOff * 1.5) % 288 + 288) % 288 - 20; px("#4C5063", x + 2, GROUND + 11 + (i % 3) * 5, 10, 3); px("#4C5063", x + 4, GROUND + 14 + (i % 3) * 5, 6, 1); }
        for (let i = -1; i < 30; i++) { const x = i * 8 - (groundOff % 8); px("#B5BACD", x, GROUND, 3, 1); }
      }
    }

    /* Pixel-Art Space-Invaders-Aliens & Space-Pferd (vertikales Level „GALAXIS“) */
    function drawSpaceAlien(a) {
      const x = Math.round(a.x), y = Math.round(a.y), f = Math.floor(t * 4 + a.ph) % 2;
      const col = a.flash > 0 ? "#FFFFFF" : a.ty === "squid" ? "#00E5FF" : a.ty === "crab" ? "#5CE0A8" : "#FF6EC7";
      const acc = a.flash > 0 ? "#FFFFFF" : a.hp > 1 ? "#FFD84D" : "#120828";
      if (a.ty === "squid") {
        px(col, x + 4, y, 4, 2); px(col, x + 2, y + 2, 8, 4); px(col, x, y + 4, 12, 2);
        px(acc, x + 3, y + 3, 2, 2); px(acc, x + 7, y + 3, 2, 2);
        if (f) { px(col, x + 1, y + 6, 2, 3); px(col, x + 5, y + 6, 2, 2); px(col, x + 9, y + 6, 2, 3); }
        else { px(col, x + 2, y + 6, 2, 3); px(col, x + 8, y + 6, 2, 3); }
      } else if (a.ty === "crab") {
        px(col, x + 2, y, 2, 2); px(col, x + 8, y, 2, 2); px(col, x + 1, y + 2, 10, 5);
        px(acc, x + 3, y + 3, 2, 2); px(acc, x + 7, y + 3, 2, 2);
        if (f) { px(col, x - 1, y + 3, 2, 4); px(col, x + 11, y + 3, 2, 4); px(col, x + 3, y + 7, 2, 2); px(col, x + 7, y + 7, 2, 2); }
        else { px(col, x - 1, y + 1, 2, 4); px(col, x + 11, y + 1, 2, 4); px(col, x + 2, y + 7, 2, 2); px(col, x + 8, y + 7, 2, 2); }
      } else {
        px(col, x + 2, y + 1, 8, 6); px(col, x, y + 3, 12, 3);
        px(acc, x + 3, y + 3, 2, 2); px(acc, x + 7, y + 3, 2, 2);
        px(col, x + (f ? 1 : 3), y + 7, 2, 2); px(col, x + (f ? 9 : 7), y + 7, 2, 2);
      }
      if (a.hp > 1) px("#FFD84D", x + 2, y - 2, 8, 1);
    }

    function drawSpace() {
      const sx = shake > 0 ? hp(rnd(-2.2, 2.2)) : 0;
      ctx.setTransform(S, 0, 0, S, 0, 0); ctx.imageSmoothingEnabled = false;
      ctx.save(); ctx.translate(sx, 0);
      /* Tiefes All mit vertikalem Sternenfeld & Nebel */
      for (let i = 0; i < 6; i++) px(mix("#040314", "#180D45", i / 5), -4, i * 23, W + 8, 24);
      px("rgba(120,40,220,.14)", 18, ((spScroll * .18) % (H + 60)) - 30, 84, 24);
      px("rgba(0,200,255,.1)", 140, ((spScroll * .14 + 70) % (H + 60)) - 30, 76, 20);
      /* Driftender Planet */
      const py = ((spScroll * .12) % (H + 70)) - 35;
      circle(42, py, 13, "#7B4A9E"); px("#5B337A", 30, py - 3, 24, 3); px("#D4A8FF", 25, py + 1, 34, 1.5, .75);
      for (const st of spStars) {
        const tw = .55 + .45 * Math.sin(t * 4 + st.ph);
        px(st.s > 1 ? "#E0F4FF" : "#FFF8D6", st.x, st.y, st.s, boosting ? st.s * 3.5 : st.s, tw);
      }
      if (rushT > 0) px(`rgba(255,216,77,${(.14 + .06 * Math.sin(t * 8)).toFixed(2)})`, -4, 0, W + 8, H);
      if (boosting) px(`rgba(255,43,214,${(.1 + .05 * Math.sin(t * 14)).toFixed(2)})`, -4, 0, W + 8, H);

      /* Warp-Tor am Ende des Space-Levels */
      if (spGate) {
        const gx = spGate.x, gy = spGate.y, r = 14 + Math.sin(t * 9) * 2;
        ctx.strokeStyle = "#00E5FF"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(gx, gy, r + 8, r * .6, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = "#FFD84D"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(gx, gy, r + 2, r * .38, 0, 0, Math.PI * 2); ctx.stroke();
        circle(gx, gy, 5, "#FFFFFF");
      }

      /* Bonus-UFO */
      if (spUfo) {
        const ux = Math.round(spUfo.x), uy = Math.round(spUfo.y);
        px("#FF2BD6", ux + 2, uy + 3, 14, 4); px("#00E5FF", ux + 5, uy, 8, 4);
        px("#FFD84D", ux + 3 + (Math.floor(t * 10) % 3) * 4, uy + 4, 2, 2);
        px("#FFFFFF", ux + 7, uy + 1, 3, 1);
      }

      /* Aliens */
      for (const a of spAliens) drawSpaceAlien(a);

      /* Fallende Münzen / Herzen / Power-ups */
      for (const d of spDrops) {
        const dx = Math.round(d.x), dy = Math.round(d.y);
        if (d.k === "coin") {
          px("#FFFFFF", dx - 3, dy - 3, 7, 7); px("#FFD84D", dx - 2, dy - 2, 5, 5); px("#FFF3B0", dx - 1, dy - 1, 1, 2);
        } else if (d.k === "heart") {
          px("#FFFFFF", dx - 5, dy - 4, 11, 10); px("#E8334F", dx - 4, dy - 3, 4, 4); px("#E8334F", dx + 1, dy - 3, 4, 4); px("#E8334F", dx - 4, dy, 9, 3); px("#E8334F", dx - 2, dy + 3, 5, 2);
        } else {
          drawPU(d.ty, dx - 5, dy - 5, true);
        }
      }

      /* Laser-Schüsse */
      for (const b of spShots) {
        px("#FFFFFF", b.x - 1, b.y - 3, 2, 6);
        px(b.c || "#00E5FF", b.x - 1.5, b.y - 1, 3, 5, .85);
      }
      for (const e of spEshots) {
        px("#FF4D6D", e.x - 2, e.y - 2, 4, 6);
        px("#FFFFFF", e.x - .5, e.y - 1, 1.5, 4);
      }

      /* Partikel */
      for (const d of dust) px(d.c || "#00E5FF", d.x, d.y, 1.5, 1.5);

      /* Space-Pferd (aktueller Skin nach oben gedreht + Astronauten-Helm + Raketendüsen!) */
      const blink = invuln > 0 && Math.floor(t * 16) % 2 === 0;
      const pyH = H - 22;
      if (hs) {
        const frame = Math.floor(t * 8) % 2;
        const tilt = Math.max(-.22, Math.min(.22, spVx * .0011));
        ctx.save();
        if (blink) ctx.globalAlpha = .35;
        /* Raketen-Flammen unter dem Space-Pferd */
        const flH = (boosting ? 10 : 6) + Math.floor(t * 24) % 4;
        px("#FF7A00", spX - 7, pyH + 9, 3, flH); px("#FFD84D", spX - 6, pyH + 9, 1.5, flH - 2);
        px("#FF7A00", spX + 4, pyH + 9, 3, flH); px("#FFD84D", spX + 5, pyH + 9, 1.5, flH - 2);
        if (boosting) px("#FF6EC7", spX - 2, pyH + 10, 4, flH + 2);

        ctx.translate(hp(spX), hp(pyH));
        ctx.rotate(tilt);
        /* Raketen-Flügel / Booster-Pods */
        px("#E2E8F0", -13, 1, 5, 9); px("#00E5FF", -12, 2, 2, 5);
        px("#E2E8F0", 8, 1, 5, 9); px("#00E5FF", 10, 2, 2, 5);
        /* Pferd-Sprite nach oben gerichtet (-90°) */
        ctx.save();
        ctx.rotate(-Math.PI / 2);
        if (fx.star > 0 && Math.floor(t * 12) % 2) ctx.globalAlpha *= .7;
        ctx.drawImage(hs[frame], -15, -13, 30, 24);
        ctx.restore();
        /* Gläserner Astronauten-Helm um den Pferdekopf oben */
        ctx.fillStyle = "rgba(155, 235, 255, .36)";
        ctx.beginPath(); ctx.arc(0, -11, 8, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#C8F5FF"; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(0, -11, 8, 0, Math.PI * 2); ctx.stroke();
        px("#FFFFFF", -4.5, -15.5, 3, 1.5);
        /* Mündungsblitz der Laserkanone */
        if (spFlash > 0) { circle(0, -19, 3, "#FFFFFF"); circle(0, -19, 2, "#00E5FF"); }
        ctx.restore();
      }
      if (shield && mode === "run") { ctx.strokeStyle = `rgba(110,170,255,${(.6 + .25 * Math.sin(t * 6)).toFixed(2)})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(spX, pyH - 2, 18, 0, Math.PI * 2); ctx.stroke(); }
      if (fx.star > 0 && mode === "run") for (let i = 0; i < 4; i++) { const a = t * 5 + i * 1.57; px(["#FFD84D", "#F386A1", "#5CE0A8", "#8EC5FF"][i], spX + Math.cos(a) * 18, pyH - 2 + Math.sin(a) * 16, 2, 2); }

      ctx.font = "bold 8px monospace"; ctx.textBaseline = "top";
      for (const p of pops) { ctx.fillStyle = "#1E1E1E"; ctx.fillText(p.s, Math.round(p.x) + 1, Math.round(p.y) + 1); ctx.fillStyle = p.c || "#FFD84D"; ctx.fillText(p.s, Math.round(p.x), Math.round(p.y)); }
      if (portal > 0) px(`rgba(255,255,255,${Math.min(.85, portal * 1.6).toFixed(2)})`, -4, 0, W + 8, H);

      /* HUD im Spielfeld */
      ctx.fillStyle = "rgba(12,12,28,.72)"; ctx.fillRect(4, 4, 86, 11); ctx.fillStyle = "#00E5FF"; ctx.fillText(`LVL ${lvl} · SPACE`, 7, 6);
      const gp = Math.max(0, Math.min(1, 1 - (goalAt - rt) / BLEN));
      px("rgba(20,20,38,.7)", 4, 16, 86, 3); px("#00E5FF", 4, 16, Math.round(86 * gp), 3);
      if (boosting) {
        ctx.fillStyle = "#FF2BD6"; ctx.fillRect(94, 4, 56, 11);
        ctx.fillStyle = "#FFF"; ctx.fillText("⚡ 3× LASER", 97, 6);
      } else if (combo >= 2) {
        ctx.fillStyle = "#1E1E1E"; ctx.fillRect(94, 4, 48, 11);
        ctx.fillStyle = "#FFD84D"; ctx.fillText(`COMBO ×${combo}`, 97, 6);
      }
      let ix = W - 16;
      for (const k of ["star", "magnet", "dbl"]) if (fx[k] > 0) {
        const blinkPu = fx[k] < 2 && Math.floor(t * 8) % 2;
        if (!blinkPu) drawPU(k, ix, 4, false);
        px("#1E1E1E", ix, 16, 11, 2); px("#FFD84D", ix, 16, Math.round(11 * Math.min(1, fx[k] / (k === "star" ? 6 : k === "magnet" ? 9 : 12))), 2);
        ix -= 15;
      }
      if (shield) drawPU("shield", ix, 4, false);

      if (bannerT > 0) {
        ctx.textAlign = "center"; ctx.font = "bold 11px monospace";
        ctx.fillStyle = "#1E1E1E"; ctx.fillText(bannerTxt + "!", W / 2 + 1, 29);
        ctx.fillStyle = bannerCol; ctx.fillText(bannerTxt + "!", W / 2, 28);
        ctx.textAlign = "left"; ctx.font = "bold 8px monospace";
      }
      for (const c of conf) px(c.c, c.x, c.y, 2, 2);
      ctx.restore();
    }


    /* ── Splash-Screen (Startbild) im Cyber-Look: doppelte Auflösung (480 × 270), alles per Code gezeichnet ── */
    function drawSplashPixel() {
      const SW = 480, SH = 270, HZ = 170, K = (W * S) / SW;    /* gezeichnet in 480 × 270, skaliert auf die Canvas-Größe */
      ctx.setTransform(K, 0, 0, K, 0, 0); ctx.imageSmoothingEnabled = false;
      const R = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
      /* Nachthimmel in Bändern mit Dithering */
      const SKY = ["#05010F", "#0B0322", "#140636", "#200A4A", "#33105C", "#4C1669", "#6A1C73", "#8E2378"];
      const bh = Math.ceil(HZ / SKY.length);
      for (let i = 0; i < SKY.length; i++) {
        R(SKY[i], 0, i * bh, SW, bh);
        if (i + 1 < SKY.length) for (let y = i * bh + bh - 4; y < i * bh + bh; y += 2) for (let x = (y / 2) % 2 ? 0 : 2; x < SW; x += 4) R(SKY[i + 1], x, y, 2, 2);
      }
      for (let i = 0; i < 40; i++) { const x = hash(i * 3.1) * SW, y = hash(i * 7.7) * 110; if (Math.sin(t * 3 + i) > 0) R(i % 3 ? "#E9F4FF" : "#00E5FF", x, y, 2, 2); }
      /* Neon-Sonne mit Scan-Streifen */
      const sx = 240, sy = HZ, sr = 78;
      for (let y = -sr; y <= 0; y += 2) {
        const w = Math.floor(Math.sqrt(sr * sr - y * y)), k = (y + sr) / sr;
        const gap = y > -34 && Math.floor((y - t * 12) / 7) % 2 === 0;
        if (!gap) R(k < .35 ? "#FFE66B" : k < .6 ? "#FF9A4D" : k < .8 ? "#FF4FA3" : "#D61FD6", sx - w, sy + y, w * 2, 2);
      }
      /* Skyline mit Neon-Fenstern und blinkenden Antennen */
      for (let i = 0; i < 16; i++) {
        const bw = 22 + Math.floor(hash(i + 3) * 18), x = i * 31 - 8, h = (Math.abs(x + bw / 2 - 240) < 100 ? 10 : 34) + Math.floor(hash(i + 9) * (Math.abs(x + bw / 2 - 240) < 100 ? 22 : 58)), y = HZ - h;
        R("#0D0420", x, y, bw, h); R(hash(i) > .5 ? "#00E5FF" : "#FF2BD6", x, y, bw, 2);
        for (let wy = y + 6; wy < HZ - 4; wy += 6) for (let wx = x + 3; wx < x + bw - 3; wx += 5) if (hash(i * 31 + wx * 3 + wy * 7) > .62) R(hash(wx + wy) > .5 ? "#FF6EC7" : "#4DE8FF", wx, wy, 2, 2);
        if (i % 4 === 1) { R("#0D0420", x + bw / 2, y - 12, 2, 12); if (Math.floor(t * 2 + i) % 2) R("#FF2B4D", x + bw / 2 - 1, y - 14, 4, 4); }
      }
      /* Boden: Synthwave-Gitter, läuft auf die Kamera zu */
      R("#0A0218", 0, HZ, SW, SH - HZ); R("#FF2BD6", 0, HZ, SW, 2);
      for (let k = -12; k <= 12; k++) { const x0 = SW / 2 + k * 14, x1 = SW / 2 + k * 90; for (let y = HZ; y < SH; y += 2) { const f = (y - HZ) / (SH - HZ); R("#7A1FB8", x0 + (x1 - x0) * f, y, 2, 2); } }
      const ph = (t * .9) % 1;
      for (let n = 0; n < 9; n++) { const f = Math.pow((n + ph) / 9, 2.2), y = Math.round((HZ + f * (SH - HZ)) / 2) * 2; R(n > 6 ? "#FF6EC7" : "#C02BD6", 0, y, SW, 2); }
      /* Neon-Hürde rollt durch, das Pferd springt darüber */
      const G = 236, HX = 70, hx = SW + 60 - ((t * 230) % (SW + 160));
      const u = Math.max(0, Math.min(1, (HX + 110 - hx) / 190)), lift = (hx < HX + 110 && hx > HX - 80) ? 4 * u * (1 - u) * 34 : 0;
      { const x = Math.round(hx / 2) * 2, gl = .5 + .5 * Math.sin(t * 10);
        R("#00E5FF", x - 2, G - 36, 4, 36); R("#00E5FF", x + 34, G - 36, 4, 36);
        for (let j = 0; j < 2; j++) { R(`rgba(255,43,214,${(.35 + gl * .3).toFixed(2)})`, x - 4, G - 34 + j * 14 - 2, 44, 10); R("#FF2BD6", x, G - 34 + j * 14, 36, 4); R("#FFFFFF", x, G - 34 + j * 14, 36, 1); } }
      const glitchH = Math.floor(t * 7) % 23 === 0;
      /* Pferd mit Neon-Spur */
      if (hs) {
        const fr = lift > 0 ? 0 : Math.floor(t * 10) % 2, py = G - 112 + 2 - Math.round(lift / 2) * 2, ang = lift > 0 ? -Math.cos(u * Math.PI) * .14 : 0;
        for (let i = 0; i < 4; i++) { const y = py + 46 + i * 9; R(i % 2 ? "rgba(0,229,255,.75)" : "rgba(255,43,214,.75)", 0, y, 58 - i * 8, 3); }
        R("rgba(255,43,214,.35)", 30, G + 2, Math.max(50, 120 - lift), 4);
        ctx.save(); ctx.translate(26 + 72, py + 56); ctx.rotate(ang);
        if (glitchH) { ctx.globalAlpha = .6; ctx.drawImage(hs[fr], -80, -56, 144, 112); ctx.globalAlpha = 1; }   /* kurzer Glitch-Versatz */
        ctx.drawImage(hs[fr], -72, -56, 144, 112); ctx.restore();
      }
      /* Pixelschrift-Helfer */
      const text = (str, cx, y, sc, fill, opts = {}) => {
        const chars = [...str], adv = 6 * sc, w0 = chars.length * adv - sc, x0 = Math.round(cx - w0 / 2);
        const pass = (dx, dy, colFn, grow) => chars.forEach((ch, i) => {
          const g = GLYPH[ch] || GLYPH[" "], by = y + (opts.wave ? Math.round(Math.sin(t * 4 + i * .7) * 1.5) * 2 : 0);
          for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (g[r][c]) R(colFn(r), x0 + i * adv + c * sc + dx - grow, by + r * sc + dy - grow, sc + grow * 2, sc + grow * 2);
        });
        if (opts.split) { pass(-opts.split, 0, () => "#00E5FF", 0); pass(opts.split, 0, () => "#FF2BD6", 0); }
        if (opts.out) pass(0, 0, () => opts.out, 2);
        pass(0, 0, typeof fill === "function" ? fill : () => fill, 0);
        return w0;
      };
      /* Titel mit RGB-Versatz und gelegentlichem Glitch */
      const glitch = Math.floor(t * 7) % 23 === 0;
      const grad = (r) => ["#FFFFFF", "#E6FDFF", "#BFF8FF", "#7FF0FF", "#4DE8FF", "#2BD3FF", "#1FB8FF"][r];
      text(GAME_NAME, SW / 2 + (glitch ? 6 : 0), 14, 7, grad, { split: glitch ? 6 : 3, out: "#0B0322", wave: true });
      if (glitch) { const gy = 14 + Math.floor(hash(Math.floor(t * 7)) * 40); ctx.drawImage(cv, 0, gy * K, SW * K, 6 * K, -10, gy, SW, 6); }
      text("PRESENTED BY HERR BRAND", SW / 2, 74, 2, "#FF6EC7", { out: "#0B0322" });
      /* Holo-Karte mit Pixel-Porträt */
      const cx = 368, cy = 96, cs = 3, cw = 32 * cs, ch = FACE.length * cs;
      R("rgba(0,229,255,.25)", cx - 8, cy - 8, cw + 16, ch + 16);
      R("#00E5FF", cx - 4, cy - 4, cw + 8, ch + 8); R("#0B0322", cx - 2, cy - 2, cw + 4, ch + 4);
      if (BRAND_PORTRAIT.complete && BRAND_PORTRAIT.naturalWidth) { ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(BRAND_PORTRAIT, cx, cy, cw, ch); ctx.restore(); }
      else for (let y = 0; y < FACE.length; y++) for (let x = 0; x < 32; x++) { const c = FACE_PAL[FACE[y][x]]; if (c) R(c, cx + x * cs, cy + y * cs, cs, cs); }
      const scan = (t * 60) % (ch + 20) - 10; R("rgba(0,229,255,.22)", cx, cy + scan, cw, 4);
      R("#FF2BD6", cx - 4, cy - 4, 14, 4); R("#FF2BD6", cx - 4, cy - 4, 4, 14); R("#FF2BD6", cx + cw - 10, cy + ch, 14, 4); R("#FF2BD6", cx + cw, cy + ch - 10, 4, 14);
      /* Scanlines über allem */
      for (let y = 0; y < SH; y += 4) R("rgba(0,0,0,.16)", 0, y, SW, 1);
      /* Startknopf + Rekord */
      if (Math.floor(t * 2.2) % 3) {
        const lbl = "TIPPEN ZUM STARTEN", tw = [...lbl].length * 12 + 20, bx = SW / 2 - tw / 2, by = 242;
        R("rgba(0,229,255,.3)", bx - 6, by - 6, tw + 12, 34); R("#00E5FF", bx - 2, by - 2, tw + 4, 26); R("#0B0322", bx, by, tw, 22);
        text(lbl, SW / 2, by + 4, 2, "#E6FDFF");
      }
      if (best > 0) { text("REKORD", 40, 6, 2, "#FFE66B", { out: "#0B0322" }); text(String(best), 40, 24, 2, "#FFE66B", { out: "#0B0322" }); }
    }
    function drawSplash() {
      if (!DUELL.every((im) => im.complete && im.naturalWidth)) { drawSplashPixel(); return; }
      const SW = 480, SH = 270, K = (W * S) / SW, P = 3.6, ph = (t % P) / P;      /* ein Durchlauf: Fäuste → Wurf → Treffer */
      ctx.setTransform(K, 0, 0, K, 0, 0);
      const R = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
      const mix = Math.max(0, Math.min(1, (ph - .46) / .06));                      /* kurzes Überblenden = der Arm schnellt vor */
      const hit = ph > .62 && ph < .72 ? 1 - (ph - .62) / .1 : 0;                  /* Einschlag: Blitz + Wackeln */
      const zoomA = 1 + ph * .09, zoomB = 1.1 - Math.max(0, ph - .5) * .12;
      const shk = hit * 5;
      const dx = shk ? (hash(Math.floor(t * 40)) - .5) * shk : 0, dy = shk ? (hash(Math.floor(t * 40) + 9) - .5) * shk : 0;
      const place = (im, z, a) => {
        const iw = im.naturalWidth, ih = im.naturalHeight, h = SW * ih / iw * z, w = SW * z;
        ctx.globalAlpha = a; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
        ctx.drawImage(im, (SW - w) / 2 + dx, (SH - h) / 2 + 14 + dy, w, h); ctx.globalAlpha = 1;
      };
      R("#05010F", 0, 0, SW, SH);
      place(DUELL[0], zoomA, 1); if (mix > 0) place(DUELL[1], zoomB, mix);
      /* Funken und Glut, steigen auf; beim Wurf zusätzlich Feuer-Schweif von der Hand zum Pferd */
      ctx.imageSmoothingEnabled = false;
      for (let i = 0; i < 46; i++) {
        const sp = .35 + hash(i * 1.7) * .9, f = (t * sp + hash(i)) % 1, x = hash(i * 5.3) * SW + Math.sin(t * 2 + i) * 6, y = SH - f * (SH + 20);
        R(i % 3 ? "#FFB347" : "#FF4FA3", x, y, 2, 2);
      }
      if (hit > 0) { ctx.fillStyle = `rgba(255,240,200,${(hit * .55).toFixed(2)})`; ctx.fillRect(0, 0, SW, SH); }
      /* Abdunklung oben/unten für Lesbarkeit */
      let g = ctx.createLinearGradient(0, 0, 0, 70); g.addColorStop(0, "rgba(5,1,15,.75)"); g.addColorStop(1, "rgba(5,1,15,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, SW, 70);
      g = ctx.createLinearGradient(0, SH - 70, 0, SH); g.addColorStop(0, "rgba(5,1,15,0)"); g.addColorStop(1, "rgba(5,1,15,.85)"); ctx.fillStyle = g; ctx.fillRect(0, SH - 70, SW, 70);
      /* Pixelschrift-Helfer */
      const text = (str, cx, y, sc, fill, opts = {}) => {
        const chars = [...str], adv = 6 * sc, w0 = chars.length * adv - sc, x0 = Math.round(cx - w0 / 2);
        const pass = (ox, oy, colFn, grow) => chars.forEach((ch, i) => {
          const gl = GLYPH[ch] || GLYPH[" "], by = y + (opts.wave ? Math.round(Math.sin(t * 4 + i * .7) * 1.5) * 2 : 0);
          for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (gl[r][c]) R(colFn(r), x0 + i * adv + c * sc + ox - grow, by + r * sc + oy - grow, sc + grow * 2, sc + grow * 2);
        });
        if (opts.split) { pass(-opts.split, 0, () => "#00E5FF", 0); pass(opts.split, 0, () => "#FF2BD6", 0); }
        if (opts.out) pass(0, 0, () => opts.out, 2);
        pass(0, 0, typeof fill === "function" ? fill : () => fill, 0);
        return w0;
      };
      const glitch = Math.floor(t * 7) % 23 === 0;
      const grad = (r) => ["#FFFFFF", "#E6FDFF", "#BFF8FF", "#7FF0FF", "#4DE8FF", "#2BD3FF", "#1FB8FF"][r];
      text(GAME_NAME, SW / 2 + (glitch ? 6 : 0), 8, 5, grad, { split: glitch ? 6 : 3, out: "#0B0322", wave: true });
      text("PRESENTED BY HERR BRAND", SW / 2, 48, 2, "#FF6EC7", { out: "#0B0322" });
      for (let y = 0; y < SH; y += 4) R("rgba(0,0,0,.12)", 0, y, SW, 1);
      if (Math.floor(t * 2.2) % 3) {
        const lbl = "TIPPEN ZUM STARTEN", tw = [...lbl].length * 12 + 20, bx = SW / 2 - tw / 2, by = 240;
        R("rgba(0,229,255,.3)", bx - 6, by - 6, tw + 12, 34); R("#00E5FF", bx - 2, by - 2, tw + 4, 26); R("#0B0322", bx, by, tw, 22);
        text(lbl, SW / 2, by + 4, 2, "#E6FDFF");
      }
      if (best > 0) { text("REKORD " + best, 410, 6, 2, "#FFE66B", { out: "#0B0322" }); }
    }
    function draw() {
      if (mode === "ready") { drawSplash(); return; }
      if (inSpace && mode === "run") { drawSpace(); return; }
      const sx = shake > 0 ? hp(rnd(-2.2, 2.2)) : 0;
      ctx.setTransform(S, 0, 0, S, 0, 0); ctx.imageSmoothingEnabled = false;
      ctx.save(); ctx.translate(sx, 0);
      /* Weicher 6-Bänder-Pixelhimmel */
      for (let i = 0; i < 6; i++) px(mix(skyA, skyB, i / 5), -4, i * 19, W + 8, 20);
      drawWorld(world);
      if (rushT > 0) px(`rgba(255,216,77,${(.18 + .08 * Math.sin(t * 8)).toFixed(2)})`, -4, 0, W + 8, GROUND);
      if (boosting) px(`rgba(255,110,199,${(.1 + .05 * Math.sin(t * 14)).toFixed(2)})`, -4, 0, W + 8, GROUND);
      drawGround(world);
      for (const o of things) if (o.k === "pit" && o.x < W + 4) drawPit(o);
      for (const o of things) if (o.x < W + 4) drawThing(o);
      if (boss) drawBoss();
      /* Portal-Warp-Blitz zwischen Ein- und Ausstiegshöhe */
      if (warpFx) {
        const al = Math.min(1, warpFx.l * 3);
        const y0 = Math.min(warpFx.y1, warpFx.y2), y1 = Math.max(warpFx.y1, warpFx.y2);
        px("#00C8FF", warpFx.x - 3, y0, 3, Math.max(6, y1 - y0), al * .75);
        px("#FF7A00", warpFx.x, y0, 3, Math.max(6, y1 - y0), al * .75);
        px("#FFFFFF", warpFx.x - 1, y0, 2, Math.max(6, y1 - y0), al);
      }
      /* Tempolinien (bei hohem Tempo oder aktivem Boost) */
      if (mode === "run" && (speed > 135 || boosting)) {
        const cntL = boosting ? 9 : 5;
        for (let i = 0; i < cntL; i++) {
          const y = 16 + ((i * 37 + Math.floor(t * 11) * 13) % 86);
          const x = ((i * 91 - t * speed * (boosting ? 2.4 : 1.4)) % W + W) % W;
          px(boosting ? "rgba(255,216,77,.65)" : "rgba(255,255,255,.45)", x, y, boosting ? 24 : 14, 1);
        }
      }
      for (const d of dust) px(d.c || (world === 4 ? "#C9CDE0" : world === 6 ? "#FF8C42" : "#F2DDB6"), d.x, d.y - 1, 1.5, 1.5);
      /* Pferd */
      const frame = (!onGround || mode !== "run") ? 0 : (Math.floor(t * (6 + (speed * (boosting ? 1.4 : 1)) / 26)) % 2);
      const blink = invuln > 0 && Math.floor(t * 18) % 2 === 0;
      if (hs && !blink) {
        const sliding = slideT > 0 && onGround;
        const ang = onGround ? (boosting ? -.05 : 0) : Math.max(-.15, Math.min(.24, vy / 1050));
        const sq = sliding ? .55 : landT > 0 ? 1 - landT * 1.15 : (!onGround && vy < -120) ? 1.08 : 1;
        /* Regenbogen- oder Boost-Nachleuchten */
        if (fx.star > 0 || boosting) {
          ctx.globalAlpha = .3;
          ctx.drawImage(hs[frame], HORSE_X + hxo - 6, hp(GROUND - 27 + hy), 36, 28);
          ctx.globalAlpha = 1;
        }
        if (fx.star > 0 && Math.floor(t * 12) % 2) ctx.globalAlpha = .65;
        ctx.save(); ctx.translate(HORSE_X + hxo + 18, hp(GROUND - 27 + hy) + 28); ctx.rotate(ang); ctx.scale(1 + (1 - sq) * .45, sq);
        ctx.drawImage(hs[frame], -18, -28, 36, 28); ctx.restore(); ctx.globalAlpha = 1;
        if (sliding && Math.random() < .65) addDust(HORSE_X + 30 + hxo, GROUND, rnd(-64, -20), rnd(-20, -4), .24);
        if (slamming && !onGround) px("#8EC5FF", HORSE_X + 12 + hxo, GROUND - 2 + hy, 16, 2, .85);
      }
      if (shield && mode === "run") { ctx.strokeStyle = `rgba(110,170,255,${(.55 + .25 * Math.sin(t * 6)).toFixed(2)})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(HORSE_X + hxo + 19, GROUND - 13 + hy, 19, 0, Math.PI * 2); ctx.stroke(); }
      if (fx.star > 0 && mode === "run") for (let i = 0; i < 4; i++) { const a = t * 5 + i * 1.57; px(["#FFD84D", "#F386A1", "#5CE0A8", "#8EC5FF"][i], HORSE_X + hxo + 19 + Math.cos(a) * 20, GROUND - 13 + hy + Math.sin(a) * 14, 2, 2); }
      if (!falling) px("rgba(30,30,30,.28)", HORSE_X + 6 + hxo / 2, GROUND + 1, Math.max(8, 24 + Math.round(Math.min(0, hy) / 4)), 2);

      ctx.font = "bold 8px monospace"; ctx.textBaseline = "top";
      for (const p of pops) { ctx.fillStyle = "#1E1E1E"; ctx.fillText(p.s, Math.round(p.x) + 1, Math.round(p.y) + 1); ctx.fillStyle = p.c || "#FFD84D"; ctx.fillText(p.s, Math.round(p.x), Math.round(p.y)); }
      if (portal > 0) px(`rgba(255,255,255,${Math.min(.85, portal * 1.6).toFixed(2)})`, -4, 0, W + 8, H);

      /* HUD im Spielfeld */
      if (mode === "run") {
        ctx.fillStyle = "rgba(20,20,24,.62)"; ctx.fillRect(4, 4, 86, 11); ctx.fillStyle = "#fff"; ctx.fillText(`LVL ${lvl} · ${WORLDS[world].short}`, 7, 6);
        const gp = Math.max(0, Math.min(1, 1 - (goalAt - rt) / BLEN));
        px("rgba(20,20,24,.6)", 4, 16, 86, 3); px("#5CE0A8", 4, 16, Math.round(86 * gp), 3);
        if (boosting) {
          ctx.fillStyle = "#FF2BD6"; ctx.fillRect(94, 4, 52, 11);
          ctx.fillStyle = "#FFF"; ctx.fillText("⚡ 2× AN", 97, 6);
        } else if (combo >= 2) {
          ctx.fillStyle = "#1E1E1E"; ctx.fillRect(94, 4, 48, 11);
          ctx.fillStyle = "#FFD84D"; ctx.fillText(`COMBO ×${combo}`, 97, 6);
        }
        let ix = W - 16;
        for (const k of ["star", "magnet", "dbl"]) if (fx[k] > 0) {
          const blinkPu = fx[k] < 2 && Math.floor(t * 8) % 2;
          if (!blinkPu) drawPU(k, ix, 4, false);
          px("#1E1E1E", ix, 16, 11, 2); px("#FFD84D", ix, 16, Math.round(11 * Math.min(1, fx[k] / (k === "star" ? 6 : k === "magnet" ? 9 : 12))), 2);
          ix -= 15;
        }
        if (shield) drawPU("shield", ix, 4, false);
      }
      if (mode === "run" && zoneT > 0) {
        const al = Math.min(1, zoneT / 1.4);
        px(`rgba(255,255,255,${(.12 * al).toFixed(2)})`, 0, 22, Math.round(W * .35), GROUND - 22);
        px(`rgba(30,30,30,${(.3 * al).toFixed(2)})`, Math.round(W * .35), 22, 1, GROUND - 22);
        ctx.globalAlpha = al; ctx.textAlign = "center"; ctx.fillStyle = "#1E1E1E";
        ctx.fillText("↓ RUTSCHEN", W * .175 + 1, GROUND - 13); ctx.fillText("↑ SPRINGEN", W * .675 + 1, GROUND - 13);
        ctx.fillStyle = "#fff"; ctx.fillText("↓ RUTSCHEN", W * .175, GROUND - 14); ctx.fillText("↑ SPRINGEN", W * .675, GROUND - 14);
        ctx.textAlign = "left"; ctx.globalAlpha = 1;
      }
      if (bannerT > 0 && mode === "run") {
        ctx.textAlign = "center"; ctx.font = "bold 11px monospace";
        ctx.fillStyle = "#1E1E1E"; ctx.fillText(bannerTxt + "!", W / 2 + 1, 29);
        ctx.fillStyle = bannerCol; ctx.fillText(bannerTxt + "!", W / 2, 28);
        ctx.textAlign = "left"; ctx.font = "bold 8px monospace";
      }
      for (const c of conf) px(c.c, c.x, c.y, 2, 2);
      if (mode !== "run") {
        px("rgba(20,20,26,.68)", 0, 34, W, 48);
        ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "bold 12px monospace";
        ctx.fillText(mode === "ready" ? "HÜRDENRITT 2.0" : newBest ? "NEUER REKORD!" : "ABGEWORFEN!", W / 2, 40);
        ctx.font = "bold 8px monospace";
        ctx.fillText(mode === "ready" ? "↑ Springen · ↓ Rutschen/Stampfen · ⚡ Boost (2×)" : `${score} Punkte · Level ${lvl} · Rekord ${best}`, W / 2, 56);
        ctx.fillText(mode === "ready" ? "7 Welten · Portale · Space-Pferd · Skins" : "tippen = nochmal", W / 2, 68);
        ctx.textAlign = "left";
      }
      ctx.restore();
    }

    function frameLoop(now) {
      if (!alive) return;
      if (!cv.isConnected) { stop(); return; }
      const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      update(dt); draw();
      raf = requestAnimationFrame(frameLoop);
    }

    /* Steuerung: Multitouch über Canvas + große Arcade-Knöpfe + Tastatur */
    const swipes = new Map();
    const cvToX = (e) => { const r = cv.getBoundingClientRect(); return r.width > 0 ? ((e.clientX - r.left) / r.width) * W : W / 2; };
    const blurBtn = () => { const a = document.activeElement; if (a && a.tagName === "BUTTON" && a.blur) a.blur(); };
    const onCvDown = (e) => {
      e.preventDefault(); blurBtn();
      if (inSpace && mode === "run") { spDragPid = e.pointerId; spDragX = cvToX(e); fireSpaceShot(true); return; }
      const r = cv.getBoundingClientRect(), left = mode === "run" && r.width > 0 && (e.clientX - r.left) < r.width * .35;
      swipes.set(e.pointerId, { y: e.clientY, done: left });
      if (left) { slidePids.add(e.pointerId); startSlide(); }
      else { jumpPids.add(e.pointerId); startJump(); }
    };
    const onCvMove = (e) => {
      if (inSpace && mode === "run" && e.pointerId === spDragPid) { spDragX = cvToX(e); return; }
      const sw = swipes.get(e.pointerId);
      if (sw && !sw.done && mode === "run" && e.clientY - sw.y > 20) {
        sw.done = true;
        if (jumpPids.delete(e.pointerId)) releaseJump();
        slidePids.add(e.pointerId); startSlide();
      }
    };
    const onPtrEnd = (e) => {
      swipes.delete(e.pointerId);
      leftPids.delete(e.pointerId); rightPids.delete(e.pointerId);
      if (e.pointerId === spDragPid) { spDragPid = null; spDragX = null; }
      if (jumpPids.delete(e.pointerId) && !isJumpDown()) releaseJump();
      if (slidePids.delete(e.pointerId) && !isSlideDown()) releaseSlide();
    };
    const onBtnJumpDown = (e) => {
      e.preventDefault(); blurBtn();
      if (inSpace && mode === "run") { rightPids.add(e.pointerId); return; }
      jumpPids.add(e.pointerId); startJump();
    };
    const onBtnSlideDown = (e) => {
      e.preventDefault(); blurBtn();
      if (inSpace && mode === "run") { leftPids.add(e.pointerId); return; }
      slidePids.add(e.pointerId); startSlide();
    };
    const onBtnBoostDown = (e) => { e.preventDefault(); blurBtn(); toggleBoost(); };

    const typing = (e) => /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || "") || (e.code === "Space" && mode !== "run" && (e.target || {}).tagName === "BUTTON" && !(e.target.closest && e.target.closest("#gPad")));
    const onKey = (e) => {
      if (!cv.isConnected || typing(e)) return;
      if (e.code === "ArrowLeft" || e.code === "KeyA") { if (inSpace) { e.preventDefault(); keyLeft = true; } }
      else if (e.code === "ArrowRight" || e.code === "KeyD") {
        if (inSpace) { e.preventDefault(); keyRight = true; }
        else if (e.code === "ArrowRight") { e.preventDefault(); if (!e.repeat) toggleBoost(); }
      }
      else if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") { e.preventDefault(); if (!e.repeat) { keyJump = true; startJump(); } }
      else if (e.code === "ArrowDown" || e.code === "KeyS") { e.preventDefault(); if (!e.repeat) { keySlide = true; startSlide(); } }
      else if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyE") { e.preventDefault(); if (!e.repeat) toggleBoost(); }
    };
    const onKeyUp = (e) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") keyLeft = false;
      else if (e.code === "ArrowRight" || e.code === "KeyD") keyRight = false;
      else if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") { keyJump = false; if (!isJumpDown()) releaseJump(); }
      else if (e.code === "ArrowDown" || e.code === "KeyS") { keySlide = false; if (!isSlideDown()) releaseSlide(); }
    };

    cv.addEventListener("pointerdown", onCvDown);
    cv.addEventListener("pointermove", onCvMove);
    if (btnJump) btnJump.addEventListener("pointerdown", onBtnJumpDown);
    if (btnSlide) btnSlide.addEventListener("pointerdown", onBtnSlideDown);
    if (btnBoost) btnBoost.addEventListener("pointerdown", onBtnBoostDown);
    window.addEventListener("pointerup", onPtrEnd);
    window.addEventListener("pointercancel", onPtrEnd);
    document.addEventListener("keydown", onKey);
    document.addEventListener("keyup", onKeyUp);
    drawHearts(); paintBoostUI();
    raf = requestAnimationFrame(frameLoop);

    function stop() {
      alive = false; cancelAnimationFrame(raf);
      cv.removeEventListener("pointerdown", onCvDown); cv.removeEventListener("pointermove", onCvMove);
      if (btnJump) btnJump.removeEventListener("pointerdown", onBtnJumpDown);
      if (btnSlide) btnSlide.removeEventListener("pointerdown", onBtnSlideDown);
      if (btnBoost) btnBoost.removeEventListener("pointerdown", onBtnBoostDown);
      window.removeEventListener("pointerup", onPtrEnd); window.removeEventListener("pointercancel", onPtrEnd);
      document.removeEventListener("keydown", onKey); document.removeEventListener("keyup", onKeyUp);
      if (mode === "run" && score > best) { best = score; lsSet(BEST_KEY, best); }
      if (mode === "run" && score > 0 && opts.onScore) { try { opts.onScore(score); } catch { /* ignorieren */ } }
    }
    stop.rush = startRush;
    return stop;
  }

  window.QuizGame = { html, mount };
})();
