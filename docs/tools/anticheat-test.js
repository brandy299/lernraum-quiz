// Test für den Anti-Cheat (Demo-Modus): kurze Unterbrechungen zählen nicht, echtes Verlassen schon.
// Start: im Repo-Ordner 'python3 -m http.server 8081', dann 'node docs/tools/anticheat-test.js'. Bilder landen in /tmp/shots/.
const { chromium } = require('playwright');
const OUT = '/tmp/shots/'; require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true });
  await ctx.route('**/config.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.QUIZ_CONFIG={}' }));
  const fail = (m) => { console.error('FEHLER: ' + m); process.exitCode = 1; }; const errs = [];
  const t = await ctx.newPage(); t.on('dialog', (d) => d.accept());
  await t.goto('http://localhost:8081/#/lehrer'); await t.click('#dReady summary'); await t.click('#demoQ'); await t.click('#go'); await t.waitForURL(/raum/);
  const code = t.url().match(/raum\/(\d+)/)[1];
  const s = await ctx.newPage(); s.on('pageerror', (e) => errs.push(e.message));
  await s.goto('http://localhost:8081/'); await s.evaluate((c) => localStorage.removeItem('quiz.player.' + c), code);
  await s.goto('http://localhost:8081/#/' + code); await s.reload(); await s.fill('#nick', 'Anna'); await s.click('#join button'); await s.waitForSelector('#gCanvas');
  await s.locator('#acInfo').scrollIntoViewIfNeeded(); await s.screenshot({ path: OUT + '40-anticheat-handy-warteraum.png' });
  await t.bringToFront(); await t.waitForTimeout(2500); await t.click('#dLobbyOpts summary'); await t.locator('#bAc').scrollIntoViewIfNeeded(); await t.evaluate(() => window.scrollBy(0, 120)); await t.screenshot({ path: OUT + '24-anticheat-warteraum.png' });
  await t.click('#bStart'); await s.bringToFront(); await s.waitForSelector('.option', { timeout: 15000 });
  const pen = () => s.evaluate((c) => { const d = JSON.parse(localStorage.getItem('quiz.demo')); const me = JSON.parse(localStorage.getItem('quiz.player.' + c)); return (d.players.find((p) => p.id === me.pid) || {}).pen || 0; }, code);
  const away = async (ms) => {
    await s.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
    await s.waitForTimeout(ms);
    await s.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
    await s.waitForTimeout(500);
  };
  await s.evaluate(() => window.dispatchEvent(new Event('blur'))); await s.waitForTimeout(3500);
  if (await pen() !== 0) fail('Benachrichtigung (blur) zieht ab');
  await away(1500); if (await pen() !== 0) fail('1,5 s weg (z. B. Kontrollzentrum) zieht ab');
  await away(4000); if (await pen() !== 1) fail('4 s weg zieht nicht ab: ' + await pen());
  await s.screenshot({ path: OUT + '25-anticheat-handy-abzug.png' });
  await s.waitForTimeout(2200);
  /* Neuladen ohne Pause (z. B. versehentlich nach unten gezogen): kein Abzug */
  await s.reload(); await s.waitForSelector('.option'); await s.waitForTimeout(800); if (await pen() !== 1) fail('Schnelles Neuladen zieht ab');
  /* Seite geschlossen und nach 4 s wieder geöffnet: Abzug */
  const url = s.url(); await s.goto('about:blank'); await s.waitForTimeout(4000);
  await s.goto(url); await s.waitForSelector('.option'); await s.waitForTimeout(800); if (await pen() !== 2) fail('Schließen + Wiederkommen zieht nicht ab: ' + await pen());
  if (errs.length) fail(errs.join(' | '));
  console.log(process.exitCode ? 'mit Fehlern' : 'alles ok'); await b.close();
})();
