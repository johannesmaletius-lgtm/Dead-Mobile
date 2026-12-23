// Moduswechsel im echten Spiel: ohne #test, mit laufender Spielschleife, echten Klicks, Tasten und Berührungen, ohne Teleport.
// Externe Adressen sind gesperrt (Solo muss offline gehen).
//   NODE_PATH="$(npm root -g)" node tools/modetest.js [bildordner] [--fonts <ordner mit fonts.css und *.woff2>]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), fi = args.indexOf('--fonts'), FONTS = fi >= 0 ? args.splice(fi, 2)[1] : null, DIR = args[0];
const URL0 = 'file://' + path.resolve(__dirname, '..', 'index.html');
let bad = 0;
const ok = (c, m, i = '') => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c && !i ? '' : '  (' + i + ')')); };

async function flow(browser, name, vp, touch) {
  console.log('\n' + name);
  const ctx = await browser.newContext({ viewport: vp, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 });
  await ctx.route(/^https?:/, r => {
    const u = r.request().url();
    if (FONTS && /fonts\.googleapis/.test(u)) return r.fulfill({ path: path.join(FONTS, 'fonts.css'), contentType: 'text/css' });
    if (FONTS && /fonts\.gstatic/.test(u)) return r.fulfill({ path: path.join(FONTS, u.split('/').pop()), contentType: 'font/woff2' });
    return r.abort();
  });
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) errs.push(m.text()); });
  p.on('requestfailed', r => { if (r.url().startsWith('file:')) errs.push('fehlt: ' + r.url()); });
  await p.goto(URL0);
  const press = s => touch ? p.tap(s) : p.click(s);
  const shot = async n => { if (DIR) { fs.mkdirSync(DIR, { recursive: true }); await p.waitForTimeout(250); await p.screenshot({ path: path.join(DIR, name + '-' + n + '.png') }); } };
  const info = () => p.evaluate(() => {
    const n = window.__ns, vis = s => { const e = document.querySelector(s); return !!e && !e.closest('[hidden]') && e.getClientRects().length > 0; };
    return { state: n.state, mode: n.mode, role: n.role, map: n.map, tut: !!TUT, ghost: n.S.ghost, sv: n.SV.length, human: n.K.human,
      Q: !!Q, act: !!actNow, keys: Object.values(n.keys).some(Boolean), joy: n.joy.id !== null, held: actHeld, ptr: ptr.size, net: Net.active || Sync.active,
      col: collapseAt, deaths: deaths.length, lvl: DANGER.lvl, bots: n.SV.filter(v => v.bot).length,
      ui: ['#title', '#pause', '#end', '#team', '#room', '#tutCard', '#specBar', '#pauseBtn', '#notice'].filter(vis).join(' ') };
  });
  const is = async (want, msg) => { const i = await info(), diff = Object.keys(want).filter(k => i[k] !== want[k]).map(k => `${k}: ${i[k]} statt ${want[k]}`); ok(!diff.length, msg, diff.join(', ')); };
  const TITLE = { state: 'title', mode: 'solo', role: 'surv', map: 'schule', tut: false, ghost: true, sv: 1, human: null, Q: false, act: false, keys: false, joy: false, held: false, ptr: 0, net: false, col: 0, deaths: 0, lvl: 0, bots: 0, ui: '#title' };
  const SOLO = { state: 'play', mode: 'solo', role: 'surv', map: 'schule', tut: false, ghost: false, sv: 1, human: null, Q: false, held: false, net: false, bots: 0, ui: '#pauseBtn' };
  // Laufen: Taste halten bzw. Joystick ziehen. Bewegt sich die richtige Figur?
  const cdp = touch ? await ctx.newCDPSession(p) : null;
  const walk = async who => {
    const pos = () => p.evaluate(w => { const e = window.__ns[w]; return [e.x, e.y]; }, who);
    for (const [k, dx, dy] of [['d', 1, 0], ['a', -1, 0], ['s', 0, 1], ['w', 0, -1]]) {
      const a = await pos();
      if (touch) {
        const x = 150, y = vp.height - 120, t = (type, X, Y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: X, y: Y }] });
        await t('touchStart', x, y); await t('touchMove', x + dx * 50, y + dy * 50); await p.waitForTimeout(450); await t('touchEnd');
      } else { await p.keyboard.down(k); await p.waitForTimeout(450); await p.keyboard.up(k); }
      const b = await pos(); if (Math.hypot(b[0] - a[0], b[1] - a[1]) > .4) return true;
    }
    return false;
  };
  const set0 = await p.evaluate(() => { save.name = 'Test'; save.skin = 'medic'; save.diff = 0; save.map = 'krankenhaus'; persist(); return JSON.stringify([save.name, save.skin, save.diff, save.map]); });

  await is(TITLE, 'Titel');
  await shot('01-titel');
  await press('#play');
  await is({ state: 'play', tut: true, ui: '#tutCard' }, 'Erster Start führt ins Tutorial');
  ok(await walk('S'), 'Tutorial: Figur läuft');
  await shot('02-tutorial');
  await press('#tutLeave'); await is(TITLE, 'Tutorial, Zum Menü');
  await press('#tutBtn'); await p.keyboard.press('Escape'); await is({ state: 'paused', tut: true }, 'Tutorial: Escape öffnet die Pause');
  await press('#restart'); await is({ state: 'play', tut: true, ui: '#tutCard' }, 'Tutorial: Neu starten bleibt im Tutorial');
  await press('#tutSkip'); await is(SOLO, 'Tutorial überspringen, Solo läuft');
  ok(await walk('S'), 'Solo: Figur läuft');
  await shot('03-solo');
  // mitten im Laufen ins Menü: nichts darf hängen bleiben
  if (!touch) await p.keyboard.down('d');
  await press('#pauseBtn'); await is({ state: 'paused', ui: '#pause' }, 'Solo: Pause mit Knopf');
  await shot('04-pause');
  await press('#leaveP'); await is(TITLE, 'Solo, Pause, Zum Menü');
  if (!touch) await p.keyboard.up('d');
  await press('#killBtn'); await is({ state: 'play', mode: 'team', role: 'killer', map: 'krankenhaus', sv: 3, bots: 3, human: 'local', ui: '#pauseBtn' }, 'Killer startet auf der gewählten Karte');
  ok(await walk('K'), 'Killer: Figur läuft');
  await shot('05-killer');
  await p.keyboard.press('Escape'); await p.waitForTimeout(80); await is({ state: 'paused', ui: '#pause' }, 'Killer: Escape öffnet die Pause');
  await p.keyboard.press('Escape'); await is({ state: 'play' }, 'Killer: Escape schließt sie wieder');
  await press('#pauseBtn'); await press('#leaveP'); await is(TITLE, 'Killer, Zum Menü');
  await press('#teamBtn'); await is({ state: 'title', ui: '#team' }, 'Team-Menü');
  await shot('06-team');
  await press('#tBots'); await is({ state: 'play', mode: 'team', role: 'surv', sv: 3, bots: 2, human: null, ui: '#pauseBtn' }, 'Team mit Bots');
  ok(await walk('S'), 'Team: Figur läuft');
  await shot('07-teamspiel');
  await press('#pauseBtn'); await press('#leaveP'); await is(TITLE, 'Team, Zum Menü');
  await press('#play'); await is(SOLO, 'Wieder Solo');
  ok(await walk('S'), 'Solo nach Team: Figur läuft');
  // Runde wirklich verlieren: stehen bleiben und Lärm machen geht zu lange, darum hier das Ende auslösen (ohne Teleport)
  await p.evaluate(() => caught());
  await p.waitForFunction(() => window.__ns.state === 'end', null, { timeout: 25000 });
  await is({ state: 'end', ui: '#end' }, 'Endbild nach verlorener Solo-Runde');
  const fit = await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), a = r('#endWord'), b = r('#endLeave'), e = document.querySelector('#end'); return { top: a.top, bottom: b.bottom, h: innerHeight, sw: e.scrollWidth, w: innerWidth, tip: document.querySelector('#tip').textContent }; });
  ok(fit.top >= 0 && fit.bottom <= fit.h && fit.sw <= fit.w, 'Endbild passt ohne Scrollen', JSON.stringify(fit));
  await shot('08-ende');
  await press('#again'); await is(SOLO, 'Nochmal startet Solo');
  await p.evaluate(() => caught()); await p.waitForFunction(() => window.__ns.state === 'end', null, { timeout: 25000 });
  if (touch) await press('#endLeave'); else await p.keyboard.press('Escape');
  await is(TITLE, 'Endbild, Zum Menü' + (touch ? '' : ' (Escape)'));
  await press('#killBtn'); await is({ state: 'play', role: 'killer' }, 'Nach der Niederlage direkt als Killer');
  await p.evaluate(() => { SV.forEach(v => killSurv(v, 'mori')); });
  await p.waitForFunction(() => window.__ns.state === 'end', null, { timeout: 8000 });
  const fitK = await p.evaluate(() => { const a = document.querySelector('#endWord').getBoundingClientRect(), b = document.querySelector('#endLeave').getBoundingClientRect(); return { top: a.top, bottom: b.bottom, h: innerHeight }; });
  ok(fitK.top >= 0 && fitK.bottom <= fitK.h, 'Killer-Endbild passt ohne Scrollen', JSON.stringify(fitK));
  await shot('09-ende-killer');
  await press('#endLeave'); await is(TITLE, 'Killer-Endbild, Zum Menü');
  const set1 = await p.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)); return JSON.stringify([s.name, s.skin, s.diff, s.map]); }, 'dead-mobile-v1');
  ok(set1 === set0, 'Einstellungen unverändert', set1);
  ok(!errs.length, 'Keine Fehler im Browser', errs.join(' | '));
  await ctx.close();
}
(async () => {
  const b = await chromium.launch();
  await flow(b, 'rechner', { width: 1000, height: 600 }, false);
  await flow(b, 'handy', { width: 844, height: 390 }, true);
  await flow(b, 'handy-klein', { width: 667, height: 375 }, true);
  await b.close();
  console.log(bad ? `\nERGEBNIS: ${bad} FAIL` : '\nERGEBNIS: alle PASS'); process.exit(bad ? 1 : 0);
})();
