/* ============================================================
   LERNRAUM · Live-Quiz
   Lehrkraft legt einen Raum an, Schüler/innen treten per Code bei,
   Lehrkraft sieht den Fortschritt jedes Spitznamens live (Beamer-Ansicht).
   Backend: Supabase-Funktionen (supabase/quiz.sql). Ohne config.js → Demo-Modus.
   Anleitung: docs/LIVE-QUIZ.md
   ============================================================ */
(() => {
  "use strict";
  const root = document.getElementById("qz");
  /* Selbstheilung bei altem Stylesheet aus dem Browser-Cache (GitHub Pages cached bis ~10 Min.) */
  const CSS_NEED = "37";
  if (getComputedStyle(document.documentElement).getPropertyValue("--quiz-css").trim() !== CSS_NEED) {
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = `quiz.css?fresh=${Date.now()}`; document.head.appendChild(l);
  }
  const CFG = window.QUIZ_CONFIG || {};
  const LIVE = !!(CFG.url && CFG.key);
  const MAX_Q = 40;
  const POLL_T = 2000, POLL_S = 5000;

  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const store = {
    get(k, d = null) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignorieren */ } },
    del(k) { try { localStorage.removeItem(k); } catch { /* ignorieren */ } }
  };
  const rid = (n = 16) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, "0")).join("");
  const norm = (t) => String(t ?? "").replace(/\s+/g, " ").trim().toLowerCase();

  /* Zahleneingabe (Fragetyp "num"): Komma oder Punkt als Dezimalzeichen, Tausenderpunkte („1.250,50“), Einheit darf dabeistehen.
     Liefert mögliche Werte: "1.250" ist mehrdeutig (1250 oder 1,25), dann zählen beide. Gleiche Regeln in supabase/quiz.sql (quiz_num_cands). */
  function numCands(t) {
    let s = String(t ?? "").replace(/[\s'’   ]/g, "").replace(/−/g, "-");
    s = s.replace(/^[^0-9.,+-]+/, "").replace(/[^0-9.,]+$/, "");
    let neg = false;
    if (s[0] === "-") { neg = true; s = s.slice(1); } else if (s[0] === "+") s = s.slice(1);
    if (!/^[0-9.,]+$/.test(s) || !/[0-9]/.test(s)) return [];
    const nd = s.split(".").length - 1, nc = s.split(",").length - 1;
    let out = [];
    if (nd && nc) {
      const dec = s.lastIndexOf(".") > s.lastIndexOf(",") ? "." : ",";
      if ((dec === "." ? nd : nc) > 1) return [];
      out = [s.split(dec === "." ? "," : ".").join("").replace(",", ".")];
    } else if (nc === 1) out = [s.replace(",", ".")];
    else if (nd === 1) out = /^[1-9][0-9]{0,2}\.[0-9]{3}$/.test(s) ? [s.replace(".", ""), s] : [s];
    else if (nd > 1 || nc > 1) { if (/^[0-9]{1,3}([.,][0-9]{3})+$/.test(s)) out = [s.replace(/[.,]/g, "")]; }
    else out = [s];
    return out.map(Number).filter((x) => Number.isFinite(x)).map((x) => (neg ? -x : x));
  }
  const numOk = (q, given) => {
    const a = Number(q.a), d = Math.abs(Number(q.d) || 0), tol = q.dp ? (Math.abs(a) * d) / 100 : d;
    return numCands(given).some((x) => Math.abs(x - a) <= tol + 1e-9 * Math.max(1, Math.abs(a)));
  };
  const fmtNum = (x) => Number(x).toLocaleString("de-DE", { maximumFractionDigits: 10 });
  const withUnit = (v, unit) => (unit ? `${v} ${unit}` : v);
  /* Geldbeträge mit zwei Nachkommastellen (1.062,50 €) */
  const fmtVal = (x, unit) => (/^(€|eur|euro)$/i.test(unit || "") && !Number.isInteger(Number(x)) ? Number(x).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 10 }) : fmtNum(x));
  const numText = (x, unit) => withUnit(fmtVal(x, unit), unit);
  /* Schätzfragen (Slider): Jahreszahlen (1000–2999 ohne Einheit) ohne Tausenderpunkt anzeigen */
  const estVal = (x, unit) => {
    const v = Number(x);
    if (!Number.isFinite(v)) return String(x ?? "");
    if (!unit && Number.isInteger(v) && v >= 1000 && v <= 2999) return String(v);
    return numText(v, unit);
  };
  const estStep = (min, max, step) => {
    const s = Number(step);
    if (Number.isFinite(s) && s > 0) return s;
    const span = Math.abs(Number(max) - Number(min));
    if (!span) return 1;
    const raw = span / 100;
    const pow = Math.pow(10, Math.floor(Math.log10(raw)));
    const f = raw / pow;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * pow;
  };
  /* Richtige Antwort als Text (für Rückmeldung, Rückblick, Lernzettel) */
  const solText = (q, a) => (q.t === "text" ? [].concat(a).join(" / ") : q.t === "num" ? numText(a, q.unit) : q.t === "est" ? estVal(a, q.unit) : q.o[Number(a)]);
  const tolText = (q) => (!Number(q.d) ? "genau" : q.dp ? `± ${fmtNum(q.d)} %` : `± ${numText(q.d, q.unit)}`);

  /* Wertung: Punkte = richtige Antworten + Aufholbonus − Anti-Cheat-Abzüge.
     Bei Gleichstand gewinnt, wer zuerst im Ziel war (ft = Sekunden seit Start bis zur letzten nötigen Antwort; noch nicht im Ziel = hinten).
     Ist auch das gleich (z. B. beide noch unterwegs), zählt die letzte richtige Antwort (lt). */
  const pts = (p) => (p.ok || 0) + (p.bn || 0) - (p.pen || 0);
  const ltv = (p) => (p.lt == null ? 1e9 : p.lt);
  const ftv = (p) => (p.ft == null ? 1e9 : p.ft);
  const ranked = (ps) => [...ps].sort((a, b) => pts(b) - pts(a) || ftv(a) - ftv(b) || ltv(a) - ltv(b) || a.i - b.i);
  const beats = (a, b) => (pts(a) !== pts(b) ? pts(a) > pts(b) : ftv(a) !== ftv(b) ? ftv(a) < ftv(b) : ltv(a) < ltv(b));
  /* Ziel nach X Fragen (leer = alle) und eigene, feste Fragen-Reihenfolge je Person (aus der Spieler-ID, gleich auf Handy und Lehrer-Gerät) */
  const goalOf = (n, g) => (Number(g) > 0 ? Math.min(Number(g), n) : n);
  const goalAuto = (n) => Math.max(1, Math.min(15, Math.ceil((n * 2) / 3)));   /* Vorschlag: zwei Drittel, höchstens 15 */
  function orderFor(seed, n) {
    let h = 2166136261; for (const ch of String(seed)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    const rnd = () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const a = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  /* Fair: Alle bekommen dieselben „Ziel“ Fragen (einmal je Raum zufällig gewählt), jede Person in eigener Reihenfolge */
  /* Reihenfolge: erst die für den Raum ausgewählten g Fragen (für alle dieselben, jede Person in eigener Reihenfolge), danach die übrigen (ebenso) */
  const planFor = (code, pid, n, g) => { const pick = orderFor(`room:${code}`, n); return [...orderFor(pid, g).map((k) => pick[k]), ...orderFor(`${pid}+`, n - g).map((k) => pick[g + k])]; };
  /* Ziel = so viele richtige Antworten (Aufholbonus zählt doppelt). Fertig ist, wer das Ziel erreicht oder alle Fragen beantwortet hat. */
  const progOf = (p) => (p.ok || 0) + (p.bn || 0);
  const END_AT = 5;   /* so viele Personen im Ziel beenden das Rennen */
  const finOf = (p, nAll, g) => progOf(p) >= g || (p.done || 0) >= nAll;
  const fmtT = (s) => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  /* Ergebnisliste nur für den Bildschirm der Lehrkraft (nicht am Beamer): Platz wie in der Siegerehrung, richtige Antworten, Punkte, Zeit */
  function resTable(ps, nAll, n, hide) {
    const extra = ps.some((p) => p.bn || p.pen);
    return `<div class="res-box no-beamer"><table class="res-tab"><thead><tr><th>Platz</th><th>Name</th><th>Richtig</th><th>Beantwortet</th>${extra ? "<th>Punkte</th>" : ""}<th>Zeit</th></tr></thead><tbody>${ranked(ps).map((p, k) => `
      <tr${finOf(p, nAll, n) ? "" : ` class="run"`}><td>${k + 1}.</td><td>${esc(hide ? `SuS ${p.i + 1}` : p.nick)}</td><td><b>${p.ok}</b></td><td>${p.done} von ${nAll}</td>${extra ? `<td>${pts(p)}${p.bn ? ` <small>(+${p.bn} Bonus)</small>` : ""}${p.pen ? ` <small>(−${p.pen})</small>` : ""}</td>` : ""}<td>${p.ft != null ? `im Ziel nach ${fmtT(p.ft)}` : finOf(p, nAll, n) ? "alle Fragen beantwortet, Ziel nicht erreicht" : p.lt != null ? `läuft · letzte richtige ${fmtT(p.lt)}` : "läuft"}</td></tr>`).join("")}</tbody></table>
      <p class="hint">Im Ziel ist, wer ${n} richtige hat (Bonus zählt doppelt). Reihenfolge: zuerst die Punkte, bei Gleichstand gewinnt, wer schneller im Ziel war. Mit Aufholbonus zählen die Bonuspunkte mit.</p></div>`;
  }

  const ERR = {
    NO_ROOM: "Diesen Raum gibt es nicht (mehr). Prüfe den Code.",
    CLOSED: "Das Quiz ist schon beendet.",
    TIME_UP: "Die Zeit ist abgelaufen.",
    GOAL_DONE: "Du bist schon im Ziel.",
    NOT_STARTED: "Das Quiz hat noch nicht begonnen.",
    NICK_TAKEN: "Dieser Spitzname ist schon vergeben. Nimm einen anderen.",
    BAD_NICK: "Der Spitzname braucht mindestens 2 Zeichen.",
    FULL: "Der Raum ist voll (80 Personen).",
    BAD_PIN: "Die PIN stimmt nicht.",
    NO_PIN: "Auf dem Server ist noch keine Lehrer-PIN gesetzt (siehe docs/LIVE-QUIZ.md).",
    NO_PLAYER: "Du bist in diesem Raum nicht mehr angemeldet.",
    BAD_QUESTIONS: "Wähle 1 bis 40 Fragen aus.",
    OFFLINE: "Keine Verbindung. Prüfe dein Internet und versuche es noch einmal."
  };
  const errText = (e) => ERR[String(e && e.message || e).trim()] || ERR.OFFLINE;

  /* ── Backend: echt (Supabase) oder Demo (localStorage) ───────── */
  async function rpcLive(name, args, opts = {}) {
    let res;
    try {
      res = await fetch(`${CFG.url.replace(/\/$/, "")}/rest/v1/rpc/${name}`, {
        method: "POST",
        headers: { apikey: CFG.key, Authorization: `Bearer ${CFG.key}`, "Content-Type": "application/json" },
        body: JSON.stringify(args),
        keepalive: !!opts.keepalive
      });
    } catch { throw new Error("OFFLINE"); }
    let data = null;
    try { data = await res.json(); } catch { /* leer */ }
    if (!res.ok) throw new Error((data && data.message) || "OFFLINE");
    return data;
  }

  /* Demo: gleiche Regeln wie in supabase/quiz.sql, aber nur in diesem Browser (mehrere Tabs). */
  const DEMO_KEY = "quiz.demo";
  const demoDB = () => store.get(DEMO_KEY, { rooms: {}, players: [], answers: [] });
  const strip = (qs) => qs.map(({ a, e, ...rest }) => rest);
  function rpcDemo(name, a) {
    const db = demoDB();
    const save = () => store.set(DEMO_KEY, db);
    const room = (code, secret) => {
      const r = db.rooms[code];
      if (!r || (secret !== undefined && r.secret !== secret)) throw new Error("NO_ROOM");
      return r;
    };
    const player = (code, pid, token) => {
      const p = db.players.find((x) => x.id === pid && x.code === code && x.token === token);
      if (!p) throw new Error("NO_PLAYER");
      return p;
    };
    const solution = (q) => (q.t === "text" ? q.a[0] : q.a);
    const left = (r) => (r.tl == null ? null : !r.started ? r.tl : Math.max(0, Math.ceil((r.started + r.tl * 1000 - Date.now()) / 1000)));
    const G = (r) => goalOf(r.questions.length, r.goal);
    const ftOf = (r, pid) => { const xs = db.answers.filter((x) => x.pid === pid && x.at).sort((x, y) => x.at - y.at); const g = G(r); let c = 0; for (const x of xs) { c += (x.ok ? 1 : 0) + (x.bonus ? 1 : 0); if (c >= g) return Math.round(((x.at - (r.started || Date.parse(r.created))) / 1000) * 100) / 100; } return null; };
    const finDemo = (r, pid) => { const xs = db.answers.filter((x) => x.pid === pid); return finOf({ ok: xs.filter((x) => x.ok).length, bn: xs.filter((x) => x.bonus).length, done: xs.length }, r.questions.length, G(r)); };
    const lastOk = (r, pid) => { const xs = db.answers.filter((x) => x.pid === pid && x.ok && x.at); return xs.length ? Math.round(((Math.max(...xs.map((x) => x.at)) - (r.started || Date.parse(r.created))) / 1000) * 100) / 100 : null; };
    switch (name) {
      case "quiz_create": {
        if (!a.p_questions.length || a.p_questions.length > MAX_Q) throw new Error("BAD_QUESTIONS");
        let code; do { code = a.p_probe ? "0" + String(1000 + Math.floor(Math.random() * 9000)) : String(10000 + Math.floor(Math.random() * 90000)); } while (db.rooms[code]);
        db.rooms[code] = { code, secret: a.p_secret, title: (a.p_title || "Quiz").slice(0, 80), questions: a.p_questions, status: "open", bonus: false, anticheat: true, tl: null, started: null, goal: null, created: new Date().toISOString() };
        save(); return code;
      }
      case "quiz_join": {
        const r = room(a.p_code);
        if (r.status === "closed") throw new Error("CLOSED");
        const nick = String(a.p_nick || "").trim().slice(0, 20);
        if (nick.length < 2) throw new Error("BAD_NICK");
        if (db.players.some((p) => p.code === a.p_code && p.nick.toLowerCase() === nick.toLowerCase())) throw new Error("NICK_TAKEN");
        if (db.players.filter((p) => p.code === a.p_code).length >= 80) throw new Error("FULL");
        const p = { id: rid(8), code: a.p_code, nick, token: rid(), pen: 0 };
        db.players.push(p); save();
        return { pid: p.id, token: p.token, nick, title: r.title, questions: strip(r.questions), status: r.status, anticheat: r.anticheat !== false, goal: G(r) };
      }
      case "quiz_answer": {
        const r = room(a.p_code); player(a.p_code, a.p_pid, a.p_token);
        if (r.status === "lobby") throw new Error("NOT_STARTED");
        if (r.status !== "open") throw new Error("CLOSED");
        const q = r.questions[a.p_q]; if (!q) throw new Error("BAD_Q");
        let ex = db.answers.find((x) => x.pid === a.p_pid && x.q === a.p_q);
        if (!ex && finDemo(r, a.p_pid)) throw new Error("GOAL_DONE");
        if (!ex && r.tl != null && r.started && Date.now() > r.started + (r.tl + 3) * 1000) throw new Error("TIME_UP");
        if (!ex) {
          if (q.t === "est") {
            const gVal = Number(a.p_given);
            ex = { pid: a.p_pid, q: a.p_q, given: Number.isFinite(gVal) ? gVal : a.p_given, ok: false, bonus: false, at: Date.now() };
            db.answers.push(ex);
            const pids = new Set(db.players.filter((p) => p.code === a.p_code).map((p) => p.id));
            const all = db.answers.filter((x) => pids.has(x.pid) && x.q === a.p_q && Number.isFinite(Number(x.given)));
            const target = Number(q.a);
            const minDiff = all.length ? Math.min(...all.map((x) => Math.abs(Number(x.given) - target))) : Infinity;
            all.forEach((x) => {
              const win = Math.abs(Number(x.given) - target) <= minDiff + 1e-7;
              x.ok = win;
              if (!win) x.bonus = false;
            });
            if (ex.ok && r.bonus) {
              const ps = db.players.filter((p) => p.code === a.p_code);
              const steps = (id) => db.answers.filter((x) => x.pid === id && x.ok).length + db.answers.filter((x) => x.pid === id && x.bonus).length;
              const mine = steps(a.p_pid) - 1, ahead = ps.filter((p) => steps(p.id) > mine).length;
              ex.bonus = ps.length >= 4 && ahead >= Math.ceil((ps.length * 2) / 3);
            }
            save();
          } else {
            const ok = q.t === "text" ? q.a.some((x) => norm(x) === norm(a.p_given)) : q.t === "num" ? numOk(q, a.p_given) : String(a.p_given) === String(q.a);
            let bonus = false;
            if (ok && r.bonus) {
              const ps = db.players.filter((p) => p.code === a.p_code);
              const steps = (id) => db.answers.filter((x) => x.pid === id && x.ok).length + db.answers.filter((x) => x.pid === id && x.bonus).length;
              const mine = steps(a.p_pid), ahead = ps.filter((p) => steps(p.id) > mine).length;
              bonus = ps.length >= 4 && ahead >= Math.ceil((ps.length * 2) / 3);
            }
            ex = { pid: a.p_pid, q: a.p_q, given: a.p_given, ok, bonus, at: Date.now() }; db.answers.push(ex); save();
          }
        }
        return { ok: ex.ok, a: solution(q), e: q.e || null, bonus: !!ex.bonus };
      }
      case "quiz_player_state": {
        const r = room(a.p_code); const pl = player(a.p_code, a.p_pid, a.p_token);
        const answers = db.answers.filter((x) => x.pid === a.p_pid).sort((x, y) => x.q - y.q)
          .map((x) => ({ q: x.q, ok: x.ok, given: x.given, a: solution(r.questions[x.q]), e: r.questions[x.q].e || null, bonus: !!x.bonus }));
        return { status: r.status, title: r.title, questions: strip(r.questions), answers, count: db.players.filter((p) => p.code === a.p_code).length, tl: r.tl, left: left(r), ge: r.ge || 0, anticheat: r.anticheat !== false, pen: pl.pen || 0, goal: G(r) };
      }
      case "quiz_watch_state": {
        const r = room(a.p_code); player(a.p_code, a.p_pid, a.p_token);
        const players = db.players.filter((p) => p.code === a.p_code).map((p, k) => ({
          id: String(k + 1), me: p.id === a.p_pid, nick: p.nick, pen: p.pen || 0,
          done: db.answers.filter((x) => x.pid === p.id).length, ok: db.answers.filter((x) => x.pid === p.id && x.ok).length, bn: db.answers.filter((x) => x.pid === p.id && x.bonus).length, lt: lastOk(r, p.id), ft: ftOf(r, p.id) }));
        return { status: r.status, n: r.questions.length, bonus: !!r.bonus, anticheat: r.anticheat !== false, players, tl: r.tl, left: left(r), goal: G(r) };
      }
      case "quiz_teacher_state": {
        const r = room(a.p_code, a.p_secret);
        const players = db.players.filter((p) => p.code === a.p_code).map((p) => ({
          id: p.id, nick: p.nick, gs: p.gs || 0, pen: p.pen || 0, bn: db.answers.filter((x) => x.pid === p.id && x.bonus).length, lt: lastOk(r, p.id), ft: ftOf(r, p.id),
          r: r.questions.map((_, i) => { const x = db.answers.find((y) => y.pid === p.id && y.q === i); return x ? x.ok : null; })
        }));
        return { status: r.status, title: r.title, questions: r.questions, players, created: r.created, bonus: !!r.bonus, anticheat: r.anticheat !== false, tl: r.tl, left: left(r), goal: G(r) };
      }
      case "quiz_set_goal": { const r = room(a.p_code, a.p_secret); if (r.status === "lobby") { r.goal = Number(a.p_goal) > 0 ? Math.min(Number(a.p_goal), r.questions.length) : null; save(); } return null; }
      case "quiz_set_bonus": room(a.p_code, a.p_secret).bonus = !!a.p_bonus; save(); return null;
      case "quiz_set_anticheat": room(a.p_code, a.p_secret).anticheat = !!a.p_anticheat; save(); return null;
      case "quiz_penalize": {
        const r = room(a.p_code); const pl = player(a.p_code, a.p_pid, a.p_token);
        const timeUp = r.tl != null && r.started && Date.now() > r.started + (r.tl + 3) * 1000;
        if (r.status !== "open" || r.anticheat === false || timeUp || finDemo(r, a.p_pid)) {
          return { pen: pl.pen || 0, applied: false };
        }
        pl.pen = Math.min(999, (pl.pen || 0) + 1); save();
        return { pen: pl.pen, applied: true };
      }
      case "quiz_set_status": {
        const r = room(a.p_code, a.p_secret); r.status = a.p_status;
        if (a.p_status === "open" && (!r.started || (r.tl != null && Date.now() > r.started + r.tl * 1000))) r.started = Date.now();
        save(); return null;
      }
      case "quiz_game_rush": { const r = room(a.p_code, a.p_secret); if (r.status === "lobby") { r.ge = (r.ge || 0) + 1; save(); } return null; }
      case "quiz_set_time": { const r = room(a.p_code, a.p_secret); r.tl = Number(a.p_seconds) > 0 ? Math.min(7200, Number(a.p_seconds)) : null; save(); return null; }
      case "quiz_remove_player": room(a.p_code, a.p_secret); db.players = db.players.filter((p) => p.id !== a.p_pid); save(); return null;
      case "quiz_game_score": {
        const r = room(a.p_code); const pl = player(a.p_code, a.p_pid, a.p_token);
        if (r.status === "lobby") pl.gs = Math.max(pl.gs || 0, Math.min(99999, Math.max(0, Number(a.p_score) || 0)));
        save(); return null;
      }
      case "quiz_rename_player": {
        room(a.p_code, a.p_secret);
        const nick = String(a.p_nick || "").trim().slice(0, 20);
        if (nick.length < 2) throw new Error("BAD_NICK");
        if (db.players.some((p) => p.code === a.p_code && p.id !== a.p_pid && p.nick.toLowerCase() === nick.toLowerCase())) throw new Error("NICK_TAKEN");
        const pl = db.players.find((p) => p.id === a.p_pid && p.code === a.p_code); if (pl) pl.nick = nick; save(); return null;
      }
      case "quiz_delete_room": delete db.rooms[a.p_code]; db.players = db.players.filter((p) => p.code !== a.p_code); save(); return null;
    }
    throw new Error("OFFLINE");
  }
  /* Probelauf: Räume mit Code 0xxxx laufen immer lokal (wie Demo), auch wenn der Server verbunden ist. Echte Codes beginnen nie mit 0. */
  const isProbe = (code) => /^0\d{4}$/.test(String(code || ""));
  const rpc = (name, args, opts) => (LIVE && !(args && (args.p_probe || isProbe(args.p_code))) ? rpcLive(name, args, opts) : Promise.resolve().then(() => rpcDemo(name, args)));

  /* ── Router ──────────────────────────────────────────────────── */
  let stopTimer = null, onLeave = null, stopFx = null;
  function clearFx() { if (stopFx) { try { stopFx.stop(); } catch { /* ignorieren */ } stopFx = null; } }
  function clearTimer() { if (stopTimer) { stopTimer(); stopTimer = null; } }
  function every(ms, fn) {
    let alive = true, t;
    const tick = async () => {
      if (!alive) return;
      if (!document.hidden) { try { await fn(); } catch { /* nächster Versuch */ } }
      if (alive) t = setTimeout(tick, ms);
    };
    t = setTimeout(tick, ms);
    stopTimer = () => { alive = false; clearTimeout(t); };
  }
  function show(html, wide, still) {
    clearFx();
    root.innerHTML = `<main class="qz${wide ? " wide" : ""}${still ? " still" : ""}">${LIVE ? "" : `<p class="demo no-beamer">DEMO-MODUS · Läuft nur in diesem Browser (zum Ausprobieren mit zwei Tabs). Für echte Klassen: docs/LIVE-QUIZ.md.</p>`}${html}</main>`;
    return root.firstElementChild;
  }
  const baseUrl = () => location.origin + location.pathname.replace(/index\.html$/, "");
  const joinUrl = (code) => `${baseUrl()}#/${code}`;

  let onFsExit = null;
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && onFsExit) onFsExit(); });
  /* Vollbild-Overlays der Lehrkraft: großer QR-Code und Spiel-Demo (liegen im body, überleben das Neuzeichnen der Live-Ansicht) */
  let ovStop = null, ovKey = null;
  function closeOverlay() {
    if (ovStop) { try { ovStop(); } catch { /* ignorieren */ } ovStop = null; }
    if (ovKey) { document.removeEventListener("keydown", ovKey, true); ovKey = null; }
    const o = document.getElementById("qzOv"); if (o) o.remove();
    document.body.classList.remove("ov-open");
  }
  function openOverlay(inner, cls, after) {
    closeOverlay();
    const o = document.createElement("div"); o.id = "qzOv"; o.className = "qz-ov " + (cls || "");
    o.innerHTML = `<div class="qz-ov-in"><button class="btn ghost sm ov-x" type="button" id="ovX">✕ Schließen</button>${inner}</div>`;
    document.body.appendChild(o); document.body.classList.add("ov-open");
    o.querySelector("#ovX").onclick = closeOverlay;
    ovKey = (e) => { if (e.key === "Escape") closeOverlay(); };
    document.addEventListener("keydown", ovKey, true);
    if (after) after(o);
    return o;
  }
  /* Demo: das Warteraum-Spiel ohne Raum ausprobieren (nichts wird gespeichert oder gesendet) */
  function openGameDemo() {
    if (!window.QuizGame) return;
    openOverlay(`<div class="qz"><h2 class="h1" style="font-size:24px">Spiel ausprobieren</h2><p class="hint">Demo für dich: Es gibt keinen Raum und keine Bestenliste. So spielen die Schüler/innen im Warteraum.</p>${QuizGame.html()}</div>`, "ov-game", (o) => { ovStop = QuizGame.mount(o, 7, {}); });
  }

  function route() {
    clearTimer(); clearFx(); if (onLeave) { try { onLeave(); } catch { /* ignorieren */ } onLeave = null; }
    onFsExit = null; closeOverlay(); if (window.QuizMusic) window.QuizMusic.stop();
    document.body.classList.remove("beamer");
    const h = location.hash.replace(/^#\/?/, "");
    const [a, b] = h.split("/");
    if (a === "lehrer") return viewSetup();
    if (a === "raum" && /^\d{5}$/.test(b || "")) return viewRoom(b);
    if (a === "spiel" && /^\d{5}$/.test(b || "")) return viewPlay(b);
    if (/^\d{5}$/.test(a)) {
      if (store.get(`quiz.player.${a}`)) { location.replace(`#/spiel/${a}`); return; }
      return viewStart(a);
    }
    return viewStart("");
  }
  window.addEventListener("hashchange", route);

  /* ── Start: beitreten ────────────────────────────────────────── */
  function viewStart(code) {
    const el = show(`
      <div class="qz-hero">
        <canvas class="qz-cloud" id="qzCloud" aria-hidden="true"></canvas>
        <span class="qz-corner tl" aria-hidden="true"></span>
        <span class="qz-corner tr" aria-hidden="true"></span>
        <header class="top"><span class="tag-box"><i class="sq"></i>Live-Quiz</span><a class="tag-box ink no-beamer" href="#/lehrer">Lehrkraft →</a></header>
        <h1 class="display">Quiz<br>starten.<small>Gib den Code von der Tafel ein und wähle einen Spitznamen.</small></h1>
      </div>
      <form class="win stack qz-join" id="join" style="margin-top:10px" autocomplete="off">
        <div class="bar"><span class="d"></span><span class="id">BEITRETEN</span></div>
        <div class="body" style="display:grid;gap:14px">
          <label class="field"><span>Raumcode (5 Ziffern)</span>
            <input class="input code-input" id="code" inputmode="numeric" pattern="[0-9]*" maxlength="5" value="${esc(code)}" autocomplete="off"></label>
          <label class="field"><span>Spitzname (nicht dein echter Name)</span>
            <input class="input" id="nick" maxlength="20" autocomplete="off" autocapitalize="words" placeholder="z. B. Blitz42"></label>
          <button class="btn pink block" type="submit">Beitreten</button>
          <div id="err"></div>
        </div>
      </form>
      <p class="hint qz-join-hint">Es werden keine Namen und keine Konten gespeichert. Der Raum wird nach 24 Stunden gelöscht.</p>`);
    if (window.QuizFx && QuizFx.cloud) {
      const stop = QuizFx.cloud(el.querySelector("#qzCloud"));
      stopFx = { stop };
    }
    const f = el.querySelector("#join"), c = el.querySelector("#code"), n = el.querySelector("#nick"), err = el.querySelector("#err");
    const syncCode = () => c.classList.toggle("is-ready", /^\d{5}$/.test(c.value));
    const shakeForm = () => { f.classList.remove("qz-shake"); void f.offsetWidth; f.classList.add("qz-shake"); };
    c.addEventListener("input", () => { c.value = c.value.replace(/\D/g, "").slice(0, 5); syncCode(); err.innerHTML = ""; });
    n.addEventListener("input", () => { err.innerHTML = ""; });
    syncCode();
    (code ? n : c).focus();
    f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const btn = f.querySelector("button");
      if (!/^\d{5}$/.test(c.value)) { err.innerHTML = `<p class="msg">Der Code hat 5 Ziffern.</p>`; shakeForm(); return; }
      btn.disabled = true; err.innerHTML = "";
      try {
        const r = await rpc("quiz_join", { p_code: c.value, p_nick: n.value });
        store.set(`quiz.player.${c.value}`, { pid: r.pid, token: r.token, nick: r.nick, title: r.title, questions: r.questions, answers: {} });
        location.hash = `#/spiel/${c.value}`;
      } catch (e) { err.innerHTML = `<p class="msg">${esc(errText(e))}</p>`; shakeForm(); btn.disabled = false; }
    });
  }

  /* ── Schüler/in: Fragen beantworten ──────────────────────────── */
  async function viewPlay(code) {
    const me = store.get(`quiz.player.${code}`);
    if (!me) { location.replace(`#/${code}`); return; }
    let state = { status: "open", questions: me.questions, answers: me.answers || {}, title: me.title, anticheat: true, pen: 0 };
    let cur = null;   // Frage, deren Rückmeldung gerade sichtbar ist
    let busy = false, note = "", pulseN = 0, cerShown = false, inCountdown = false, penAlert = false, lastPenAt = 0, blurT = 0, hideT = 0, hiddenAt = 0, hiddenPen = false;
    let lastQIdx = -1, freshAns = false, lastPts = null, lastPos = null, waitUntil = 0, waitMs = 0, readUntil = 0;   /* Lesezeit vor den Antworten und Pause nach jeder Antwort: das Spiel soll nicht zu schnell sein */
    /* Zeiten richten sich nach der Textlänge, damit es sich natürlich anfühlt: kurze Frage = kurze Lesezeit, lange Erklärung = längere Pause */
    const clampMs = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const readMs = (q) => clampMs(1500 + 45 * String(q.q || "").length, 3000, 8000);
    const waitFor = (ok, e) => clampMs(5000 + 55 * String(e || "").length, 6500, 12000) + (ok ? 0 : 2500);

    const apply = (s) => {
      state.status = s.status; state.questions = s.questions; state.title = s.title; state.count = s.count;
      state.tl = s.tl == null ? null : s.tl; state.endAt = s.left == null ? null : Date.now() + s.left * 1000;
      if (s.anticheat != null) state.anticheat = !!s.anticheat;
      if (s.pen != null) state.pen = Math.max(state.pen || 0, Number(s.pen) || 0);
      if (s.goal != null) state.goal = Number(s.goal) || null;
      const m = {}; s.answers.forEach((x) => { m[x.q] = x; }); state.answers = m;
    };
    try { apply(await rpc("quiz_player_state", { p_code: code, p_pid: me.pid, p_token: me.token })); }
    catch (e) {
      if (String(e.message) === "NO_ROOM" || String(e.message) === "NO_PLAYER") { store.del(`quiz.player.${code}`); }
      show(`<header class="top"><span class="tag-box"><i class="sq"></i>Live-Quiz</span></header><p class="msg">${esc(errText(e))}</p><p style="margin-top:16px"><a class="btn ghost" href="#/">Zurück</a></p>`);
      return;
    }
    const allN = () => state.questions.length;
    /* eigene Reihenfolge; Fragen kommen, bis das Ziel (richtige Antworten) erreicht ist oder alle beantwortet sind */
    const goalN = () => goalOf(allN(), state.goal);
    const plan = () => planFor(code, me.pid, allN(), goalN());
    const total = () => plan().length;
    const answeredN = () => Object.keys(state.answers).length;
    const myProg = () => Object.values(state.answers).reduce((a, x) => a + (x.ok ? 1 : 0) + (x.bonus ? 1 : 0), 0);
    let goalDone = false;   /* Server meldet GOAL_DONE (z. B. ältere Datenbank): dann nicht weiter fragen */
    const finished = () => goalDone || myProg() >= goalN() || answeredN() >= allN();
    const nextIdx = () => { if (finished()) return -1; for (const i of plan()) if (!state.answers[i]) return i; return -1; };
    const segs = (active, justIdx = -1) => `<div class="seg" aria-label="Fortschritt">${plan().map((i) => {
      const x = state.answers[i]; if (!x && i !== active && finished()) return ""; return `<i class="${x ? (x.ok ? "ok" : "no") : (i === active ? "cur" : "")}${i === justIdx ? " seg-pop" : ""}"></i>`; }).join("")}</div>`;
    const head = `<header class="top"><span class="tag-box"><i class="sq"></i>${esc(me.nick)}</span><span class="q-count">Raum ${esc(code)}</span></header>`;

    /* Zeit, Platz und Punkte */
    const timeLeft = () => (state.endAt == null ? null : Math.max(0, Math.ceil((state.endAt - Date.now()) / 1000)));
    const ended = () => state.status === "closed" || (state.status === "open" && state.endAt != null && Date.now() >= state.endAt);
    const ownPts = () => { const v = Object.values(state.answers); return v.filter((x) => x.ok).length + v.filter((x) => x.bonus).length - (state.pen || 0); };
    const livePts = () => { const myP = (state.watchPs || []).find((p) => p.me); return myP ? pts(myP) : ownPts(); };
    const penBannerHtml = () => (penAlert && state.pen > 0
      ? `<p class="msg ac-warn" id="acWarn" role="alert">⚠ Fenster oder App verlassen: <b>−1 Punkt</b> abgezogen${state.pen > 1 ? ` (gesamt: −${state.pen})` : ""}.</p>`
      : "");
    const paintPen = () => { const el = root.querySelector("#acSlot"); if (el) el.innerHTML = penBannerHtml(); };
    function rankHtml() {
      const r = state.rank, tl = timeLeft();
      const pos = r && r.any ? `Platz <b>${r.pos}</b> von ${r.n}` : r ? `<span class="rk-none">Noch keine Punkte</span>` : `<span class="rk-none">Platz wird geladen …</span>`;
      const penTag = state.pen > 0 ? ` <span class="rk-pen" title="Abzug durch Anti-Cheat">−${state.pen}</span>` : "";
      return `<div class="rankbar${penAlert ? " pen-hit" : ""}" id="rk"><span class="rk-pos">${pos}</span><span class="rk-pts"><b>${livePts()}</b> Punkte${penTag}</span>${tl == null ? "" : `<span class="rk-time${tl <= 30 ? " low" : ""}" id="rkT">⏱ ${fmtT(tl)}</span>`}</div>`;
    }
    const paintRank = () => {
      const el = root.querySelector("#rk");
      if (!el) return;
      const curPts = livePts(), curPos = state.rank && state.rank.any ? state.rank.pos : null;
      el.outerHTML = rankHtml();
      const rk = root.querySelector("#rk");
      if (rk) {
        if (lastPts != null && curPts > lastPts) { const b = rk.querySelector(".rk-pts b"); if (b) b.classList.add("rk-bump"); }
        if (lastPos != null && curPos != null && curPos < lastPos) { const b = rk.querySelector(".rk-pos b"); if (b) b.classList.add("rk-bump"); }
      }
      lastPts = curPts; lastPos = curPos;
    };

    /* Anti-Cheat: Verlassen von Tab/App im laufenden Quiz zieht 1 Punkt ab.
       Fehlauslöser auf Handys vermeiden:
       · Push-Benachrichtigungen lösen nur window.blur aus → auf Touch-Geräten zählt blur nicht.
       · Kurze System-Einblendungen (Kontrollzentrum, Anruf weggedrückt, Akku-Hinweis) blenden die Seite kurz aus → erst ab 3 s weg zählt es.
       · Automatische Bildschirmsperre beim Nachdenken → Wake Lock hält den Bildschirm an, solange Fragen offen sind.
       · pagehide (Neuladen, Zurück-Wischen, Browser räumt Tab auf) zieht nicht sofort ab; die Zeit wird gemerkt und erst bei der Rückkehr geprüft. */
    const canPenalize = () => !!state.anticheat && state.status === "open" && !ended() && nextIdx() !== -1 && !inCountdown;
    const isTouch = () => (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) || (navigator.maxTouchPoints || 0) > 0;
    const HIDE_GRACE = 3000, DESKTOP_BLUR_GRACE = 3000, AWAY_KEY = `quiz.away.${code}`;
    /* Bildschirm wach halten (verhindert Sperre = Fehlauslöser). Ohne Unterstützung passiert einfach nichts. */
    let wake = null;
    const wakeOn = async () => {
      try { if (!wake && navigator.wakeLock && !document.hidden && canPenalize()) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); } } catch { wake = null; }
    };
    const wakeOff = () => { try { if (wake) wake.release(); } catch { /* ignorieren */ } wake = null; };
    function triggerPenalty() {
      if (!canPenalize()) return;
      const now = Date.now();
      if (now - lastPenAt < 2000) return;          /* ein Wechsel = genau 1 Punkt Abzug, nie doppelt */
      lastPenAt = now;
      state.pen = (state.pen || 0) + 1;
      penAlert = true;
      paintRank(); paintPen();
      rpc("quiz_penalize", { p_code: code, p_pid: me.pid, p_token: me.token }, { keepalive: true })
        .then((res) => {
          if (res && res.pen != null) {
            state.pen = Number(res.pen) || 0;
            if (!res.applied) penAlert = false;
            paintRank(); paintPen();
          }
          if (!document.hidden) pollRank();
        })
        .catch(() => { /* beim nächsten Poll synchronisieren */ });
    }
    const onVis = () => {
      clearTimeout(blurT); clearTimeout(hideT);
      if (document.hidden) {
        if (!canPenalize()) return;
        hiddenAt = Date.now(); hiddenPen = false;
        hideT = setTimeout(() => { if (document.hidden && !hiddenPen) { hiddenPen = true; triggerPenalty(); } }, HIDE_GRACE);
      } else {
        try { localStorage.removeItem(AWAY_KEY); } catch { /* ignorieren */ }
        if (hiddenAt && !hiddenPen && Date.now() - hiddenAt >= HIDE_GRACE) { hiddenPen = true; triggerPenalty(); }
        hiddenAt = 0; hiddenPen = false; wakeOn();
        if (state.status === "open") { paintRank(); paintPen(); pollRank(); }
      }
    };
    const onHide = () => {
      clearTimeout(blurT); clearTimeout(hideT);
      if (!hiddenPen && canPenalize()) { try { localStorage.setItem(AWAY_KEY, String(hiddenAt || Date.now())); } catch { /* ignorieren */ } }
    };
    /* Rückkehr nach Neuladen/Schließen: nur wer länger als 3 s weg war, bekommt den Abzug */
    const checkAway = () => {
      let at = 0; try { at = Number(localStorage.getItem(AWAY_KEY)) || 0; localStorage.removeItem(AWAY_KEY); } catch { /* ignorieren */ }
      if (at && Date.now() - at >= HIDE_GRACE && !hiddenPen) { hiddenPen = true; triggerPenalty(); }
    };
    const onBlur = () => {
      clearTimeout(blurT);
      if (isTouch() || !canPenalize()) return;
      /* Nur auf Desktop (z. B. Split-Screen / zweites Fenster); 2 s Puffer gegen kurze System-Meldungen */
      blurT = setTimeout(() => { if (!document.hasFocus() && !document.hidden) triggerPenalty(); }, DESKTOP_BLUR_GRACE);
    };
    const onFocus = () => { clearTimeout(blurT); };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", onHide);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    window.addEventListener("pointerdown", onFocus, true);
    window.addEventListener("keydown", onFocus, true);
    window.addEventListener("pointerup", wakeOn, true);
    onLeave = () => {
      clearTimeout(blurT); clearTimeout(hideT); wakeOff(); window.removeEventListener("pointerup", wakeOn, true);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pointerdown", onFocus, true);
      window.removeEventListener("keydown", onFocus, true);
    };

    function applyWatch(w) {
      const ps = w.players.map((p, i) => ({ ...p, i }));
      state.watchPs = ps; state.watchN = goalOf(w.n, w.goal);
      if (w.anticheat != null) state.anticheat = !!w.anticheat;
      if (w.left != null && w.status === "open") state.endAt = Date.now() + w.left * 1000;
      const myP = ps.find((p) => p.me);
      if (myP) {
        if (myP.pen != null) state.pen = Math.max(state.pen || 0, Number(myP.pen) || 0);
        state.rank = { pos: 1 + ps.filter((p) => beats(p, myP)).length, n: ps.length, any: ps.some((p) => pts(p) > 0) };
      }
    }
    async function pollRank() {
      let w;
      try { w = await rpc("quiz_watch_state", { p_code: code, p_pid: me.pid, p_token: me.token }); } catch (e) { if (isGone(e)) gone(); return; }
      if (w.status === "closed" && state.status !== "closed") { try { apply(await rpc("quiz_player_state", { p_code: code, p_pid: me.pid, p_token: me.token })); } catch { /* weiter */ } render(); return; }
      applyWatch(w); paintRank();
    }
    function pulse() {
      pulseN = 0;
      every(1000, async () => {
        const tl = timeLeft(), t = root.querySelector("#rkT");
        if (t && tl != null) { t.textContent = `⏱ ${fmtT(tl)}`; t.classList.toggle("low", tl <= 30); }
        if (ended()) { clearTimer(); render(); return; }
        if (pulseN++ % 4 === 0) await pollRank();
      });
    }
    const isGone = (e) => ["NO_PLAYER", "NO_ROOM"].includes(String(e && e.message));
    const gone = () => {
      clearTimer(); if (onLeave) { onLeave(); onLeave = null; }
      store.del(`quiz.player.${code}`);
      show(`<header class="top"><span class="tag-box"><i class="sq"></i>Live-Quiz</span></header><p class="msg">Du bist nicht mehr im Raum. Die Lehrkraft hat dich entfernt oder den Raum gelöscht.</p><p style="margin-top:16px"><a class="btn block" href="#/">Neu beitreten</a></p>`);
    };
    let awayChecked = false;
    function render() {
      clearTimer();
      if (!awayChecked && state.status !== "lobby") { awayChecked = true; checkAway(); }
      if (canPenalize()) wakeOn(); else wakeOff();
      if (ended()) return renderEnd();
      if (state.status === "lobby") return renderLobby();
      const idx = cur != null ? cur : nextIdx();
      if (idx === -1) return renderWait();
      const q = state.questions[idx], ans = state.answers[idx];
      const isNewQ = idx !== lastQIdx; lastQIdx = idx;
      const justAns = freshAns && !!ans; freshAns = false;
      if (isNewQ && !ans) readUntil = Date.now() + readMs(q);
      const reading = !ans && Date.now() < readUntil;
      let body;
      if (q.t === "text") {
        body = `<form id="tf"${justAns && !ans.ok ? ` class="qz-shake"` : ""} autocomplete="off"><input class="input" id="tv" maxlength="120" placeholder="Deine Antwort" ${ans ? "disabled" : ""} value="${esc(ans ? ans.given : "")}">
          ${ans ? "" : `<button class="btn pink block" style="margin-top:12px" type="submit">Prüfen</button>`}</form>`;
      } else if (q.t === "num") {
        body = `<form id="tf" class="numform${justAns && !ans.ok ? " qz-shake" : ""}" autocomplete="off"><div class="num-in"><input class="input" id="tv" inputmode="decimal" enterkeyhint="done" maxlength="30" placeholder="Zahl eingeben" aria-label="Deine Zahl${q.unit ? " in " + esc(q.unit) : ""}" ${ans ? "disabled" : ""} value="${esc(ans ? ans.given : "")}">${q.unit ? `<span class="num-unit">${esc(q.unit)}</span>` : ""}</div>
          ${ans ? "" : `<p class="hint num-hint">Komma oder Punkt, z. B. 1.250,50</p><button class="btn pink block" style="margin-top:12px" type="submit">Prüfen</button>`}</form>`;
      } else if (q.t === "est") {
        const mn = Number(q.min), mx = Number(q.max), stp = estStep(mn, mx, q.step);
        const val = ans ? Number(ans.given) : mn;
        if (ans) {
          const sol = Number(ans.a);
          const pG = mx > mn ? Math.max(0, Math.min(100, ((val - mn) / (mx - mn)) * 100)) : 50;
          const pA = mx > mn ? Math.max(0, Math.min(100, ((sol - mn) / (mx - mn)) * 100)) : 50;
          const lo = Math.min(pG, pA), hi = Math.max(pG, pA);
          body = `<div class="est-box est-done${justAns ? " est-fresh" : ""}">
            <div class="est-res-nums">
              <div><span class="est-lbl">Dein Tipp</span><b class="est-v">${esc(estVal(val, q.unit))}</b></div>
              <div><span class="est-lbl">Lösung</span><b class="est-v ok">${esc(estVal(sol, q.unit))}</b></div>
            </div>
            <div class="est-bar" aria-label="Vergleich auf der Skala">
              <div class="est-gap" style="left:${lo.toFixed(2)}%;width:${Math.max(1, hi - lo).toFixed(2)}%"></div>
              <div class="est-pin est-guess" style="left:${pG.toFixed(2)}%" title="Dein Tipp"><span>Du</span></div>
              <div class="est-pin est-sol" style="left:${pA.toFixed(2)}%" title="Lösung"><span>★</span></div>
            </div>
            <div class="est-scale"><span>${esc(estVal(mn, q.unit))}</span><span>${esc(estVal(mx, q.unit))}</span></div>
          </div>`;
        } else {
          body = `<form id="ef" class="est-box est-unpicked" autocomplete="off">
            <div class="est-read">
              <button class="btn ghost est-nud" id="eMinus" type="button" aria-label="Kleiner">−</button>
              <output class="est-val est-empty" id="eOut" for="eRange">—</output>
              <button class="btn ghost est-nud" id="ePlus" type="button" aria-label="Größer">+</button>
            </div>
            <input class="est-range" id="eRange" type="range" min="${mn}" max="${mx}" step="${stp}" value="${mn}" style="--pct:0%" aria-label="Deine Schätzung">
            <div class="est-ticks" aria-hidden="true">${Array.from({ length: 11 }, (_, k) => `<i${k % 5 === 0 ? ` class="maj"` : ""}></i>`).join("")}</div>
            <div class="est-scale"><span>${esc(estVal(mn, q.unit))}</span><span>${esc(estVal(mx, q.unit))}</span></div>
            <p class="hint est-rule">🎯 Erst Slider bewegen – wer am Ende am nächsten dran ist, bekommt den Punkt!</p>
            <button class="btn pink block" id="eSub" style="margin-top:10px" type="submit" disabled>Erst Slider bewegen</button>
          </form>`;
        }
      } else {
        body = `<div class="options ${ans ? "locked" : ""}">${q.o.map((o, i) => {
          let c = "", mark = "ABCD"[i];
          if (ans) {
            if (i === Number(ans.a)) { c = "right" + (justAns && ans.ok ? " just" : ""); mark = "✓"; }
            else if (i === Number(ans.given)) { c = "wrong" + (justAns ? " just" : ""); mark = "✗"; }
          }
          return `<button class="option ${c}" data-i="${i}"><span class="key">${mark}</span><span>${esc(o)}</span></button>`;
        }).join("")}</div>`;
      }
      let fb = "";
      if (ans) {
        if (q.t === "est") {
          const diff = Math.abs(Number(ans.given) - Number(ans.a));
          const diffStr = diff === 0 ? "Volltreffer (0 Abweichung)!" : `Abweichung: ${estVal(+diff.toFixed(6), q.unit)}`;
          fb = `<div class="term is-est"><span class="ln ${ans.ok ? "ok" : "no"}">${ans.ok ? "🏆 Aktuell am nächsten dran!" : "🎯 Tipp gespeichert – jemand war schon näher dran."}</span>` +
            `<span class="ln">${esc(diffStr)} · Nur wer am Ende am nächsten dran ist, behält den Punkt.</span>` +
            (ans.bonus ? `<span class="ln ok">★ Aufholbonus: doppelte Punkte!</span>` : "") +
            (ans.e ? `<span class="ln mut">${esc(ans.e)}</span>` : "") + `</div>
            <button class="btn block" id="next" style="margin-top:14px">${nextIdx() === -1 ? "Fertig" : "Weiter"}</button>`;
        } else {
          fb = `<div class="term ${ans.ok ? "is-ok" : "is-no"}"><span class="ln ${ans.ok ? "ok" : "no"}">${ans.ok ? "✓ Richtig." : "✗ Leider falsch."}</span>` +
            (ans.bonus ? `<span class="ln ok">★ Aufholbonus: doppelte Punkte!</span>` : "") +
            ((q.t === "text" || q.t === "num") && !ans.ok ? `<span class="ln">Richtig wäre: ${esc(solText(q, ans.a))}</span>` : "") +
            (ans.e ? `<span class="ln mut">${esc(ans.e)}</span>` : "") + `</div>
            <button class="btn block" id="next" style="margin-top:14px">${nextIdx() === -1 ? "Fertig" : "Weiter"}</button>`;
        }
      }
      const el = show(`${head}${rankHtml()}${segs(idx, justAns ? idx : -1)}<div id="acSlot">${penBannerHtml()}</div>
        <div class="q-stage${isNewQ ? " q-enter" : ""}${reading ? " reading" : ""}${justAns ? " just" : ""}">
          <div class="q-count" style="margin-top:14px">Frage ${plan().indexOf(idx) + 1} · Ziel: ${Math.min(myProg(), goalN())} von ${goalN()} richtig${q.s ? ` · ${esc(q.s)}` : ""}</div>
          <h2 class="q-text">${esc(q.q)}</h2>${justAns ? stampHtml(ans) + runHtml(ans) : ""}<div class="q-body">${body}</div>${fb}${note ? `<p class="msg">${esc(note)}</p>` : ""}
        </div>`, false, true);
      note = "";
      if (justAns) {
        if (ans.ok && window.QuizFx) {
          const target = el.querySelector(".option.right, .est-box, #tf, .term");
          if (target && QuizFx.burst) QuizFx.burst(target, { bonus: !!ans.bonus });
          const ptsEl = el.querySelector("#rk .rk-pts");
          if (ptsEl && QuizFx.floatPts) QuizFx.floatPts(ptsEl, ans.bonus ? "+2 ★" : "+1", { bonus: !!ans.bonus });
        }
        if (ans.ok) {
          const b = el.querySelector("#rk .rk-pts b");
          if (b) b.classList.add("rk-bump");
        }
      }
      lastPts = livePts();
      if (state.rank && state.rank.any) lastPos = state.rank.pos;
      el.querySelectorAll(".option").forEach((b) => { b.onclick = () => { if (busy) return; b.classList.add("is-pick"); send(idx, Number(b.dataset.i)); }; });
      const ef = el.querySelector("#ef");
      if (ef && !ans) {
        const rng = ef.querySelector("#eRange"), out = ef.querySelector("#eOut"), sub = ef.querySelector("#eSub");
        const mn = Number(q.min), mx = Number(q.max), stp = estStep(mn, mx, q.step);
        let touched = false;
        const sync = () => {
          if (!touched) {
            touched = true;
            ef.classList.remove("est-unpicked");
            out.classList.remove("est-empty");
            sub.disabled = false;
            sub.textContent = "Schätzung abgeben";
          }
          const v = Number(rng.value), pct = mx > mn ? Math.max(0, Math.min(1, (v - mn) / (mx - mn))) : 0.5;
          out.textContent = estVal(v, q.unit);
          out.classList.remove("est-tick"); void out.offsetWidth; out.classList.add("est-tick");
          rng.style.setProperty("--pct", `${(pct * 100).toFixed(2)}%`);
        };
        rng.oninput = sync;
        rng.onchange = sync;
        ef.querySelector("#eMinus").onclick = () => { rng.value = String(Math.max(mn, +(Number(rng.value) - stp).toFixed(6))); sync(); };
        ef.querySelector("#ePlus").onclick = () => { rng.value = String(Math.min(mx, +(Number(rng.value) + stp).toFixed(6))); sync(); };
        ef.onsubmit = (ev) => { ev.preventDefault(); if (!touched) return; send(idx, Number(rng.value)); };
      }
      const tf = el.querySelector("#tf");
      if (tf && !ans) {
        tf.onsubmit = (ev) => {
          ev.preventDefault(); const v = el.querySelector("#tv").value.trim(); if (!v) return;
          if (q.t === "num" && !numCands(v).length) { const h = el.querySelector(".num-hint"); h.textContent = "Bitte nur eine Zahl eingeben, z. B. 12,5 oder 1.250,50."; h.classList.add("bad"); tf.classList.remove("qz-shake"); void tf.offsetWidth; tf.classList.add("qz-shake"); return; }
          send(idx, v);
        };
        if (!reading) el.querySelector("#tv").focus();
      }
      const nx = el.querySelector("#next"); if (nx) nx.onclick = () => { if (nx.disabled) return; cur = null; penAlert = false; render(); };
      /* Weiter erscheint erst nach der Pause, ohne Ladebalken: Stempel, Pferd und Erklärung füllen die Zeit */
      const rest = waitUntil - Date.now();
      if (nx && rest > 50) {
        nx.disabled = true; nx.classList.add("later");
        setTimeout(() => { if (nx.isConnected) { nx.disabled = false; nx.classList.remove("later"); nx.classList.add("appear"); } }, rest);
      }
      /* Neue Frage: Antworten erscheinen nacheinander und sind erst dann wählbar */
      const opts = el.querySelector(".options:not(.locked)");
      const arm = () => { if (opts) { opts.classList.add("arming"); setTimeout(() => opts.classList.remove("arming"), 1100); } };
      if (reading) {
        /* Lesezeit: erst die Frage, dann erscheinen die Antworten nacheinander */
        const stage = el.querySelector(".q-stage");
        setTimeout(() => {
          if (!stage.isConnected) return;
          stage.classList.remove("reading", "q-enter"); void stage.offsetWidth; stage.classList.add("q-enter");
          arm(); const tv = stage.querySelector("#tv"); if (tv && !tv.disabled) tv.focus();
        }, readUntil - Date.now());
      } else if (isNewQ) arm();
      pulse();
    }
    /* eigenes Pferd nach der Antwort: richtig = galoppiert los, falsch = stolpert und bleibt stehen */
    const runHtml = (ans) => {
      const mineI = ((state.watchPs || []).find((p) => p.me) || {}).i || 0;
      const horse = window.QuizRace && window.QuizRace.mini ? window.QuizRace.mini(mineI) : "🐎";
      return `<div class="ans-run ${ans.ok ? "ok" : "no"}" aria-hidden="true"><div class="ar-track"><span class="ar-horse">${horse}</span>${ans.ok ? "" : `<span class="ar-dizzy">💫</span>`}</div>
        <p class="ar-txt">${ans.ok ? (ans.bonus ? "Doppelter Sprung nach vorn! Lies dir die Erklärung durch." : "Dein Pferd galoppiert ein Stück nach vorn. Lies dir die Erklärung durch.") : "Dein Pferd ist gestolpert. Schau dir die richtige Lösung genau an."}</p></div>`;
    };
    /* Stempel nach der Antwort */
    const stampHtml = (ans) => `<div class="ans-fx ${ans.ok ? "ok" : "no"}" aria-hidden="true"><span class="ans-stamp">${ans.ok ? (ans.bonus ? "RICHTIG! +2 ★" : "RICHTIG! +1") : "LEIDER FALSCH"}</span></div>`;
    async function send(idx, given) {
      if (busy) return; busy = true;
      try {
        const r = await rpc("quiz_answer", { p_code: code, p_pid: me.pid, p_token: me.token, p_q: idx, p_given: given });
        state.answers[idx] = { q: idx, ok: r.ok, given, a: r.a, e: r.e, bonus: !!r.bonus };
        cur = idx; freshAns = true;
        waitMs = waitFor(r.ok, r.e); waitUntil = Date.now() + waitMs;   /* falsch: länger, um die richtige Antwort zu lesen */
      } catch (e) {
        if (isGone(e)) { busy = false; gone(); return; }
        if (String(e.message) === "CLOSED") state.status = "closed";
        else if (String(e.message) === "TIME_UP") state.endAt = Date.now();
        else if (String(e.message) === "GOAL_DONE") { goalDone = true; try { apply(await rpc("quiz_player_state", { p_code: code, p_pid: me.pid, p_token: me.token })); } catch { /* beim nächsten Poll */ } }
        else note = errText(e);
      }
      busy = false; render(); pollRank();
    }
    const acLobbyText = (on) => (on ? `🛡 Anti-Cheat an: Bleib im Quiz-Fenster – wer länger als 3 Sekunden zu einer anderen App wechselt, bekommt <b>−1 Punkt</b>.` : "");
    function renderLobby() {
      show(`${head}<div class="win lobby"><div class="bar"><span class="d"></span><span class="id">WARTERAUM</span></div>
        <div class="body"><p class="kick">${esc(state.title)}</p><p class="say">Du bist dabei, ${esc(me.nick)}.</p>
        <p class="sub" style="margin-top:8px">Gleich geht es los. Die Lehrkraft startet das Quiz.</p>
        <div class="waitdots" aria-hidden="true"><i></i><i></i><i></i></div>
        <p class="sub" id="tlInfo">${state.tl ? `⏱ Zeit für das ganze Quiz: <b>${fmtT(state.tl)} Min</b>` : ""}</p>
        <p class="sub ac-info" id="acInfo">${acLobbyText(state.anticheat)}</p>
        <p class="sub"><b id="cnt">${state.count ?? 1}</b> <span id="cntl">${(state.count ?? 1) === 1 ? "Person" : "Personen"}</span> im Raum · Ziel: ${goalN()} richtige · höchstens ${allN()} Fragen, eigene Reihenfolge</p></div></div>
        <h3 class="section-head">Spiel zum Warten</h3>${window.QuizGame ? QuizGame.html() : ""}`);
      const stopGame = window.QuizGame ? QuizGame.mount(root, [...me.nick].reduce((a, c) => a + c.charCodeAt(0), 0), { onScore: (sc) => { rpc("quiz_game_score", { p_code: code, p_pid: me.pid, p_token: me.token, p_score: sc }).catch(() => {}); } }) : () => {};
      let ge = state.ge ?? null;                       /* Goldrausch der Lehrkraft: nur auf Änderungen reagieren */
      every(2000, async () => {
        let s2;
        try { s2 = await rpc("quiz_player_state", { p_code: code, p_pid: me.pid, p_token: me.token }); } catch (e) { if (isGone(e)) gone(); return; }
        if (s2.ge != null) { if (ge != null && s2.ge > ge && stopGame.rush) stopGame.rush(); ge = s2.ge; }
        if (s2.status === "lobby") {
          state.anticheat = s2.anticheat !== false;
          const ti = root.querySelector("#tlInfo"); if (ti) ti.innerHTML = s2.tl ? `⏱ Zeit für das ganze Quiz: <b>${fmtT(s2.tl)} Min</b>` : "";
          const ai = root.querySelector("#acInfo"); if (ai) ai.innerHTML = acLobbyText(state.anticheat);
          const c = root.querySelector("#cnt"), l = root.querySelector("#cntl"); if (c) c.textContent = s2.count; if (l) l.textContent = s2.count === 1 ? "Person" : "Personen";
          return;
        }
        clearTimer(); apply(s2); countdown();
      });
      const stopPoll = stopTimer; stopTimer = () => { stopPoll(); stopGame(); };
    }
    function countdown() {
      if (state.status !== "open") { render(); return; }
      inCountdown = true;
      let k = 3;
      const tick = () => {
        show(`<div class="countdown" aria-live="assertive"><span class="cd-num${k === 0 ? " go" : ""}">${k > 0 ? k : "Los!"}</span><p class="cd-sub">${k > 0 ? "Mach dich bereit …" : "Viel Erfolg!"}</p></div>`);
        if (k-- < 0) { inCountdown = false; render(); return; }
        setTimeout(tick, k < 0 ? 600 : 800);
      };
      tick();
    }
    function ownScore() {
      const v = Object.values(state.answers), ok = v.filter((x) => x.ok).length, b = v.filter((x) => x.bonus).length, pen = state.pen || 0;
      return { ok, b, pen, pts: ok + b - pen, n: answeredN() };
    }
    function scoreDetail(s) {
      let t = "richtig";
      if (s.b) t += ` + ${s.b} Bonuspunkt${s.b > 1 ? "e" : ""} (Aufholbonus)`;
      if (s.pen) t += ` − ${s.pen} Strafpunkt${s.pen > 1 ? "e" : ""} (Fenster verlassen)`;
      if (s.b || s.pen) t += ` = <b>${s.pts} Punkt${Math.abs(s.pts) === 1 ? "" : "e"}</b>`;
      return t;
    }
    const nickSeed = () => [...me.nick].reduce((a, c) => a + c.charCodeAt(0), 0);
    function renderWait() {
      const s = ownScore(), hasGame = !!window.QuizGame;
      let waitTab = "race", stopWaitGame = null, lastWatch = null;
      show(`${head}${rankHtml()}${segs(-1)}
        <div class="win" style="margin-top:20px"><div class="bar"><span class="d"></span><span class="id">FERTIG</span></div>
        <div class="body"><p class="kick">Dein Ergebnis</p><p class="score">${s.ok}<span style="font-size:.5em;color:var(--ink-2)"> / ${s.n}</span></p>
        <p class="sub" style="margin-top:6px">${scoreDetail(s)}</p><p class="sub" style="margin-top:12px">${hasGame ? "Du bist fertig. Schau live beim Rennen zu oder spiel Hürdenritt weiter, bis die Lehrkraft beendet." : "Du bist fertig. Unten siehst du live, wie die anderen noch laufen. Wenn die Lehrkraft beendet, siehst du alle Antworten."}</p></div></div>
        ${hasGame ? `<div class="wait-tabs" role="tablist" aria-label="Ansicht nach dem Quiz">
          <button class="btn sm on" id="tabRace" type="button" role="tab" aria-selected="true">🏁 Rennen live</button>
          <button class="btn sm ghost" id="tabGame" type="button" role="tab" aria-selected="false">🐴 Weiterspielen</button>
        </div>` : `<h3 class="section-head">Das Rennen live</h3>`}
        <div id="paneRace"><div id="raceSlot"></div><p style="margin-top:16px"><button class="btn ghost block" id="rev">Meine Antworten ansehen</button></p></div>
        ${hasGame ? `<div id="paneGame" hidden></div>` : ""}`);
      root.querySelector("#rev").onclick = () => { cur = 0; renderReview(); };
      const paintWatch = (w) => {
        const wn = goalOf(w.n, w.goal), ps = w.players.map((p, i) => ({ ...p, i, r: [], fin: finOf(p, w.n, wn) }));
        const o = { hide: false, beamer: false, detail: false, bonus: !!w.bonus, anticheat: !!w.anticheat, closed: false, watch: true, me: (ps.find((p) => p.me) || {}).id };
        const cur0 = root.querySelector("#race");
        if (cur0 && cur0.dataset.sig === QuizRace.sig(ps, wn, o)) { QuizRace.update(cur0, ps, wn, o); return; }
        const holder = cur0 || root.querySelector("#raceSlot");
        if (!holder) return;
        holder.outerHTML = QuizRace.html(ps, wn, o);
        QuizRace.update(root.querySelector("#race"), ps, wn, o);
      };
      if (hasGame) {
        const tR = root.querySelector("#tabRace"), tG = root.querySelector("#tabGame");
        const pR = root.querySelector("#paneRace"), pG = root.querySelector("#paneGame");
        const setTab = (next) => {
          if (waitTab === next) return;
          waitTab = next;
          const isG = next === "game";
          tR.classList.toggle("on", !isG); tR.classList.toggle("ghost", isG); tR.setAttribute("aria-selected", String(!isG));
          tG.classList.toggle("on", isG); tG.classList.toggle("ghost", !isG); tG.setAttribute("aria-selected", String(isG));
          pR.hidden = isG; pG.hidden = !isG;
          if (isG) {
            pG.innerHTML = QuizGame.html();
            stopWaitGame = QuizGame.mount(pG, nickSeed(), {});
          } else {
            if (stopWaitGame) { stopWaitGame(); stopWaitGame = null; }
            pG.innerHTML = "";
            if (lastWatch) paintWatch(lastWatch);
          }
        };
        tR.onclick = () => setTab("race");
        tG.onclick = () => setTab("game");
      }
      const poll = async () => {
        let w;
        try { w = await rpc("quiz_watch_state", { p_code: code, p_pid: me.pid, p_token: me.token }); } catch (e) { if (isGone(e)) { gone(); return; } throw e; }
        if (w.status === "closed") { apply(await rpc("quiz_player_state", { p_code: code, p_pid: me.pid, p_token: me.token })); render(); return; }
        lastWatch = w; applyWatch(w); paintRank();
        if (ended()) { render(); return; }
        if (waitTab === "race") paintWatch(w);
      };
      poll().catch(() => {});
      every(2000, poll);
      const stopPoll = stopTimer;
      stopTimer = () => { stopPoll(); if (stopWaitGame) { stopWaitGame(); stopWaitGame = null; } };
    }
    function reviewLine(q, x, showExp) {
      if (!x) return `<li class=""><b>–</b><span>${esc(q.q)}</span></li>`;
      let sub = "";
      if (q.t === "est") {
        sub = `<br><span class="hint">Dein Tipp: ${esc(estVal(x.given, q.unit))} · Lösung: ${esc(estVal(x.a, q.unit))}${x.ok ? " · 🏆 Am nächsten dran" : ""}</span>`;
      } else if (!x.ok) {
        sub = `<br><span class="hint">Richtig: ${esc(solText(q, x.a))}</span>`;
      }
      return `<li class="${x.ok ? "ok" : "no"}"><b>${x.ok ? "✓" : "✗"}</b><span>${esc(q.q)}${sub}${showExp && x.e ? `<br><span class="hint">${esc(x.e)}</span>` : ""}</span></li>`;
    }
    function renderReview() {
      clearTimer();
      show(`${head}<h2 class="h2">Deine Antworten</h2><ul class="review" style="margin-top:14px">${plan().map((i) => reviewLine(state.questions[i], state.answers[i], false)).join("")}</ul>
        <p style="margin-top:16px"><button class="btn block" id="bk">Zurück</button></p>`);
      root.querySelector("#bk").onclick = () => { cur = null; render(); };
    }
    /* Persönlicher Lernzettel: was war falsch oder offen, mit richtiger Antwort, Erklärung und Thema */
    function missed() {
      return plan().map((i) => ({ q: state.questions[i], x: state.answers[i], i })).filter((m) => (m.x ? !m.x.ok : !finished()));
    }
    const rightText = (m) => (m.x ? solText(m.q, m.x.a) : "");
    function learnHtml() {
      const all = missed(), ms = all.filter((m) => m.x), open = all.filter((m) => !m.x);
      const openHtml = open.length ? `<details class="add" style="margin-top:12px"><summary>${open.length} Frage${open.length > 1 ? "n" : ""} nicht beantwortet</summary><div class="in"><ul class="review">${open.map((m) => `<li><b>–</b><span>${esc(m.q.q)}</span></li>`).join("")}</ul></div></details>` : "";
      if (!ms.length && open.length) return `<div class="learn"><h3 class="section-head">Zum Wiederholen</h3><p class="sub">Alles Beantwortete war richtig.</p>${openHtml}</div>`;
      if (!ms.length) return `<div class="learn ok"><h3 class="section-head">Zum Wiederholen</h3><p class="sub">Alles richtig. Da gibt es nichts nachzulernen.</p></div>`;
      const groups = new Map();
      ms.forEach((m) => { const k = m.q.s || ""; if (!groups.has(k)) groups.set(k, { u: m.q.u || "", items: [] }); groups.get(k).items.push(m); });
      return `<div class="learn"><h3 class="section-head">Das solltest du wiederholen</h3>
        ${[...groups].map(([k, g]) => `<div class="lg">${k ? `<p class="lt">${esc(k)}${/^https:\/\//.test(g.u) ? ` · <a href="${esc(g.u)}" target="_blank" rel="noopener">im Lernraum üben</a>` : ""}</p>` : ""}
          <ul class="review">${g.items.map((m) => `<li class="no"><b>${m.x ? "✗" : "–"}</b><span>${esc(m.q.q)}${m.x ? `<br><span class="hint">${m.q.t === "est" ? `Dein Tipp: ${esc(estVal(m.x.given, m.q.unit))} · Lösung: ${esc(rightText(m))}` : `Richtig: ${esc(rightText(m))}`}</span>${m.x.e ? `<br><span class="hint">${esc(m.x.e)}</span>` : ""}` : `<br><span class="hint">Nicht beantwortet</span>`}</span></li>`).join("")}</ul></div>`).join("")}
        ${openHtml}<button class="btn pink block" id="bSave" type="button" style="margin-top:12px">Lernzettel speichern</button>
        <p class="hint" style="margin:6px 0 0">Der Raum wird nach 24 Stunden gelöscht. Speichere dir den Lernzettel, dann kannst du später nachlernen. Er bleibt nur auf deinem Gerät.</p></div>`;
    }
    async function saveLearn() {
      const wrong = missed().filter((m) => m.x), open = missed().filter((m) => !m.x);
      const lines = [`Lernzettel · ${state.title}`, `Falsch: ${wrong.length} · nicht beantwortet: ${open.length} · beantwortet: ${answeredN()} Fragen`, ""];
      wrong.forEach((m, k) => {
        lines.push(`${k + 1}. ${m.q.q}`);
        if (m.x) { lines.push(`   Richtig: ${rightText(m)}`); if (m.x.e) lines.push(`   Merke: ${m.x.e}`); } else lines.push("   (nicht beantwortet)");
        if (m.q.s) lines.push(`   Thema: ${m.q.s}${m.q.u ? " · " + m.q.u : ""}`);
        lines.push("");
      });
      if (open.length) { lines.push("Nicht beantwortet:"); open.forEach((m) => lines.push(`- ${m.q.q}${m.q.s ? " (" + m.q.s + ")" : ""}`)); }
      const text = lines.join("\n");
      try { if (navigator.share) { await navigator.share({ title: `Lernzettel ${state.title}`, text }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" })); a.download = "lernzettel.txt";
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }
    function cerList() {
      const ps = state.watchPs || [];
      return ranked(ps).map((p) => ({ ...p, pts: pts(p) }));
    }
    function openCer() {
      const list = cerList(); if (!list.length) return;
      const pos = list.findIndex((p) => p.me) + 1;
      const o = { n: state.watchN || goalN(), hide: false, meLine: pos ? `Du bist Platz ${pos} von ${list.length}.` : "" };
      openOverlay(QuizCeremony.html(list, o), "ov-cer", (ov) => { ovStop = QuizCeremony.play(ov, list, o); });
    }
    async function renderEnd() {
      clearTimer();
      const s = ownScore(), timeUp = state.status !== "closed";
      show(`${head}<div class="win"><div class="bar"><span class="d"></span><span class="id">${timeUp ? "ZEIT ABGELAUFEN" : "QUIZ BEENDET"}</span></div>
        <div class="body"><p class="kick">${esc(state.title)}</p><p class="score">${s.ok}<span style="font-size:.5em;color:var(--ink-2)"> / ${s.n}</span></p>
        <p class="sub" style="margin-top:6px">${scoreDetail(s)}</p>
        <p class="sub" style="margin-top:10px">${answeredN() < s.n ? `Du hast ${answeredN()} von ${s.n} Fragen beantwortet.` : "Gut gemacht."}</p></div></div>
        <div id="rkBox"></div>
        ${window.QuizGame ? `<p style="margin-top:12px"><button class="btn ghost block" id="bPlayMore" type="button">🐴 Hürdenritt weiterspielen</button></p>` : ""}
        ${learnHtml()}
        <h3 class="section-head">Alle Fragen</h3>
        <ul class="review">${plan().map((i) => reviewLine(state.questions[i], state.answers[i], true)).join("")}</ul>
        <p style="margin-top:20px"><button class="btn ghost block" id="leave">Raum verlassen</button></p>`);
      const pm = root.querySelector("#bPlayMore");
      if (pm && window.QuizGame) pm.onclick = () => {
        openOverlay(`<div class="qz"><h2 class="h1" style="font-size:24px">Hürdenritt weiterspielen</h2><p class="hint">Dein Ergebnis und dein Lernzettel bleiben dahinter erhalten. Rekord und Pferde-Skins werden lokal gespeichert.</p>${QuizGame.html()}</div>`, "ov-game", (o) => { ovStop = QuizGame.mount(o, nickSeed(), {}); });
      };
      try {
        applyWatch(await rpc("quiz_watch_state", { p_code: code, p_pid: me.pid, p_token: me.token }));
        const box = root.querySelector("#rkBox");
        if (box && state.rank) {
          box.innerHTML = `<h3 class="section-head">Dein Platz</h3><div class="rank-big"><div><div class="v">${state.rank.any ? state.rank.pos : "–"}<small style="font-size:.45em"> von ${state.rank.n}</small></div><div class="k">Platz</div></div><div><div class="v">${ownPts()}</div><div class="k">Punkte</div></div></div>
            <button class="btn pink block" id="bCer" type="button" style="margin-top:12px">🏆 Siegerehrung ansehen</button>`;
          box.querySelector("#bCer").onclick = openCer;
          if (!cerShown && state.rank.any) { cerShown = true; openCer(); }
        }
      } catch (e) { if (isGone(e)) { gone(); return; } }
      const sv = root.querySelector("#bSave");
      if (sv) sv.onclick = saveLearn;
      root.querySelector("#leave").onclick = () => { store.del(`quiz.player.${code}`); location.hash = "#/"; };
    }
    render();
  }

  /* ── Lehrkraft: Ergebnis als Tabelle (CSV für Excel) ──────────── */
  /* Läuft nur im Browser der Lehrkraft. Spalten mit Semikolon und UTF-8-BOM, damit Excel (deutsch) Umlaute und Spalten richtig öffnet. */
  function exportCsv(st, ps, code) {
    const n = goalOf(st.questions.length, st.goal);
    const cell = (v) => {
      let s = String(v ?? "");
      if (typeof v !== "number" && /^[=+\-@\t\r]/.test(s)) s = "'" + s; /* Schutz vor Formeln in Spitznamen */
      return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const line = (a) => a.map(cell).join(";");
    const d = new Date(), day = d.toISOString().slice(0, 10);
    const rows = [
      line(["Quiz", st.title || ""]), line(["Raum", code]), line(["Datum", d.toLocaleDateString("de-DE")]), line(["Aufholbonus", st.bonus ? "an" : "aus"]), line(["Anti-Cheat", st.anticheat ? "an" : "aus"]), line(["Ziel", `${n} richtige (von ${st.questions.length} Fragen)`]), "",
      line(["Nr", "Spitzname", "Richtig", "Falsch", "Nicht beantwortet", "Bonuspunkte", "Strafpunkte", "Punkte gesamt", "Prozent richtig", "Zeit bis Ziel", "Zeit bis letzte richtige Antwort", ...st.questions.map((_, i) => `Frage ${i + 1}`)])
    ];
    ranked(ps).forEach((p, k) => {
      const wrong = p.r.filter((x) => x === false).length;
      rows.push(line([k + 1, p.nick, p.ok, wrong, st.questions.length - p.ok - wrong, p.bn || 0, p.pen || 0, pts(p), p.done ? Math.round((100 * p.ok) / p.done) + " %" : "", p.ft == null ? "" : fmtT(p.ft), p.lt == null ? "" : fmtT(p.lt), ...p.r.map((x) => (x === true ? "richtig" : x === false ? "falsch" : "–"))]));
    });
    rows.push("", line(["Frage", "Text", "Beantwortet", "Richtig", "Quote richtig"]));
    st.questions.forEach((q, i) => {
      const a = ps.filter((p) => p.r[i] !== null), k = a.filter((p) => p.r[i] === true).length;
      rows.push(line([i + 1, q.q, a.length, k, a.length ? Math.round((100 * k) / a.length) + " %" : ""]));
    });
    const blob = new Blob(["\ufeff" + rows.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = `quiz-${code}-${day}.csv`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  /* ── Lehrkraft: Quiz zusammenstellen ─────────────────────────── */
  /* Kursfragen kommen aus dem Lernraum (nur lesend, öffentlich) */
  const COURSE_BASE = "https://lernen.yannikbrand.eu/app/";
  let courseCache = null;
  function plain(html) { const d = document.createElement("div"); d.innerHTML = html; return d.textContent.replace(/\s+/g, " ").trim(); }
  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error(src)); document.head.appendChild(s); });
  }
  async function loadCourses() {
    if (courseCache) return courseCache;
    const html = await (await fetch(COURSE_BASE + "index.html")).text();
    const files = [...html.matchAll(/<script src="(kurse\/[a-z0-9-]+\.js)"><\/script>/g)].map((m) => m[1]).filter((f) => !/materialien\.js$/.test(f));
    await loadScript(COURSE_BASE + "content.js");
    for (const f of files) { try { await loadScript(COURSE_BASE + f); } catch { /* Kurs überspringen */ } }
    const out = [];
    for (const s of (window.LERNRAUM && window.LERNRAUM.subjects) || []) {
      const topics = [];
      for (const t of s.topics || []) {
        const qs = [];
        for (const st of t.steps || []) if (st.type === "quiz") for (const q of st.questions || []) {
          if (!q.options || q.options.length < 2 || q.options.length > 4) continue;
          qs.push({ t: "mc", q: plain(q.q), o: q.options.map(plain), a: q.answer, e: q.explain ? plain(q.explain) : "", s: `${s.name} · ${t.title}`.slice(0, 120), u: s.id ? `${COURSE_BASE}#/f/${encodeURIComponent(s.id)}` : "" });
        }
        if (qs.length) topics.push({ title: t.title, qs });
      }
      if (topics.length) out.push({ name: `${s.fach || ""} · ${s.name}`, topics });
    }
    return (courseCache = out);
  }

  /* Datei-Import: CSV (Excel, Semikolon) oder JSON */
  function parseCsv(txt) {
    txt = txt.replace(/^\uFEFF/, "");
    const first = txt.split(/\r?\n/)[0] || "";
    const d = [";", "\t", ","].map((c) => [c, first.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
    const rows = []; let row = [], cell = "", q = false;
    for (let i = 0; i < txt.length; i++) {
      const c = txt[i];
      if (q) { if (c === '"') { if (txt[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === d) { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && txt[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
      else cell += c;
    }
    row.push(cell); rows.push(row);
    return rows.filter((r) => r.some((x) => x.trim()));
  }
  /* Zahlenfrage bauen: Lösung als Zahl oder Text ("1.250,50"), Abweichung als "0,01" (absolut) oder "1 %" (Prozent) */
  function mkNum(q, a, unit, tol, e, meta = {}, pct = false) {
    const av = typeof a === "number" ? a : numCands(a)[0];
    const ts = String(tol ?? "").trim(), dp = pct || /%\s*$/.test(ts), raw = ts.replace(/%\s*$/, "").trim();
    const dv = typeof tol === "number" ? tol : raw ? numCands(raw)[0] : 0;
    const item = { t: "num", q, a: av, unit: String(unit ?? "").trim().slice(0, 12), d: Math.abs(dv ?? NaN), e, ...meta };
    if (!item.unit) delete item.unit;
    if (dp) item.dp = true;
    return item;
  }
  /* Schätzfrage (Slider) bauen: nur wer am nächsten dran ist, bekommt den Punkt */
  function mkEst(q, a, min, max, step, unit, e, meta = {}) {
    const av = typeof a === "number" ? a : numCands(a)[0];
    const mn = typeof min === "number" ? min : numCands(min)[0];
    const mx = typeof max === "number" ? max : numCands(max)[0];
    const stRaw = step === "" || step == null ? null : (typeof step === "number" ? step : numCands(step)[0]);
    const item = { t: "est", q, a: av, min: mn, max: mx, unit: String(unit ?? "").trim().slice(0, 12), e, ...meta };
    if (Number.isFinite(stRaw) && stRaw > 0) item.step = stRaw;
    if (!item.unit) delete item.unit;
    return item;
  }
  function importFile(name, txt) {
    txt = txt.replace(/^\s*```[a-z]*\s*$/gim, "").trim();
    const out = [], problems = []; let title = "";
    const add = (q, e, i) => { const bad = checkQ(q); if (bad) problems.push(`Zeile/Frage ${i}: ${bad}`); else out.push(q); };
    function checkQ(q) {
      if (!q.q || q.q.length < 3) return "Frage fehlt";
      if (q.t === "text") return q.a.length ? "" : "Antwort fehlt";
      if (q.t === "num") return !Number.isFinite(q.a) ? "richtige Zahl fehlt oder ist keine Zahl" : !Number.isFinite(q.d) ? "Abweichung ist keine Zahl (z. B. 0,01 oder 1 %)" : "";
      if (q.t === "est") return !Number.isFinite(q.a) ? "richtige Zahl fehlt" : (!Number.isFinite(q.min) || !Number.isFinite(q.max) || q.max <= q.min) ? "Min/Max für Slider fehlt oder Max ≤ Min" : "";
      if (q.o.length < 2) return "mindestens 2 Antworten";
      return Number.isInteger(q.a) && q.a >= 0 && q.a < q.o.length ? "" : "richtige Antwort fehlt oder passt nicht";
    }
    if (/\.json$/i.test(name) || /^\s*[\[{]/.test(txt)) {
      let j; try { j = JSON.parse(txt); } catch { return { error: "Die JSON-Datei ist kaputt (Kommas oder Klammern prüfen)." }; }
      if (!Array.isArray(j)) { title = j.title || ""; j = j.questions || j.fragen || []; }
      j.forEach((x, i) => {
        const q = String(x.q ?? x.frage ?? "").trim(), e = String(x.e ?? x.explain ?? x.erklaerung ?? "").trim();
        const o = x.o ?? x.options ?? x.antworten, a = x.a ?? x.answer ?? x.richtig;
        const src = String(x.s ?? x.thema ?? "").trim().slice(0, 120), url = /^https:\/\//.test(String(x.u ?? "")) ? String(x.u).slice(0, 300) : "";
        const anim = String(x.anim ?? x.fx ?? "").trim().toLowerCase().slice(0, 20);
        const meta = {};
        if (src) meta.s = src;
        if (url) meta.u = url;
        if (anim && window.QuizFx && QuizFx.NAMES[anim]) meta.anim = anim;
        const ty = String(x.t ?? x.typ ?? x.type ?? "").toLowerCase();
        if (["est", "schätzen", "schaetzen", "estimate", "slider"].includes(ty)) add(mkEst(q, a, x.min, x.max, x.step ?? x.schritt, x.unit ?? x.einheit, e, meta), e, i + 1);
        else if (["num", "zahl", "number"].includes(ty)) add(mkNum(q, a, x.unit ?? x.einheit, x.tol ?? x.toleranz ?? x.abweichung ?? x.d, e, meta, x.dp === true), e, i + 1);
        else if (Array.isArray(o)) add({ t: "mc", q, o: o.map((v) => String(v).trim()), a: Number(a), e, ...meta }, e, i + 1);
        else add({ t: "text", q, a: [].concat(a ?? []).map((v) => String(v).trim()).filter(Boolean), e, ...meta }, e, i + 1);
      });
    } else {
      let rows = parseCsv(txt);
      if (rows.length && /^frage$/i.test(rows[0][0].trim())) rows.shift();
      rows.forEach((r, i) => {
        const c = r.map((v) => v.trim()), q = c[0], e = c[7] || "", key = (c[5] || "").toUpperCase();
        if (key === "SCHAETZEN" || key === "SCHÄTZEN" || key === "EST") add(mkEst(q, c[1] || "", c[2] || "", c[3] || "", null, c[4], e), e, i + 1);
        else if (key === "ZAHL" || key === "NUM") add(mkNum(q, c[1] || "", c[2], c[3], e), e, i + 1);
        else if (key === "TEXT" || key === "KURZ") add({ t: "text", q, a: (c[1] || "").split("|").map((v) => v.trim()).filter(Boolean), e }, e, i + 1);
        else {
          const o = c.slice(1, 5).filter(Boolean), k = "ABCD".indexOf(key[0] || "?");
          const idx = k >= 0 ? k : Number(key) - 1;
          add({ t: "mc", q, o, a: idx, e }, e, i + 1);
        }
      });
    }
    return { qs: out, problems, title };
  }
  const TEMPLATE = "Frage;Antwort A;Antwort B;Antwort C;Antwort D;Richtig;;Erklärung\n" +
    "Was ist die Hauptstadt von Deutschland?;Berlin;München;Hamburg;Köln;A;;Berlin ist seit 1990 Hauptstadt.\n" +
    "Die Erde ist eine Scheibe.;Richtig;Falsch;;;B;;Sie ist (fast) eine Kugel.\n" +
    "Wie heißt die Kündigung durch den Arbeitgeber?;Arbeitgeberkündigung | ordentliche Kündigung;;;;TEXT;;Bei TEXT stehen mehrere richtige Schreibweisen in Spalte B, getrennt mit |.\n" +
    "Ein Artikel kostet netto 1.050,84 €. Wie hoch ist der Bruttopreis bei 19 % USt?;1250,50;€;0,01;;ZAHL;;Bei ZAHL: Spalte B richtige Zahl, C Einheit, D erlaubte Abweichung (0,01 oder 1 %).\n" +
    "Wie hoch ist der Mount Everest?;8849;2000;11000;m;SCHAETZEN;;Bei SCHAETZEN (Slider, Nächster gewinnt): B Lösung, C Min, D Max, E Einheit.\n";

  const KI_PROMPT = `Du bist Lehrkraft-Assistenz und erstellst ein kurzes Wiederholungsquiz für den Stundenende-Check.

THEMA / MATERIAL: [hier Thema nennen oder Text, Arbeitsblatt, Stichpunkte einfügen]
KLASSE / NIVEAU: [z. B. Berufskolleg, 1. Ausbildungsjahr, einfaches Leseniveau]
ANZAHL FRAGEN: [z. B. 8]

Regeln:
- Alle Fragen müssen sich allein aus dem genannten Material beantworten lassen.
- Kurze Sätze, einfache Sprache, keine Tricksfragen, keine Mehrdeutigkeit.
- Pro Frage genau EINE richtige Antwort und 2 bis 4 Antwortmöglichkeiten. Falsche Antworten sollen typische Fehler zeigen.
- Keine Antworten wie "alle richtig" oder "keine richtig". Die richtige Antwort nicht immer an dieselbe Stelle setzen.
- Spalte "Erklärung": ein kurzer Satz, warum die Antwort stimmt.
- Für Fachbegriffe darfst du einzelne Kurzantwort-Fragen einbauen (Richtig = TEXT, richtige Schreibweisen in Spalte B, getrennt mit |).
- Für Rechenaufgaben nimm Zahlenfragen (Richtig = ZAHL): Spalte B die richtige Zahl (z. B. 1250,50), Spalte C die Einheit (z. B. €, daN, %), Spalte D die erlaubte Abweichung für Rundungen (z. B. 0,01 oder 1 %). Rechne jede Lösung zweimal nach.
- Für Schätzfragen am Slider (nur wer am nächsten dran ist, bekommt den Punkt) nimm Richtig = SCHAETZEN: Spalte B Lösung, C Min, D Max, E Einheit (optional). Min und Max asymmetrisch wählen, damit die Lösung nicht in der Mitte liegt.

Ausgabeformat: NUR eine CSV-Tabelle in einem Codeblock, Trennzeichen Semikolon, keine Zusatztexte. Erste Zeile genau so:
Frage;Antwort A;Antwort B;Antwort C;Antwort D;Richtig;;Erklärung
Danach eine Zeile pro Frage. In der Spalte "Richtig" steht A, B, C oder D (bei Kurzantwort TEXT, bei Rechenaufgabe ZAHL, bei Schätzfrage SCHAETZEN). Die siebte Spalte bleibt leer.

Beispiel:
Was ist die Hauptstadt von Deutschland?;Berlin;München;Hamburg;Köln;A;;Berlin ist seit 1990 Hauptstadt.
Wie nennt man die Kündigung durch den Arbeitgeber?;Arbeitgeberkündigung | ordentliche Kündigung;;;;TEXT;;Der Arbeitgeber beendet das Arbeitsverhältnis.
Eine Ware kostet 80 € netto. Wie hoch ist der Bruttopreis bei 19 % USt?;95,20;€;0,01;;ZAHL;;80 € · 1,19 = 95,20 €.
Wie hoch ist der Mount Everest?;8849;2000;11000;m;SCHAETZEN;;Der Mount Everest ist 8.849 m hoch.`;

  /* Demo-Quiz (für Lehrkraft zum Ausprobieren): Deutsche Geschichte, 10 Fragen */
  const DEMO_TITLE = "Deutsche Geschichte";
  const DEMO_QS = [
    { t: "mc", q: "In welchem Jahr wurde das Deutsche Kaiserreich gegründet?", o: ["1848", "1871", "1914", "1933"], a: 1, e: "1871 wurde Wilhelm I. in Versailles zum Kaiser ausgerufen." },
    { t: "mc", q: "Wer war der erste Reichskanzler des Kaiserreichs?", o: ["Otto von Bismarck", "Paul von Hindenburg", "Konrad Adenauer", "Gustav Stresemann"], a: 0, e: "Bismarck war von 1871 bis 1890 Reichskanzler." },
    { t: "mc", q: "In welchem Jahr begann der Erste Weltkrieg?", o: ["1905", "1914", "1918", "1939"], a: 1, e: "Der Erste Weltkrieg dauerte von 1914 bis 1918." },
    { t: "mc", q: "Die Weimarer Republik war die erste Demokratie in Deutschland.", o: ["Richtig", "Falsch"], a: 0, e: "Sie wurde nach dem Ende des Kaiserreichs 1918/1919 gegründet." },
    { t: "mc", q: "In welchem Jahr wurde Adolf Hitler zum Reichskanzler ernannt?", o: ["1923", "1929", "1933", "1939"], a: 2, e: "Am 30. Januar 1933 begann die Zeit des Nationalsozialismus." },
    { t: "mc", q: "Mit dem Überfall auf welches Land begann 1939 der Zweite Weltkrieg?", o: ["Frankreich", "Österreich", "Polen", "Russland"], a: 2, e: "Deutschland überfiel am 1. September 1939 Polen." },
    { t: "mc", q: "In welchem Jahr endete der Zweite Weltkrieg in Europa?", o: ["1943", "1945", "1949", "1961"], a: 1, e: "Am 8. Mai 1945 kapitulierte Deutschland." },
    { t: "mc", q: "In welchem Jahr wurden die Bundesrepublik Deutschland und die DDR gegründet?", o: ["1945", "1949", "1955", "1961"], a: 1, e: "Das Grundgesetz der BRD trat im Mai 1949 in Kraft, die DDR folgte im Oktober 1949." },
    { t: "mc", q: "In welchem Jahr wurde die Berliner Mauer gebaut?", o: ["1949", "1953", "1961", "1989"], a: 2, e: "Der Bau begann am 13. August 1961." },
    { t: "mc", q: "In welchem Jahr wurde Deutschland wiedervereinigt?", o: ["1989", "1990", "1991", "1995"], a: 1, e: "Die Mauer fiel am 9. November 1989, die Einheit folgte am 3. Oktober 1990." }
  ];

  /* Beispiel für Zahlenfragen (Rechenaufgaben), frei erfunden */
  const NUM_TITLE = "Rechenaufgaben";
  const NUM_QS = [
    { t: "num", q: "Eine Ware kostet 80,00 € netto. Wie hoch ist der Bruttopreis bei 19 % Umsatzsteuer?", a: 95.2, d: 0.01, unit: "€", e: "80,00 € · 1,19 = 95,20 €" },
    { t: "num", q: "Listenpreis 1.250,00 €, Rabatt 15 %. Wie hoch ist der Zieleinkaufspreis?", a: 1062.5, d: 0.01, unit: "€", e: "1.250,00 € − 187,50 € Rabatt = 1.062,50 €" },
    { t: "num", q: "Auf 1.062,50 € gibt es 2 % Skonto. Wie viel Euro Skonto sind das?", a: 21.25, d: 0.01, unit: "€", e: "1.062,50 € · 0,02 = 21,25 €" },
    { t: "num", q: "Von 25 gelieferten Paletten sind 3 beschädigt. Wie viel Prozent sind beschädigt?", a: 12, d: 0.1, unit: "%", e: "3 : 25 · 100 = 12 %" },
    { t: "num", q: "Wareneinsatz 240.000 €, durchschnittlicher Lagerbestand 40.000 €. Wie hoch ist die Lagerumschlagshäufigkeit?", a: 6, d: 0, e: "240.000 € : 40.000 € = 6" },
    { t: "num", q: "Eine Ladung hat eine Gewichtskraft von 2.000 daN, der Gleitreibbeiwert ist 0,3. Wie groß ist die Reibungskraft?", a: 600, d: 0, unit: "daN", e: "2.000 daN · 0,3 = 600 daN" }
  ];

  /* Antwortreihenfolge mischen, damit die richtige Antwort nicht immer an derselben Stelle steht.
     Richtig/Falsch, Kurzantworten und Fragen mit „alle/keine …“ bleiben unverändert, reine Zahlen werden aufsteigend sortiert. */
  const rndInt = (n) => { const a = new Uint32Array(1); (window.crypto || { getRandomValues: (x) => { x[0] = Math.random() * 4294967296; } }).getRandomValues(a); return a[0] % n; };
  function shuffleQs(qs) {
    let last = -1, streak = 0;
    return qs.map((q) => {
      if (q.t === "text" || q.t === "num" || q.t === "est" || !Array.isArray(q.o) || q.o.length < 3) { last = -1; streak = 0; return q; }
      if (q.o.some((o) => /^\s*(alle|keine|beide|keiner)\b|\b(alle|keine) (genannten|oben|der)\b/i.test(o))) return q;
      const right = q.o[q.a], num = (o) => parseFloat(String(o).replace(/\./g, "").replace(",", "."));
      let o;
      if (q.o.every((x) => /^\s*-?[\d.,]+/.test(x) && !isNaN(num(x)))) o = [...q.o].sort((x, y) => num(x) - num(y));
      else {
        let tries = 0;
        do {
          o = [...q.o];
          for (let i = o.length - 1; i > 0; i--) { const j = rndInt(i + 1); [o[i], o[j]] = [o[j], o[i]]; }
          tries++;
        } while (tries < 8 && o.indexOf(right) === last && streak >= 1);
      }
      const a = o.indexOf(right);
      streak = a === last ? streak + 1 : 0; last = a;
      return { ...q, o, a };
    });
  }

  const READY_QUIZZES = [
    { id: "ready17", file: "quizzes/allgemeinwissen-17.json", label: "Allgemeinwissen ab 17 (20 Fragen · inkl. Schätzfragen)" },
    { id: "readyGenZ", file: "quizzes/allgemeinwissen-gen-z.json", label: "Allgemeinwissen für Gen Z (25 Fragen · inkl. Schätzfragen)" },
    { id: "readySimplePast", file: "quizzes/simple-past.json", label: "Simple Past – Englisch A2–B1 (15 Fragen)" },
    { id: "ready", file: "quizzes/sechseck-sozialpolitik.json", label: "Sechseck und Sozialpolitik (36 Fragen)" }
  ];

  function viewSetup() {
    let draft = store.get("quiz.draft", { title: "", qs: [] });
    const save = () => store.set("quiz.draft", draft);
    const pin = store.get("quiz.pin", "");
    const el = show(`
      <header class="top"><a class="tag-box" href="#/">← Zurück</a><span class="tag-box ink">Lehrkraft</span></header>
      <h1 class="h1">Neues Quiz</h1>
      <div class="stack" style="margin-top:18px">
        <label class="field"><span>Titel</span><input class="input" id="title" maxlength="80" placeholder="Quiz am Stundenende" value="${esc(draft.title)}"></label>
        ${LIVE ? `<label class="field"><span>Lehrer-PIN${pin ? " (gespeichert)" : ""}</span><input class="input" id="pin" type="password" autocomplete="off" value="${esc(pin)}"></label>` : ""}
        <div class="sec-bar">
          <h3 class="section-head">Fragen · <span id="cnt"></span></h3>
          <button class="txt-btn danger" id="clearQ" type="button">Alle löschen</button>
        </div>
        <ol class="chosen" id="chosen"></ol>
        <h3 class="section-head">Fragen hinzufügen</h3>
        <div class="add-group">
          <details class="add" id="dReady"><summary>Fertige Quizze laden</summary><div class="in" id="readyBox"></div></details>
          <details class="add" id="dCourse"><summary>Aus einem Kurs wählen</summary><div class="in" id="courseBox"><p class="hint">Lade Kurse …</p></div></details>
          <details class="add" id="dOwn"><summary>Eigene Frage schreiben</summary><div class="in" id="ownBox"></div></details>
          <details class="add" id="dFile"><summary>Quiz aus Datei laden</summary><div class="in" id="fileBox"></div></details>
          <details class="add" id="dKi"><summary>Quiz mit KI erstellen</summary><div class="in" id="kiBox"></div></details>
        </div>
        <div class="goal-row" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:14px"><label for="goal">Ziel:</label><input type="number" id="goal" min="1" step="1" inputmode="numeric" style="width:5.5em"><span id="goalTxt"></span></div>
        <p class="hint" style="margin:4px 0 10px">Wer so viele richtig hat, ist im Ziel (mit Aufholbonus zählt eine richtige doppelt). Bis dahin kommen weitere Fragen, höchstens alle. Alle bekommen zuerst dieselben, zufällig ausgewählten Fragen, jede Person in eigener Reihenfolge. Sobald 5 Personen im Ziel sind (oder alle fertig), endet das Quiz und die Siegerehrung startet. Es gewinnt, wer die meisten Punkte hat; bei Gleichstand, wer zuerst im Ziel war.</p>
        <label class="check"><input type="checkbox" id="shuf" checked><span>Antworten mischen (die richtige Antwort steht nicht immer an derselben Stelle)</span></label>
        <label class="check"><input type="checkbox" id="bonusNew" checked><span>Aufholbonus (das letzte Drittel bekommt 2 Punkte pro richtiger Antwort, ab 4 Personen)</span></label>
        <div id="err"></div>
        <button class="btn pink block" id="go">Raum öffnen</button>
        <div class="quiet-foot">
          <button class="txt-btn" id="gameDemo" type="button">🐴 Warte-Spiel ausprobieren (Demo)</button>
          <button class="txt-btn" id="probe" type="button" title="Testraum nur auf diesem Gerät: 8 Test-Pferde treten bei und antworten von selbst. Nichts wird an den Server gesendet.">🏇 Probelauf mit Test-Pferden</button>
        </div>
      </div>`);
    const chosen = el.querySelector("#chosen");
    const goalIn = el.querySelector("#goal");
    const goalNow = () => { const n = draft.qs.length || DEMO_QS.length, v = Number(goalIn.value); return v > 0 ? Math.min(Math.round(v), n) : goalAuto(n); };
    goalIn.oninput = () => { draft.goal = Number(goalIn.value) > 0 ? Math.round(Number(goalIn.value)) : null; save(); };
    function paint() {
      el.querySelector("#cnt").textContent = `${draft.qs.length} von max. ${MAX_Q}`;
      { const n = draft.qs.length || DEMO_QS.length; goalIn.max = n; if (document.activeElement !== goalIn) goalIn.value = draft.goal ? Math.min(draft.goal, n) : goalAuto(n);
        el.querySelector("#goalTxt").textContent = `richtige Antworten (bei ${n} Fragen${draft.qs.length ? "" : ", Beispiel"})`; }
      chosen.innerHTML = draft.qs.length ? draft.qs.map((q, i) => `<li><span class="n">${i + 1}</span><span class="t"><span class="tag">${q.t === "text" ? "Text" : q.t === "num" ? "Zahl" : q.t === "est" ? "Schätzen" : q.o.length === 2 ? "R/F" : "MC"}</span>${esc(q.q)}${q.t === "num" ? ` <span class="hint">= ${esc(numText(q.a, q.unit))} · ${esc(tolText(q))}</span>` : q.t === "est" ? ` <span class="hint">${esc(estVal(q.min, q.unit))}–${esc(estVal(q.max, q.unit))} · Lösung: ${esc(estVal(q.a, q.unit))}</span>` : ""}</span><button data-x="${i}" aria-label="Frage entfernen">×</button></li>`).join("")
        : `<li class="empty" style="display:block">Noch keine Fragen. Wähle unten eine Quelle aus.</li>`;
      const cq = el.querySelector("#clearQ"); if (cq) cq.style.display = draft.qs.length ? "" : "none";
      chosen.querySelectorAll("[data-x]").forEach((b) => { b.onclick = () => { draft.qs.splice(Number(b.dataset.x), 1); save(); paint(); }; });
    }
    paint();
    el.querySelector("#clearQ").onclick = () => { if (draft.qs.length && confirm(`Alle ${draft.qs.length} Fragen löschen und neu anfangen?`)) { draft.qs = []; draft.title = ""; el.querySelector("#title").value = ""; save(); paint(); } };
    el.querySelector("#gameDemo").onclick = openGameDemo;
    el.querySelector("#probe").onclick = () => startProbe(draft.qs.length ? draft.qs : DEMO_QS, draft.qs.length ? draft.title.trim() || "Quiz" : DEMO_TITLE, goalNow(), el.querySelector("#bonusNew").checked, el.querySelector("#shuf").checked);
    el.querySelector("#title").oninput = (e) => { draft.title = e.target.value; save(); };
    const add = (qs) => { const room = MAX_Q - draft.qs.length; draft.qs.push(...qs.slice(0, room)); save(); paint(); };

    /* Kurs-Auswahl */
    el.querySelector("#dCourse").addEventListener("toggle", async function () {
      if (!this.open) return;
      const box = el.querySelector("#courseBox");
      let courses;
      try { courses = await loadCourses(); } catch { box.innerHTML = `<p class="msg">Kurse konnten nicht geladen werden.</p>`; return; }
      box.innerHTML = `<label class="field"><span>Kurs</span><select class="input" id="cs">${courses.map((c, i) => `<option value="${i}">${esc(c.name)}</option>`).join("")}</select></label>
        <label class="field"><span>Thema</span><select class="input" id="ts"></select></label>
        <div class="pick" id="pk"></div>
        <div class="row"><button class="btn ghost sm" id="all" type="button">Alle</button><button class="btn pink sm grow" id="addc" type="button">Hinzufügen</button></div>`;
      const cs = box.querySelector("#cs"), ts = box.querySelector("#ts"), pk = box.querySelector("#pk");
      const fillT = () => { ts.innerHTML = courses[cs.value].topics.map((t, i) => `<option value="${i}">${esc(t.title)} (${t.qs.length})</option>`).join(""); fillQ(); };
      const fillQ = () => { const t = courses[cs.value].topics[ts.value]; pk.innerHTML = t.qs.map((q, i) => `<label><input type="checkbox" value="${i}"><span>${esc(q.q)}</span></label>`).join(""); };
      cs.onchange = fillT; ts.onchange = fillQ; fillT();
      box.querySelector("#all").onclick = () => { const bs = pk.querySelectorAll("input"); const all = [...bs].every((b) => b.checked); bs.forEach((b) => { b.checked = !all; }); };
      box.querySelector("#addc").onclick = () => {
        const t = courses[cs.value].topics[ts.value];
        const sel = [...pk.querySelectorAll("input:checked")].map((b) => structuredClone(t.qs[Number(b.value)]));
        if (sel.length) { add(sel); pk.querySelectorAll("input").forEach((b) => { b.checked = false; }); }
      };
    });

    /* KI-Anleitung */
    const ki = el.querySelector("#kiBox");
    ki.innerHTML = `<ol class="guide" style="padding-left:20px;display:grid;gap:8px;font-size:14.5px;line-height:1.4">
        <li><b>Prompt kopieren</b> und in ChatGPT, Claude oder eine andere KI einfügen.</li>
        <li>Die drei Angaben in <b>[eckigen Klammern]</b> ersetzen: Thema oder Material (Text vom Arbeitsblatt einfügen), Niveau, Anzahl.</li>
        <li>Die KI antwortet mit einer Tabelle. <b>Fragen durchlesen und prüfen</b> (stimmt die markierte Antwort?).</li>
        <li>Tabelle unten einfügen und auf <b>Fragen übernehmen</b> tippen. Alternativ als .csv speichern und über „Quiz aus Datei laden“ öffnen.</li></ol>
      <textarea class="input" id="kiPrompt" readonly rows="8" style="font:400 12.5px/1.45 var(--mono);min-height:150px"></textarea>
      <button class="btn pink sm" id="kiCopy" type="button">Prompt kopieren</button>
      <label class="field"><span>Antwort der KI hier einfügen</span><textarea class="input" id="kiIn" placeholder="Frage;Antwort A;Antwort B; …"></textarea></label>
      <button class="btn sm" id="kiGo" type="button">Fragen übernehmen</button><div id="kiErr"></div>
      <p class="hint" style="margin:0">Tipp: Gib keine Namen oder Daten von Schüler/innen in die KI ein. Das Material der Stunde reicht.</p>`;
    ki.querySelector("#kiPrompt").value = KI_PROMPT;
    ki.querySelector("#kiCopy").onclick = async function () {
      try { await navigator.clipboard.writeText(KI_PROMPT); this.textContent = "Kopiert ✓"; }
      catch { const t = ki.querySelector("#kiPrompt"); t.focus(); t.select(); this.textContent = "Markiert: jetzt kopieren"; }
    };
    ki.querySelector("#kiGo").onclick = () => {
      const box = ki.querySelector("#kiErr"), v = ki.querySelector("#kiIn").value;
      if (!v.trim()) { box.innerHTML = `<p class="msg">Füge zuerst die Antwort der KI ein.</p>`; return; }
      const r = importFile("ki.csv", v);
      if (r.error) { box.innerHTML = `<p class="msg">${esc(r.error)}</p>`; return; }
      if (r.qs.length) { add(r.qs); ki.querySelector("#kiIn").value = ""; }
      box.innerHTML = `<p class="hint">${r.qs.length} Fragen übernommen${r.problems.length ? `, ${r.problems.length} übersprungen:` : ". Sie stehen oben in der Liste."}</p>` +
        (r.problems.length ? `<p class="msg">${r.problems.slice(0, 5).map(esc).join("<br>")}</p>` : "");
    };

    /* Fertige Quizze */
    const rb = el.querySelector("#readyBox");
    rb.innerHTML = `<p class="hint" style="margin:0">Ein Tipp übernimmt alle Fragen samt Lösungsfeedback direkt in dein Quiz.</p>` +
      READY_QUIZZES.map((q, i) => `<button class="btn ghost sm" id="${q.id}" data-ready="${i}" type="button">${esc(q.label)}</button>`).join("") +
      `<p class="sub-lbl">Beispiele zum Ausprobieren</p>` +
      `<button class="btn ghost sm" id="demoQ" type="button">Deutsche Geschichte (10 Fragen · Demo)</button>` +
      `<button class="btn ghost sm" id="demoN" type="button">Rechenaufgaben (6 Zahlenfragen · Beispiel)</button>` +
      `<div id="rerr" aria-live="polite"></div>`;
    rb.querySelectorAll("[data-ready]").forEach((btn) => {
      btn.onclick = async () => {
        const q = READY_QUIZZES[Number(btn.dataset.ready)];
        const box = rb.querySelector("#rerr");
        box.innerHTML = `<p class="hint">Lade …</p>`;
        let txt;
        try { const res = await fetch(q.file); if (!res.ok) throw 0; txt = await res.text(); }
        catch { box.innerHTML = `<p class="msg">Das Quiz konnte nicht geladen werden. Bitte Internetverbindung prüfen.</p>`; return; }
        const r = importFile("quiz.json", txt);
        if (r.error) { box.innerHTML = `<p class="msg">${esc(r.error)}</p>`; return; }
        if (r.qs.length) { if (r.title && !draft.title) { draft.title = r.title; el.querySelector("#title").value = r.title; } add(r.qs); }
        box.innerHTML = `<p class="hint">✓ ${r.qs.length} Fragen übernommen. Sie stehen oben in der Liste.</p>`;
        if (r.qs.length) chosen.scrollIntoView({ behavior: "smooth", block: "start" });
      };
    });
    const addDemo = (title, qs) => {
      if (!draft.title.trim()) { draft.title = title; el.querySelector("#title").value = title; }
      add(structuredClone(qs));
      rb.querySelector("#rerr").innerHTML = `<p class="hint">✓ ${qs.length} Fragen übernommen. Sie stehen oben in der Liste.</p>`;
      chosen.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    rb.querySelector("#demoQ").onclick = () => addDemo(DEMO_TITLE, DEMO_QS);
    rb.querySelector("#demoN").onclick = () => addDemo(NUM_TITLE, NUM_QS);

    /* Datei */
    const fb = el.querySelector("#fileBox");
    fb.innerHTML = `<p class="hint" style="margin:0">Excel-Datei als <b>CSV</b> speichern (Spalten: Frage, Antwort A–D, Richtig als A–D, Erklärung; Rechenaufgaben mit ZAHL, Schätzfragen mit SCHAETZEN, siehe Vorlage) oder eine <b>JSON</b>-Datei. Die Vorlage zeigt das Format.</p>
      <div class="row"><button class="btn ghost sm" id="tpl" type="button">Vorlage (CSV)</button><label class="btn pink sm grow filebtn">Datei wählen<input type="file" id="fi" aria-label="Quiz-Datei wählen"></label></div><div id="ferr" aria-live="polite"></div>`;
    fb.querySelector("#tpl").onclick = () => {
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\uFEFF" + TEMPLATE], { type: "text/csv" })); a.download = "quiz-vorlage.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    fb.querySelector("#fi").onchange = async (ev) => {
      const f = ev.target.files[0]; if (!f) return;
      const box = fb.querySelector("#ferr");
      box.innerHTML = `<p class="hint">Lese „${esc(f.name)}“ …</p>`;
      if (f.size > 500000) { ev.target.value = ""; box.innerHTML = `<p class="msg">Die Datei ist zu groß.</p>`; return; }
      let txt;
      try { txt = await f.text(); } catch { ev.target.value = ""; box.innerHTML = `<p class="msg">Die Datei konnte nicht gelesen werden. Alternative: Fragen aus der Datei in „Quiz mit KI erstellen“ einfügen.</p>`; return; }
      ev.target.value = "";
      const r = importFile(f.name, txt);
      if (r.error) { box.innerHTML = `<p class="msg">${esc(r.error)}</p>`; return; }
      if (r.qs.length) { if (r.title && !draft.title) { draft.title = r.title; el.querySelector("#title").value = r.title; } add(r.qs); }
      box.innerHTML = `<p class="hint">✓ ${r.qs.length} Fragen aus „${esc(f.name)}“ übernommen${r.problems.length ? `, ${r.problems.length} übersprungen:` : ". Sie stehen oben in der Liste."}</p>` +
        (r.problems.length ? `<p class="msg">${r.problems.slice(0, 5).map(esc).join("<br>")}</p>` : "");
      if (r.qs.length) chosen.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    /* Eigene Frage */
    const own = el.querySelector("#ownBox");
    own.innerHTML = `<label class="field"><span>Art</span><select class="input" id="ot"><option value="mc">Mehrfachauswahl (4 Antworten)</option><option value="tf">Richtig oder falsch</option><option value="text">Kurzantwort</option><option value="num">Zahl (Rechenaufgabe)</option><option value="est">Schätzfrage (Slider – Nächster gewinnt)</option></select></label>
      <label class="field"><span>Frage</span><textarea class="input" id="oq" maxlength="250"></textarea></label>
      <div id="oo"></div>
      <label class="field"><span>Erklärung (optional, sieht man nach der Antwort)</span><input class="input" id="oe" maxlength="200" style="font:500 15px/1 var(--grot)"></label>
      <div id="oerr"></div><button class="btn pink block" id="oadd" type="button">Hinzufügen</button>`;
    const ot = own.querySelector("#ot"), oo = own.querySelector("#oo");
    function ownOpts() {
      const t = ot.value;
      if (t === "est") {
        oo.innerHTML = `<div class="num-edit"><label class="field"><span>Richtige Zahl (Lösung)</span><input class="input" id="ea" inputmode="decimal" maxlength="30" placeholder="z. B. 8849"></label>
          <label class="field"><span>Einheit (optional)</span><input class="input" id="eu" maxlength="12" placeholder="m, %, Jahre"></label></div>
          <div class="num-edit"><label class="field"><span>Slider Minimum</span><input class="input" id="emin" inputmode="decimal" maxlength="30" placeholder="z. B. 2000"></label>
          <label class="field"><span>Slider Maximum</span><input class="input" id="emax" inputmode="decimal" maxlength="30" placeholder="z. B. 11000"></label></div>
          <label class="field"><span>Schrittweite (optional, leer = automatisch)</span><input class="input" id="estp" inputmode="decimal" maxlength="16" placeholder="z. B. 1 oder 50"></label>
          <p class="hint">🎯 Nur wer am Ende am nächsten an der Lösung dran ist, bekommt den Punkt. Tipp: Min/Max asymmetrisch wählen, damit die Lösung nicht in der Mitte liegt.</p>`;
      } else if (t === "num") {
        oo.innerHTML = `<div class="num-edit"><label class="field"><span>Richtige Zahl</span><input class="input" id="na" inputmode="decimal" maxlength="30" placeholder="z. B. 1.250,50"></label>
          <label class="field"><span>Einheit (optional)</span><input class="input" id="nu" maxlength="12" placeholder="€, daN, %"></label></div>
          <div class="num-edit"><label class="field"><span>Erlaubte Abweichung</span><input class="input" id="nd" inputmode="decimal" maxlength="12" placeholder="0" value="0"></label>
          <label class="field"><span>Abweichung in</span><select class="input" id="nm"><option value="abs">± absolut</option><option value="pct">± Prozent</option></select></label></div>
          <p class="hint" id="nprev">Schüler/innen dürfen Komma oder Punkt tippen, auch mit Tausenderpunkt (1.250,50). Abweichung 0 = genau diese Zahl.</p>`;
        const prev = () => {
          const it = numItem(); const p = oo.querySelector("#nprev");
          if (!Number.isFinite(it.a)) { p.textContent = "Schüler/innen dürfen Komma oder Punkt tippen, auch mit Tausenderpunkt (1.250,50). Abweichung 0 = genau diese Zahl."; return; }
          const tol = it.dp ? (Math.abs(it.a) * it.d) / 100 : it.d;
          p.textContent = !Number.isFinite(tol) ? "Die Abweichung ist keine Zahl." : tol ? `Richtig von ${numText(+(it.a - tol).toFixed(10), it.unit)} bis ${numText(+(it.a + tol).toFixed(10), it.unit)}.` : `Richtig ist genau ${numText(it.a, it.unit)}.`;
        };
        oo.querySelectorAll("input,select").forEach((x) => { x.oninput = prev; x.onchange = prev; });
      } else if (t === "text") oo.innerHTML = `<label class="field"><span>Richtige Antwort (weitere Schreibweisen mit | trennen)</span><input class="input" id="ta" maxlength="120" style="font:500 15px/1 var(--grot)" placeholder="z. B. Kündigung | Kuendigung"></label><p class="hint">Groß-/Kleinschreibung und Leerzeichen am Rand zählen nicht.</p>`;
      else { const n = t === "tf" ? 2 : 4; oo.innerHTML = `<span class="field"><span style="display:block;font:500 12px/1 var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--ink-2);margin-bottom:8px">Antworten · richtige markieren</span></span><div style="display:grid;gap:8px">${Array.from({ length: n }, (_, i) =>
        `<label class="opt-edit"><input type="radio" name="ok" value="${i}" ${i === 0 ? "checked" : ""}>${t === "tf" ? `<b style="font-size:16px">${i ? "Falsch" : "Richtig"}</b>` : `<input class="input" maxlength="120" data-o="${i}" placeholder="Antwort ${"ABCD"[i]}">`}</label>`).join("")}</div>`; }
    }
    const numItem = () => mkNum("", own.querySelector("#na").value, own.querySelector("#nu").value, own.querySelector("#nd").value.trim() + (own.querySelector("#nm").value === "pct" ? " %" : ""), "");
    ot.onchange = ownOpts; ownOpts();
    own.querySelector("#oadd").onclick = () => {
      const err = own.querySelector("#oerr"); err.innerHTML = "";
      const q = own.querySelector("#oq").value.trim(), e = own.querySelector("#oe").value.trim(), t = ot.value;
      const fail = (m) => { err.innerHTML = `<p class="msg">${m}</p>`; };
      if (q.length < 3) return fail("Schreibe eine Frage.");
      let item;
      if (t === "est") {
        const it = mkEst(q, own.querySelector("#ea").value, own.querySelector("#emin").value, own.querySelector("#emax").value, own.querySelector("#estp").value.trim(), own.querySelector("#eu").value, e);
        if (!Number.isFinite(it.a)) return fail("Trage die richtige Zahl (Lösung) ein.");
        if (!Number.isFinite(it.min) || !Number.isFinite(it.max) || it.max <= it.min) return fail("Trage Minimum und Maximum ein (Maximum muss größer als Minimum sein).");
        item = it;
      } else if (t === "num") {
        const it = numItem();
        if (!Number.isFinite(it.a)) return fail("Trage die richtige Zahl ein, z. B. 1250,50.");
        if (!Number.isFinite(it.d)) return fail("Die Abweichung muss eine Zahl sein, z. B. 0,01.");
        item = { ...it, q, e };
      } else if (t === "text") {
        const a = own.querySelector("#ta").value.split("|").map((x) => x.trim()).filter(Boolean);
        if (!a.length) return fail("Trage die richtige Antwort ein.");
        item = { t: "text", q, a, e };
      } else if (t === "tf") {
        item = { t: "mc", q, o: ["Richtig", "Falsch"], a: Number(own.querySelector("input[name=ok]:checked").value), e };
      } else {
        const o = [...own.querySelectorAll("[data-o]")].map((i) => i.value.trim());
        if (o.some((x) => !x)) return fail("Fülle alle vier Antworten aus.");
        item = { t: "mc", q, o, a: Number(own.querySelector("input[name=ok]:checked").value), e };
      }
      add([item]);
      own.querySelector("#oq").value = ""; own.querySelector("#oe").value = ""; ownOpts();
    };

    el.querySelector("#go").onclick = async function () {
      const err = el.querySelector("#err"); err.innerHTML = "";
      if (!draft.qs.length) { err.innerHTML = `<p class="msg">${esc(ERR.BAD_QUESTIONS)}</p>`; return; }
      const pinV = LIVE ? el.querySelector("#pin").value : "demo";
      this.disabled = true;
      const secret = rid(16);
      try {
        const shuf = el.querySelector("#shuf").checked, bonusOn = el.querySelector("#bonusNew").checked;
        const code = await rpc("quiz_create", { p_pin: pinV, p_title: draft.title.trim() || "Quiz", p_questions: shuf ? shuffleQs(draft.qs) : draft.qs, p_secret: secret });
        await rpc("quiz_set_status", { p_code: code, p_secret: secret, p_status: "lobby" });
        /* Zielzahl: ohne SQL-Update auf dem Server schlägt das fehl, dann gilt wie bisher „alle Fragen“ */
        const g = goalNow(); if (g < draft.qs.length) { try { await rpc("quiz_set_goal", { p_code: code, p_secret: secret, p_goal: g }); } catch { /* alte Datenbank */ } }
        if (bonusOn) await rpc("quiz_set_bonus", { p_code: code, p_secret: secret, p_bonus: true });
        if (LIVE) store.set("quiz.pin", pinV);
        store.set(`quiz.teacher.${code}`, secret);
        location.hash = `#/raum/${code}`;
      } catch (e) { err.innerHTML = `<p class="msg">${esc(errText(e))}</p>`; this.disabled = false; }
    };
  }

  /* ── Lehrkraft: Live-Ansicht ─────────────────────────────────── */
  async function viewRoom(code) {
    const secret = store.get(`quiz.teacher.${code}`);
    if (!secret) { show(`<header class="top"><a class="tag-box" href="#/lehrer">← Neues Quiz</a></header><p class="msg">Dieser Raum wurde auf einem anderen Gerät angelegt. Öffne ihn dort, oder lege ein neues Quiz an.</p>`); return; }
    let st = null, stAt = 0, timeUpSeen = false, hide = store.get("quiz.hideNames", false), view = store.get("quiz.view", "race"), detail = store.get("quiz.detail", false), sortBy = store.get("quiz.sort", "join"), showRes = false, autoEnd = false, beamer = false, rushUntil = 0, optsOpen = false, qsOff = store.get("quiz.beamerQs", false), podOff = store.get("quiz.beamerPod", false);
    const probe = isProbe(code);
    const qrSvg = () => {
      if (typeof qrcode !== "function") return "";
      const q = qrcode(0, "M"); q.addData(joinUrl(code)); q.make(); return q.createSvgTag({ cellSize: 8, margin: 1, scalable: true });
    };
    let last = "";
    async function pull() {
      const next = await rpc("quiz_teacher_state", { p_code: code, p_secret: secret });
      const sig = JSON.stringify(next);
      st = next; stAt = Date.now();
      if (sig !== last) { last = sig; paint(); }
    }
    const repaint = () => { last = ""; paint(); };
    function setBeamer(on) {
      beamer = on; document.body.classList.toggle("beamer", on); last = ""; window.scrollTo(0, 0);
      if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
      if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
      paint();
    }
    onFsExit = () => { if (beamer) { beamer = false; document.body.classList.remove("beamer"); if (st) paint(); } };
    /* Rennbahn: Darstellung und Animationen in race.js */
    const musicBtn = () => window.QuizMusic ? `<button class="btn sm ${window.QuizMusic.on ? "on" : "ghost"}" id="bMusic" type="button" title="Fröhliche Renn-Musik, nur auf diesem Gerät (z. B. am Beamer)">♪ Musik: ${window.QuizMusic.on ? "an" : "aus"}</button>` : "";
    const leftNow = () => (st && st.left != null && st.status === "open" ? Math.max(0, Math.ceil(st.left - (Date.now() - stAt) / 1000)) : null);
    let lastPs = [];
    function openCeremony(ps) {
      const list = ranked(ps).map((p) => ({ ...p, pts: pts(p) }));
      const o = { n: goalOf(st.questions.length, st.goal), hide };
      openOverlay(QuizCeremony.html(list, o), "ov-cer", (ov) => { ovStop = QuizCeremony.play(ov, list, o); });
    }
    const TL_OPTS = [0, 180, 300, 600, 900, 1200, 1800];
    const lobbySummary = () => [
      st.anticheat ? "Anti-Cheat an" : "Anti-Cheat aus",
      st.tl ? `${Math.round(st.tl / 60)} Min.` : "Kein Limit",
      `Ziel: ${goalOf(st.questions.length, st.goal)} richtige`,
      st.bonus ? "Aufholbonus" : "",
      hide ? "Anonym" : "",
      window.QuizMusic && window.QuizMusic.on ? "Musik an" : ""
    ].filter(Boolean).join(" · ");
    const raceOpts = () => ({ hide, beamer, detail, podOff: beamer && podOff, bonus: !!st.bonus, anticheat: !!st.anticheat, closed: st.status === "closed", left: leftNow() });
    const raceSig = (ps, n) => QuizRace.sig(ps, n, raceOpts());
    function raceHtml(ps, n) { return QuizRace.html(ps, n, raceOpts()); }
    function raceUpdate(ps, n) { QuizRace.update(root.querySelector("#race"), ps, n, raceOpts()); }
    /* Bestenliste Warteraum-Spiel (nur Warteraum, Top 5, im Beamer groß) */
    function board(ps) {
      const top = [...ps].filter((p) => p.gs > 0).sort((a, b) => b.gs - a.gs || a.i - b.i).slice(0, 5);
      if (!top.length) return "";
      const max = top[0].gs;
      return `<h3 class="section-head">Hürdenritt · Bestenliste</h3><ol class="board">${top.map((p, k) => `<li><b>${k + 1}</b><span class="nm">${esc(hide ? `SuS ${p.i + 1}` : p.nick)}</span><span class="bar"><i style="width:${Math.max(6, Math.round((100 * p.gs) / max))}%"></i></span><em>${p.gs}</em></li>`).join("")}</ol>`;
    }
    function paint() {
      /* n = Zielzahl (so viele Fragen beantwortet jede Person); qs = alle Fragen des Quiz */
      const nAll = st.questions.length, n = goalOf(nAll, st.goal), ps = st.players.map((p, i) => {
        const done = p.r.filter((x) => x !== null).length, ok = p.r.filter((x) => x === true).length;
        return { ...p, i, done, ok };
      });
      /* für die Rennbahn: Ergebnisse in der Reihenfolge, in der die Person ihre Fragen bekommt */
      ps.forEach((p) => { p.fin = finOf(p, nAll, n); });
      const rps = ps.map((p) => ({ ...p, r: planFor(code, p.id, nAll, n).map((k) => p.r[k]).filter((x) => x !== null) }));
      const finished = ps.filter((p) => p.fin).length;
      const answered = ps.reduce((s, p) => s + p.done, 0), right = ps.reduce((s, p) => s + p.ok, 0);
      const avg = answered ? Math.round((100 * right) / answered) : 0;
      const list = sortBy === "join" ? ps : [...ps].sort((a, b) => b.done - a.done || pts(b) - pts(a) || a.i - b.i);
      const closed = st.status === "closed", lobby = st.status === "lobby";
      const qstat = st.questions.map((q, i) => {
        const a = ps.filter((p) => p.r[i] !== null); const k = a.filter((p) => p.r[i] === true).length;
        return { q, n: a.length, k, pc: a.length ? Math.round((100 * k) / a.length) : null };
      });
      const keep = document.scrollingElement.scrollTop;
      const oldRace = root.querySelector("#race");
      show(`
        ${probe ? `<p class="demo no-beamer">PROBELAUF · Nur auf diesem Gerät mit Test-Pferden. Handys können hier nicht beitreten, nichts wird gespeichert.</p>` : ""}
        <header class="top no-beamer"><a class="tag-box" href="#/lehrer">← Neues Quiz</a><span class="tag-box ink">${closed ? "Beendet" : lobby ? "Warteraum" : leftNow() === 0 ? "Zeit abgelaufen" : "Läuft"}${!lobby && !closed && leftNow() ? ` · <span class="tag-time" id="tcount">⏱ ${fmtT(leftNow())}</span>` : ""}</span></header>
        <div class="win"><div class="bar"><span class="d"></span><span class="id">${esc(st.title)}</span><span class="r beamer-only" >${lobby ? "" : `<button id="bQs" style="color:var(--paper);margin-right:14px">${qsOff ? "Fragen zeigen" : "Fragen ausblenden"}</button>${view === "race" ? `<button id="bPod" style="color:var(--paper);margin-right:14px">${podOff ? "Platzierung zeigen" : "Platzierung ausblenden"}</button>` : ""}`}<button id="bOff" style="color:var(--paper)">✕ Beamer aus</button></span></div>
          <div class="body join-grid"><div><p class="kick">Raumcode · ${esc(baseUrl().replace(/^https?:\/\//, ""))}</p><p class="code-big">${code}</p>
          ${closed ? `<p class="sub">Quiz beendet. Neue Teilnehmer können nicht mehr beitreten.</p>` : lobby ? `<p class="sub">Warteraum: Das Quiz beginnt erst, wenn du auf „Quiz starten“ tippst.</p>` : `<p class="sub">Schüler/innen scannen den QR-Code oder geben den Code auf der Quiz-Seite ein.</p>`}</div>
          <button type="button" class="qr qr-btn" id="bQr" aria-label="QR-Code vergrößern" title="Tippen zum Vergrößern">${qrSvg()}<span class="qr-zoom no-beamer">⤢ vergrößern</span></button></div></div>
        ${lobby ? `
        <h3 class="section-head">Warteraum · ${ps.length} dabei</h3>
        ${ps.length ? `<div class="chips">${ps.map((p) => `<span class="chip">${esc(hide ? `SuS ${p.i + 1}` : p.nick)}${beamer ? "" : `<button data-rn="${esc(p.id)}" data-nick="${esc(p.nick)}" aria-label="Umbenennen" title="Umbenennen">✎</button><button data-rm="${esc(p.id)}" aria-label="Entfernen" title="Entfernen">×</button>`}</span>`).join("")}</div>` : `<p class="empty">Noch niemand im Raum. Zeige den Code oder den QR-Code.</p>`}
        ${board(ps)}
        <button class="btn pink block startbtn" id="bStart" type="button" style="margin-top:18px" ${ps.length ? "" : "disabled"}>Quiz starten (${ps.length})</button>
        <div class="opt-grid no-beamer" style="margin-top:12px">
          <button class="btn sm ghost" id="bBeam" type="button">Beamer-Ansicht</button>
          <button class="btn sm ghost" id="bRush" type="button" title="7 Sekunden Münzregen im Warte-Spiel für alle (danach 30 Sekunden Pause)" ${Date.now() < rushUntil ? "disabled" : ""}>${Date.now() < rushUntil ? "💰 Goldrausch läuft …" : "💰 Goldrausch"}</button>
        </div>
        <details class="add opts no-beamer" id="dLobbyOpts"${optsOpen ? " open" : ""}>
          <summary><span class="opt-sum"><span>Einstellungen</span><span class="opt-meta">${esc(lobbySummary())}</span></span></summary>
          <div class="in">
            <div class="opt-sec">
              <div class="row timebox"><label for="tlSel" class="grow"><b>Quiz auf Zeit</b></label><select class="input" id="tlSel" aria-label="Zeitlimit">${(TL_OPTS.includes(st.tl || 0) ? TL_OPTS : [...TL_OPTS, st.tl].sort((a, b) => a - b)).map((v) => `<option value="${v}" ${v === (st.tl || 0) ? "selected" : ""}>${v ? `${Math.round(v / 60)} Minuten` : "Kein Zeitlimit"}</option>`).join("")}</select></div>
              <div class="row timebox"><label for="goalSel" class="grow"><b>Ziel</b></label><select class="input" id="goalSel" aria-label="Ziel: so viele richtige Antworten">${Array.from({ length: st.questions.length }, (_, k) => st.questions.length - k).map((v) => `<option value="${v}" ${v === goalOf(st.questions.length, st.goal) ? "selected" : ""}>${v} richtige (von ${st.questions.length} Fragen)</option>`).join("")}</select></div>
              <div class="opt-grid">
                <button class="btn sm ${st.anticheat ? "on" : "ghost"}" id="bAc" type="button">🛡 Anti-Cheat: ${st.anticheat ? "an" : "aus"}</button>
                <button class="btn sm ${st.bonus ? "on" : "ghost"}" id="bBonus" type="button">Aufholbonus: ${st.bonus ? "an" : "aus"}</button>
              </div>
              <p class="hint opt-hint"><b>🛡 Anti-Cheat:</b> Über 3 s Fenster/App verlassen = −1 Punkt (Benachrichtigungen &amp; kurzes Neuladen zählen nicht).<br><b>Aufholbonus:</b> Letztes Drittel (ab 4 Personen) bekommt 2 Punkte pro richtiger Antwort.<br><b>Ziel:</b> So viele richtige (Bonus zählt doppelt), bis dahin kommen weitere Fragen, höchstens alle. Sobald 5 Personen im Ziel sind (oder alle fertig), endet das Quiz automatisch. Bei Gleichstand gewinnt, wer zuerst im Ziel war.<br><b>Zeitlimit:</b> Läuft ab „Quiz starten“; bei Gleichstand gewinnt Tempo.</p>
            </div>
            <div class="opt-sec">
              <p class="sub-lbl" style="margin:0;padding:0;border:0">Anzeige &amp; Ton</p>
              <div class="opt-grid">
                <button class="btn sm ${hide ? "on" : "ghost"}" id="bHide" type="button">Namen ${hide ? "zeigen" : "ausblenden"}</button>
                ${musicBtn()}
              </div>
            </div>
          </div>
        </details>
        <div class="quiet-foot no-beamer">
          <button class="txt-btn" id="bGame" type="button">🐴 Spiel ausprobieren</button>
          <button class="txt-btn danger" id="bDel" type="button">Raum löschen</button>
        </div>` : `
        <div class="stats" style="margin-top:16px"><div><div class="v">${ps.length}</div><div class="k">Dabei</div></div><div><div class="v">${finished}</div><div class="k">Fertig</div></div><div><div class="v">${answered}<small>/${nAll * ps.length}</small></div><div class="k">Beantwortet</div></div><div><div class="v">${right}<small> · ${avg}%</small></div><div class="k">Richtig</div></div></div>
        <div class="row no-beamer" style="margin-top:16px">
          <button class="btn sm ${hide ? "on" : "ghost"}" id="bHide">Namen ${hide ? "zeigen" : "ausblenden"}</button>
          <button class="btn sm ghost" id="bView">Ansicht: ${view === "race" ? "Rennen" : "Einzeln"}</button>
          ${view === "race" ? `<button class="btn sm ${detail ? "on" : "ghost"}" id="bDetail">Einzelantworten: ${detail ? "an" : "aus"}</button>` : `<button class="btn sm ghost" id="bSort">Sortierung: ${sortBy === "join" ? "Beitritt" : "Fortschritt"}</button>`}
          ${musicBtn()}<button class="btn sm ghost" id="bBeam">Beamer-Ansicht</button>
          ${ps.length ? `<button class="btn sm ${closed || finished === ps.length || leftNow() === 0 ? "pink" : "ghost"}" id="bCer">🏆 Siegerehrung</button><button class="btn sm ${showRes ? "on" : "ghost"}" id="bRes">📋 Ergebnisse</button><button class="btn sm ghost" id="bCsv">Ergebnis exportieren</button>` : ""}
          <span class="grow"></span>
          ${closed ? "" : `<button class="btn sm ${st.anticheat ? "on" : "ghost"}" id="bAc">🛡 Anti-Cheat: ${st.anticheat ? "an" : "aus"}</button><button class="btn sm ${st.bonus ? "on" : "ghost"}" id="bBonus">Aufholbonus: ${st.bonus ? "an" : "aus"}</button>`}
          ${closed ? `<button class="btn sm ghost" id="bOpen">Wieder öffnen</button><button class="btn sm ghost" id="bDel">Raum löschen</button>` : `<button class="btn sm" id="bEnd">Quiz beenden</button>`}
        </div>
        ${showRes && ps.length ? resTable(ps, nAll, n, hide) : ""}
        <h3 class="section-head">${view === "race" ? "Rennen" : "Fortschritt"}</h3>
        ${ps.length && view === "race" ? `<div id="raceSlot"></div>` : ps.length ? `<div class="tiles">${list.map((p) => `
          <div class="tile ${p.fin ? "done" : ""}"><div class="nm"><span>${esc(hide ? `SuS ${p.i + 1}` : p.nick)}</span>${beamer ? "" : `<button data-rn="${esc(p.id)}" data-nick="${esc(p.nick)}" aria-label="Umbenennen" title="Umbenennen">✎</button><button data-rm="${esc(p.id)}" aria-label="Entfernen" title="Entfernen">×</button>`}</div>
          <div class="bd"><div class="seg">${p.r.map((x) => `<i class="${x === true ? "ok" : x === false ? "no" : ""}"></i>`).join("")}</div>
          <div class="sc"><span>${p.ok} richtig${p.pen ? ` · <b class="pen-num">−${p.pen}</b>` : ""}</span><span>${p.done}/${nAll}</span></div></div></div>`).join("")}</div>`
          : `<p class="empty">Noch niemand im Raum. Zeige den Code oder den QR-Code.</p>`}
        ${beamer && qsOff ? "" : `<h3 class="section-head">Fragen im Überblick</h3>
        <ol class="qbars" style="list-style:none">${qstat.map((s, i) => `<li><b class="q-count">${i + 1}</b><div>${esc(s.q.q)}<div class="bar2"><i style="width:${s.pc ?? 0}%"></i></div></div><span class="pc">${s.pc === null ? "–" : s.pc + "%"}</span></li>`).join("")}</ol>`}`}`, true, true);
      if (view === "race") root.firstElementChild.classList.add("is-race");
      const slot = root.querySelector("#raceSlot");
      if (slot) {
        if (oldRace && oldRace.dataset.sig === raceSig(rps, n)) { slot.replaceWith(oldRace); raceUpdate(rps, n); }
        else { slot.outerHTML = raceHtml(rps, n); raceUpdate(rps, n); }
      }
      /* Automatische Siegerehrung, einmal je Raum: sobald das Podest feststeht.
         Fair heißt: Die ersten 3 der Wertung sind im Ziel (ihre Punkte ändern sich nicht mehr), und niemand, der noch unterwegs ist,
         kann Platz 3 noch einholen, selbst wenn alle restlichen Antworten richtig wären (bei Gleichstand gewinnt ohnehin, wer zuerst im Ziel war). */
      lastPs = ps;
      const podiumFix = (() => {
        if (!n || !ps.length) return false;
        const rk = ranked(ps), top = rk.slice(0, Math.min(3, rk.length));
        if (top.some((p) => !p.fin)) return false;
        const third = pts(top[top.length - 1]), per = st.bonus ? 2 : 1;
        /* noch höchstens erreichbar: bis zum Ziel (+1, falls die letzte Antwort mit Bonus darüber hinausgeht), aber nicht mehr als die restlichen Fragen */
        return rk.slice(top.length).every((p) => p.fin || pts(p) + Math.min(n - progOf(p) + 1, (nAll - p.done) * per) <= third);
      })();
      /* Alle fertig (Ziel erreicht oder alle Fragen beantwortet): Quiz automatisch beenden, die Siegerehrung folgt */
      /* Rennen vorbei: 5 Personen im Ziel (END_AT) oder alle fertig */
      const raceOver = ps.length > 0 && (ps.filter((p) => progOf(p) >= n).length >= END_AT || ps.every((p) => p.fin));
      if (st.status === "open" && raceOver && !autoEnd) {
        autoEnd = true;
        rpc("quiz_set_status", { p_code: code, p_secret: secret, p_status: "closed" }).then(pull, () => { autoEnd = false; });
      }
      if (st.status !== "lobby" && (podiumFix || raceOver) && !store.get(`quiz.cerAuto.${code}`)) {
        store.set(`quiz.cerAuto.${code}`, true);
        setTimeout(() => { if (root.isConnected && location.hash === `#/raum/${code}` && !document.getElementById("qzOv")) openCeremony(lastPs); }, 3500);
      }
      document.scrollingElement.scrollTop = keep;
      const $ = (id) => root.querySelector(id);
      if ($("#dLobbyOpts")) $("#dLobbyOpts").addEventListener("toggle", (e) => { optsOpen = e.target.open; });
      if ($("#bView")) $("#bView").onclick = () => { view = view === "race" ? "tiles" : "race"; store.set("quiz.view", view); paint(); };
      if ($("#bAc")) $("#bAc").onclick = async () => { await rpc("quiz_set_anticheat", { p_code: code, p_secret: secret, p_anticheat: !st.anticheat }); pull(); };
      if ($("#bBonus")) $("#bBonus").onclick = async () => { await rpc("quiz_set_bonus", { p_code: code, p_secret: secret, p_bonus: !st.bonus }); pull(); };
      if ($("#bRush")) $("#bRush").onclick = async () => { rushUntil = Date.now() + 30000; paint(); setTimeout(() => { if (root.isConnected) paint(); }, 30100); try { await rpc("quiz_game_rush", { p_code: code, p_secret: secret }); } catch (er) { rushUntil = 0; alert(errText(er)); paint(); } };
      if ($("#bStart")) $("#bStart").onclick = async () => { $("#bStart").disabled = true; await rpc("quiz_set_status", { p_code: code, p_secret: secret, p_status: "open" }); pull(); };
      if ($("#bDetail")) $("#bDetail").onclick = () => { detail = !detail; store.set("quiz.detail", detail); paint(); };
      if ($("#bHide")) $("#bHide").onclick = () => { hide = !hide; store.set("quiz.hideNames", hide); paint(); };
      if ($("#bSort")) $("#bSort").onclick = () => { sortBy = sortBy === "join" ? "progress" : "join"; store.set("quiz.sort", sortBy); paint(); };
      if ($("#bMusic")) $("#bMusic").onclick = () => { if (window.QuizMusic) { window.QuizMusic.toggle(); paint(); } };
      if ($("#bBeam")) $("#bBeam").onclick = () => setBeamer(true);
      if ($("#bGame")) $("#bGame").onclick = openGameDemo;
      if ($("#bCer")) $("#bCer").onclick = () => openCeremony(ps);
      if ($("#goalSel")) $("#goalSel").onchange = async (e) => {
        try { await rpc("quiz_set_goal", { p_code: code, p_secret: secret, p_goal: Number(e.target.value) >= st.questions.length ? 0 : Number(e.target.value) }); }
        catch { alert("Das geht erst, wenn das Datenbank-Update (supabase/quiz.sql) eingespielt ist. Bis dahin beantworten alle alle Fragen."); }
        pull();
      };
      if ($("#tlSel")) $("#tlSel").onchange = async (e) => { try { await rpc("quiz_set_time", { p_code: code, p_secret: secret, p_seconds: Number(e.target.value) }); } catch (er) { alert(errText(er)); } pull(); };
      if ($("#bQr")) $("#bQr").onclick = () => openOverlay(`<div class="qr-big"><p class="kick">Raumcode · ${esc(baseUrl().replace(/^https?:\/\//, ""))}</p><p class="code-big">${code}</p><div class="qr qr-huge" aria-label="QR-Code zum Beitreten">${qrSvg()}</div><p class="hint">Tippen oder Esc zum Schließen</p></div>`, "ov-qr", (o) => { o.addEventListener("click", closeOverlay); });
      root.querySelectorAll('a[href="#/lehrer"]').forEach((a) => { a.onclick = () => { store.del("quiz.draft"); }; });
      if ($("#bRes")) $("#bRes").onclick = () => { showRes = !showRes; paint(); };
      if ($("#bCsv")) $("#bCsv").onclick = () => exportCsv(st, ps, code);
      if ($("#bOff")) $("#bOff").onclick = () => setBeamer(false);
      if ($("#bQs")) $("#bQs").onclick = () => { qsOff = !qsOff; store.set("quiz.beamerQs", qsOff); paint(); };
      if ($("#bPod")) $("#bPod").onclick = () => { podOff = !podOff; store.set("quiz.beamerPod", podOff); paint(); };
      if ($("#bEnd")) $("#bEnd").onclick = async () => { if (confirm("Quiz für alle beenden? Danach kann niemand mehr antworten.")) { await rpc("quiz_set_status", { p_code: code, p_secret: secret, p_status: "closed" }); pull(); } };
      if ($("#bOpen")) $("#bOpen").onclick = async () => { await rpc("quiz_set_status", { p_code: code, p_secret: secret, p_status: "open" }); pull(); };
      if ($("#bDel")) $("#bDel").onclick = async () => { if (confirm("Raum und alle Antworten löschen?")) { await rpc("quiz_delete_room", { p_code: code, p_secret: secret }); store.del(`quiz.teacher.${code}`); location.hash = "#/lehrer"; } };
      root.querySelectorAll("[data-rn]").forEach((b) => { b.onclick = async () => {
        const nn = prompt("Neuer Spitzname für diese Person (2 bis 20 Zeichen):", "");
        if (nn == null || !nn.trim()) return;
        try { await rpc("quiz_rename_player", { p_code: code, p_secret: secret, p_pid: b.dataset.rn, p_nick: nn }); } catch (e) { alert(errText(e)); }
        pull();
      }; });
      root.querySelectorAll("[data-rm]").forEach((b) => { b.onclick = async () => { if (confirm("Diese Person aus dem Raum entfernen?")) { await rpc("quiz_remove_player", { p_code: code, p_secret: secret, p_pid: b.dataset.rm }); pull(); } }; });
    }
    try { await pull(); }
    catch (e) { show(`<header class="top"><a class="tag-box" href="#/lehrer">← Neues Quiz</a></header><p class="msg">${esc(errText(e))}</p>`); return; }
    every(POLL_T, pull);
    const stopBots = probe ? runBots(code) : () => {};
    const tt = setInterval(() => {
      const l = leftNow(), t = root.querySelector("#tcount");
      if (t && l != null) t.textContent = `⏱ ${fmtT(l)}`;
      if (l === 0 && !timeUpSeen) { timeUpSeen = true; repaint(); }
    }, 1000);
    const sp = stopTimer; stopTimer = () => { sp(); clearInterval(tt); stopBots(); };
  }

  /* ── Probelauf: Testraum mit Test-Pferden, nur in diesem Browser ── */
  const BOT_NAMES = ["Blitz", "Komet", "Luna", "Tiger", "Pixel", "Sturm", "Keks", "Nova"];
  async function startProbe(qs, title, goal, bonus, shuf) {
    const db = demoDB();
    Object.keys(db.rooms).filter(isProbe).forEach((c) => { delete db.rooms[c]; });
    const keep = new Set(db.players.filter((p) => !isProbe(p.code)).map((p) => p.id));
    db.answers = db.answers.filter((x) => keep.has(x.pid)); db.players = db.players.filter((p) => keep.has(p.id));
    store.set(DEMO_KEY, db);
    const secret = rid(16);
    const code = await rpc("quiz_create", { p_probe: true, p_pin: "demo", p_title: `Probelauf: ${title}`.slice(0, 80), p_questions: shuf ? shuffleQs(structuredClone(qs)) : structuredClone(qs), p_secret: secret });
    await rpc("quiz_set_status", { p_code: code, p_secret: secret, p_status: "lobby" });
    if (goal && goal < qs.length) await rpc("quiz_set_goal", { p_code: code, p_secret: secret, p_goal: goal });
    if (bonus) await rpc("quiz_set_bonus", { p_code: code, p_secret: secret, p_bonus: true });
    for (const nick of BOT_NAMES) await rpc("quiz_join", { p_code: code, p_nick: nick });
    store.set(`quiz.teacher.${code}`, secret);
    location.hash = `#/raum/${code}`;
  }
  /* Test-Pferde antworten von selbst: jedes mit eigenem Tempo (alle 4–14 s) und eigener Trefferquote (50–90 %) */
  function runBots(code) {
    const plan = {};
    const answerFor = (q, ok) => {
      if (q.t === "est") return ok ? q.a : Number(q.min) + Math.random() * (Number(q.max) - Number(q.min));
      if (q.t === "num") return ok ? String(q.a) : String(Number(q.a) * 2 + 7);
      if (q.t === "text") return ok ? q.a[0] : "–";
      return ok ? q.a : (Number(q.a) + 1 + Math.floor(Math.random() * (q.o.length - 1))) % q.o.length;
    };
    const t = setInterval(() => {
      const db = demoDB(), r = db.rooms[code];
      if (!r || r.status !== "open") return;
      const now = Date.now();
      db.players.filter((p) => p.code === code).forEach((p, k) => {
        const b = plan[p.id] || (plan[p.id] = { gap: 4000 + ((k * 1300) % 10000), hit: 0.5 + ((k * 0.13) % 0.4), next: now + 1500 + Math.random() * 4000 });
        if (now < b.next) return;
        b.next = now + b.gap * (0.6 + Math.random() * 0.8);
        const xs = db.answers.filter((x) => x.pid === p.id);
        if (finOf({ ok: xs.filter((x) => x.ok).length, bn: xs.filter((x) => x.bonus).length, done: xs.length }, r.questions.length, goalOf(r.questions.length, r.goal))) return;
        const qi = planFor(code, p.id, r.questions.length, goalOf(r.questions.length, r.goal)).find((i) => !db.answers.some((x) => x.pid === p.id && x.q === i));
        if (qi == null) return;
        try { rpcDemo("quiz_answer", { p_code: code, p_pid: p.id, p_token: p.token, p_q: qi, p_given: answerFor(r.questions[qi], Math.random() < b.hit) }); } catch { /* Zeit um o. Ä. */ }
      });
    }, 500);
    return () => clearInterval(t);
  }

  route();
})();
