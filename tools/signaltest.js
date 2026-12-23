// Warnstufen (js/danger.js), Rundenbericht (js/report.js) und Schaltschrank (js/panel.js): Szenarien mit #test.
//   NODE_PATH="$(npm root -g)" node tools/signaltest.js [bildordner] [--fonts <ordner mit fonts.css und *.woff2>]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), fi = args.indexOf('--fonts'), FONTS = fi >= 0 ? args.splice(fi, 2)[1] : null, DIR = args[0];
let bad = 0;
const ok = (c, m, i = '') => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + m + (i ? '  (' + i + ')' : '')); };
(async () => {
  const b = await chromium.launch(), errs = [];
  async function page(o = {}) {
    const ctx = await b.newContext(Object.assign({ viewport: { width: 844, height: 390 } }, o));
    await ctx.route(/^https?:/, r => { const u = r.request().url();
      if (FONTS && /fonts\.googleapis/.test(u)) return r.fulfill({ path: path.join(FONTS, 'fonts.css'), contentType: 'text/css' });
      if (FONTS && /fonts\.gstatic/.test(u)) return r.fulfill({ path: path.join(FONTS, u.split('/').pop()), contentType: 'font/woff2' });
      return r.abort(); });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '#test');
    await p.waitForTimeout(200);
    await p.evaluate(() => { window.heard = []; for (const k of Object.keys(SFX)) { const f = SFX[k]; SFX[k] = (...a) => { heard.push(k); f(...a); }; } Bots.on = false; });
    return p;
  }
  const shot = async (p, n) => { if (DIR) { fs.mkdirSync(DIR, { recursive: true }); await p.evaluate(() => render()); await p.screenshot({ path: path.join(DIR, n + '.png') }); } };
  const p = await page();

  /* ---------- Warnstufen ---------- */
  // Fester Aufbau in der Turnhalle. Der Killer wird nur hingestellt, die Stufe leitet dangerNow() aus der KI ab.
  const lv = async (page_, name, want, sounds, fn) => {
    const r = await page_.evaluate(f => { heard.length = 0; startGame(); K.ctl = () => { K.moving = false; }; K.x = 2.5; K.y = 35.5; S.x = 40.5; S.y = 12.5; __ns.tick(.3); heard.length = 0; (0, eval)('(' + f + ')')(); __ns.tick(.15); return { l: DANGER.lvl, h: heard.join(), mode: K.mode }; }, fn.toString());
    ok(r.l === want && (sounds === null || (sounds ? r.h.split(',').includes(sounds) : !/near|search|sting/.test(r.h))), `Warnstufe ${want}: ${name}`, `Stufe ${r.l}, Töne ${r.h || 'keine'}`);
    await shot(page_, 'stufe-' + want + '-' + name.replace(/\W+/g, '-'));
  };
  const cases = [
    ['weit weg, Patrouille', 0, '', () => {}],
    ['nebenan, ohne Sicht', 1, 'near', () => { K.x = 40.5; K.y = 4.5; K.dir = -Math.PI / 2; }],
    ['Lärm gehört, noch weit weg', 2, 'search', () => { noise(S.x, S.y, 99, true); }],
    ['wird aufmerksam', 2, 'search', () => { K.x = 33.5; K.y = 12.5; K.dir = 0; K.aware = .5; }],
    ['Jagd', 3, 'sting', () => { K.x = 34.5; K.y = 12.5; K.dir = 0; startChase(S); }],
  ];
  for (const c of cases) await lv(p, ...c);
  let r = await p.evaluate(() => { const l0 = DANGER.lvl; loseChase(); __ns.tick(.2); const a = DANGER.lvl; __ns.tick(1); const b2 = DANGER.lvl; K.mode = 'patrol'; K.x = 2.5; K.y = 35.5; __ns.tick(3.5); return [l0, a, b2, DANGER.lvl]; });
  ok(r.join() === '3,3,2,0', 'Stufen fallen mit kurzer Verzögerung wieder ab', r.join(' '));
  const q = await page({ reducedMotion: 'reduce' });
  for (const c of cases) await lv(q, c[0] + ' (reduzierte Bewegung)', c[1], c[2], c[3]);
  r = await q.evaluate(() => { startGame(); K.ctl = () => {}; K.x = S.x + 3; K.y = S.y; startChase(S); __ns.tick(3); const f = () => { const g = ctx.getImageData ? 0 : 0; return g; }; const a = []; const o = ctx.createRadialGradient.bind(ctx); ctx.createRadialGradient = (...x) => { const g = o(...x), s = g.addColorStop.bind(g); g.addColorStop = (k, c) => { if (/^rgba\(190,0,14/.test(c)) a.push(c); s(k, c); }; return g; }; for (let i = 0; i < 20; i++) { T += .05; drawDangerEdge(); } delete ctx.createRadialGradient; return new Set(a).size; });
  ok(r === 2, 'Reduzierte Bewegung: der Rand pulsiert nicht', r + ' Farbwerte');
  // Team: Jagd auf einen anderen
  r = await p.evaluate(() => { startTeam('ferienlager', undefined, 0); K.ctl = () => {}; const o = SV[1]; heard.length = 0; K.x = o.x + 2; K.y = o.y; startChase(o); __ns.tick(.2); const far = [DANGER.lvl, heard.join(), chaseFlash]; S.x = K.x + 5; S.y = K.y; __ns.tick(.2); return { far, near: DANGER.lvl, mine: (startChase(S), __ns.tick(.1), DANGER.lvl) }; });
  ok(r.far[0] === 0 && !/sting/.test(r.far[1]) && r.far[2] === 0 && r.near === 1 && r.mine === 3, 'Team: Jagd auf andere ist nie „Er jagt dich"', JSON.stringify(r));

  /* ---------- Rundenbericht ---------- */
  const tip = async (name, re, fn) => { const t = await p.evaluate(f => { startGame(); K.ctl = () => { K.moving = false; }; K.x = 2.5; K.y = 35.5; __ns.tick(.2); (0, eval)('(' + f + ')')(); __ns.tick(12); return { s: state, t: document.querySelector('#tip').textContent, tiles: document.querySelector('#tiles').textContent }; }, fn.toString()); ok(t.s === 'end' && re.test(t.t) && !/[–→›]/.test(t.t), 'Tipp: ' + name, t.t); return t; };
  await tip('Fehlversuche am Funkgerät', /^2 Fehlversuche am Funkgerät haben Lärm/, () => { const t = tasks.find(x => x.type === 'radio'); S.x = t.ax; S.y = t.ay; startWork(t); for (let i = 0; i < 2; i++) { Q.lock = 0; Q.phase = 'input'; Q.inp = 0; qteArrow((Q.seq[0] + 1) % 4); } S.hp = 1; hitSurvivor(S); });
  await shot(p, 'ende-tipp');
  await tip('im Spind gefunden', /Spind steigen sehen/, () => { const L = lockers[2]; S.hidden = L; L.known = true; kLockerOpen(L); });
  await tip('über Spuren gefunden', /über deine Spuren/, () => { K.mode = 'investigate'; K.inv = { x: 0, y: 0, kind: 'trail', t: T }; startChase(S); S.hp = 1; hitSurvivor(S); });
  await tip('gejagt ohne Hindernis', /Sekunden gejagt und hast weder/, () => { K.x = S.x + 5; K.y = S.y; startChase(S); __ns.tick(8); S.hp = 1; hitSurvivor(S); });
  await tip('Tore offen', /Tore waren schon offen/, () => { __ns.finish(); S.hp = 1; hitSurvivor(S); });
  const w = await tip('Flucht ohne Jagd', /kein einziges Mal gejagt/, () => { __ns.finish(); win(gates[0]); });
  ok(/5\/5/.test(w.tiles) && /0\/0/.test(w.tiles), 'Bericht: Aufgaben und Jagden stimmen', w.tiles);
  r = await p.evaluate(() => { startTeam('schule-team', undefined, 0); K.ctl = () => {}; const o = SV[1], pl = pallets[0]; o.x = pl.cx + pl.ax.x * .8; o.y = pl.cy + pl.ax.y * .8; dropPallet(pl, o); __ns.tick(.5); return [stats.pallets, stats.stuns, stats.vaults]; });
  ok(r.join() === '0,0,0', 'Bericht zählt keine Paletten von Mitspielern');
  r = await p.evaluate(() => { startTeam('schule-team', [{ kind: 'bot' }, { kind: 'bot' }, { kind: 'bot' }], 0, { killer: 'local' }); __ns.tick(.2); pickUp(SV[0]); dropCarried('wiggle'); __ns.tick(3); SV.forEach(v => killSurv(v, 'mori')); __ns.tick(4); return [state, document.querySelector('#tip').textContent]; });
  ok(r[0] === 'end' && /Ein Opfer kam beim Tragen frei/.test(r[1]), 'Killer-Tipp: Opfer verloren', r[1]);

  /* ---------- Schaltschrank ---------- */
  await p.evaluate(() => { window.panelGo = () => { startTeam('schule-team', undefined, 4242); K.ctl = () => { K.moving = false; }; K.x = 42.5; K.y = 11.5; const t = tasks.find(x => x.type === 'panel'); S.x = t.ax; S.y = t.ay; __ns.tick(.1); __ns.down(); __ns.up(); __ns.tick(.1); return t; }; window.key = c => dispatchEvent(new KeyboardEvent('keydown', { code: c, key: c })); });
  r = await p.evaluate(() => { const t = panelGo(); return { q: Q && Q.type, act: S.work === t, seen: planSeen, want: planWant, o: Q.order.slice().sort().join() }; });
  ok(r.q === 'panel' && r.act && !r.seen && r.want && r.o === '0,1,2,3', 'Schaltschrank öffnet, Plan noch unbekannt', JSON.stringify(r));
  await shot(p, 'schrank-1-ohne-plan');
  r = await p.evaluate(() => { const o = Q.order, t = Q.task; key('Digit' + (o[0] + 1)); const a = t.prog, n0 = noises.length; key('Digit' + (o[2] + 1)); const f = { p: t.prog, fails: stats.fails, n: noises.length - n0, lock: Q.lock > 0, by: stats.missBy.panel }; __ns.tick(.1); key('Digit' + (o[1] + 1)); const locked = t.prog; __ns.tick(1); return { a, f, locked, n: Q.n }; });
  ok(r.a === .125 && r.f.p === .125 && r.f.fails === 1 && r.f.n === 1 && r.f.lock && r.f.by === 1 && r.locked === .125, 'Falscher Schalter: Lärm und Sperre, der Fortschritt bleibt', JSON.stringify(r));
  await p.evaluate(() => { const i = Q.order[2]; key('Digit' + (i + 1)); }); await shot(p, 'schrank-2-fehler');
  r = await p.evaluate(() => { __ns.tick(1); stopWork(); const t = tasks.find(x => x.type === 'panel'), pr = t.prog; S.x = MAPDEF.plan.x + .5; S.y = MAPDEF.plan.y + 1.6; __ns.tick(.2); return { pr, seen: planSeen, toast: toastMsg }; });
  ok(r.pr === .125 && r.seen, 'Weggehen behält den Stand, der Plan in der Mensa wird gemerkt', JSON.stringify(r));
  await shot(p, 'schrank-3-plan');
  r = await p.evaluate(() => { const t = tasks.find(x => x.type === 'panel'); S.x = t.ax; S.y = t.ay; __ns.tick(.1); __ns.down(); __ns.up(); const n = Q.n; while (Q.cur !== Q.order[1]) key('ArrowRight'); __ns.down(); __ns.up(); return { n, now: Q.n, work: !!S.work }; });
  ok(r.n === 1 && r.now === 2 && r.work, 'Fortsetzen bei Schalter 2, Wahl mit Pfeiltasten und Leertaste', JSON.stringify(r));
  await shot(p, 'schrank-4-mit-plan');
  // Mit echter Berührung bzw. Maus: Schalter antippen, der große Knopf rät nicht
  const pos = await p.evaluate(() => [2, 3].map(k => panelSlot(Q.order[k]))), big = await p.evaluate(() => actBtn());
  await p.mouse.click(big.x, big.y); ok(await p.evaluate(() => Q.n === 2 && stats.fails === 2), 'Großer Knopf löst in Stufe 1 nichts aus');
  await p.mouse.click(pos[0].x, pos[0].y); await p.mouse.click(pos[1].x, pos[1].y);
  ok(await p.evaluate(() => Q.n === 4 && Q.task.prog === .5), 'Schalter direkt antippen, Stufe 2 erreicht');
  r = await p.evaluate(() => { const f0 = stats.fails; __ns.down(); __ns.tick(.05); __ns.up(); const tap = stats.fails - f0; __ns.down(); __ns.tick(.6); pauseGame(); const st = state, fp = stats.fails - f0; resumeGame(); __ns.down(); __ns.tick(4); return { tap, st, pause: fp, over: stats.fails - f0, p: Q.task.prog }; });
  ok(r.tap === 0 && r.st === 'paused' && r.pause === 0 && r.over === 1 && r.p === .5, 'Laden: Antippen und Pause sind kein Fehler, Überladen schon', JSON.stringify(r));
  r = await p.evaluate(() => { __ns.up(); __ns.tick(1); const t = Q.task, load = () => { __ns.down(); let g = 0; while (Q.c < Q.zc && g++ < 400) step(1 / 60); }; load(); render(); window.t0 = t; return Q.c; });
  await shot(p, 'schrank-5-laden');
  r = await p.evaluate(() => { __ns.up(); const a = t0.prog; __ns.down(); let g = 0; while (Q.c < Q.zc && g++ < 400) step(1 / 60); __ns.up(); __ns.tick(.1); return { a, done: t0.done, Q: !!Q, pts: taskPoints() }; });
  ok(r.a === .75 && r.done && !r.Q && r.pts === 1, 'Zweimal geladen: Aufgabe fertig', JSON.stringify(r));
  // Kein Softlock: Raten findet immer eine Lösung; Tritt des Killers und Teilstände der Bots passen
  r = await p.evaluate(() => { let max = 0; for (let k = 0; k < 40; k++) { startTeam('schule-team', undefined, k * 37); K.ctl = () => {}; K.x = 42.5; K.y = 11.5; const t = tasks.find(x => x.type === 'panel'); S.x = t.ax; S.y = t.ay; startWork(t); const f0 = stats.fails; let g = 0; while (Q && Q.n < 4 && g++ < 20) for (let i = 0; i < 4; i++) { Q.lock = 0; panelFlip(Q, i); } if (!Q || Q.n < 4) return -1; max = Math.max(max, stats.fails - f0); } return max; });
  ok(r >= 1 && r <= 6, 'Raten geht immer auf (40 Startnummern)', 'höchstens ' + r + ' Fehlversuche');
  r = await p.evaluate(() => { const o = []; for (const pr of [0, .1, .35, .49, .5, .6, .8, .99]) { const t = panelGo(); stopWork(); t.prog = pr; startWork(t); o.push(Q.n); } const t = panelGo(); stopWork(); t.prog = .625; kKick(t); startWork(t); o.push('Tritt ' + Q.n); return o.join(' '); });
  ok(r === '0 0 2 3 4 4 5 5 Tritt 3', 'Stufe folgt immer dem Fortschritt (Bots, Tritte)', r);
  r = await p.evaluate(() => { startTeam('schule-team', undefined, 1); K.ctl = () => {}; const t = tasks.find(x => x.type === 'panel'), v = SV[1]; v.x = t.ax; v.y = t.ay; v.ctl = (sv, dt) => { if (!sv.work && !t.done) startWorkFor(sv, t); else workStep(sv, t, dt, 1); }; __ns.tick(16); return t.done; });
  ok(r, 'Ein Bot erledigt den Schaltschrank');
  ok(!errs.length, 'Keine Fehler im Browser', errs.join(' | '));
  await b.close();
  console.log(bad ? `ERGEBNIS: ${bad} FAIL` : 'ERGEBNIS: alle PASS'); process.exit(bad ? 1 : 0);
})();
