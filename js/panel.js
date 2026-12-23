'use strict';
/* Dead Mobile – Schaltschrank (Aufgabe 'panel', Kartenzeichen S): Prototyp einer Aufgabe in zwei Stufen.
   1. Vier Schalter in der richtigen Reihenfolge umlegen. Die Reihenfolge steht auf dem Schaltplan, der in einem anderen
      Raum an der Wand hängt (MAPS[id].plan). Wer dort vorbeigeht, merkt sie sich. Raten geht auch, macht aber Lärm.
   2. Hauptschalter zweimal laden: halten und im weißen Feld loslassen.
   Der ganze Zustand steckt in t.prog (4 × 1/8, dann 2 × 1/4). Darum bleiben Zwischenergebnisse beim Abbrechen erhalten,
   Bots können mit workStep daran arbeiten, und das Netz braucht keine neue Nachricht. Ein Fehler kostet nur Lärm und Zeit.
   Die Reihenfolge kommt aus roundSeed (online die Startnummer des Hosts), ist also bei allen Spielern gleich. */
const PANEL_N = 4, PLAN_TOAST = 'Schaltplan gemerkt';   // Zeichen der Schalter: Kreis, Dreieck, Quadrat, Kreuz
let planSeen = false, planWant = false, roundSeed = 0;
function panelReset() { planSeen = planWant = false; roundSeed = (T * 1000) | 0; }
function panelOrder() {
  const r = mulberry(roundSeed * 977 + 13), a = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/* Erledigte Schritte (0 bis 6) aus dem Fortschritt */
const panelSteps = p => p >= .75 - 1e-6 ? 5 : p >= .5 - 1e-6 ? 4 : Math.floor(p * 8 + 1e-6);
const panelProg = n => n <= PANEL_N ? n / 8 : .5 + (n - PANEL_N) / 4;
function panelQTE(q) { q.n = panelSteps(q.task.prog); q.order = panelOrder(); q.cur = 0; q.c = 0; q.hold = false; panelZone(q); if (q.n < PANEL_N && !planSeen) planWant = true; if (toastMsg === PLAN_TOAST) toastMsg = null; }
function panelZone(q) { q.zw = q.n > PANEL_N ? .15 : .2; q.zc = rand(.55, .82); }
function panelAdvance(q) {
  q.n++; stats.checks++; q.ok = .35;
  q.task.prog = Math.max(q.task.prog, panelProg(q.n));
  if (q.n > PANEL_N) { SFX.great(); q.great = .6; } else if (q.n === PANEL_N) SFX.chirp(); else SFX.good();
  panelZone(q);
}
const panelOn = (q, i) => q.order.indexOf(i) < q.n;
/* Stufe 1: Schalter i umlegen */
function panelFlip(q, i) {
  if (q.lock > 0 || q.n >= PANEL_N || panelOn(q, i)) return;
  q.cur = i;
  if (q.order[q.n] === i) panelAdvance(q); else fail(q.task, 0);
}
function panelDown(q) { if (q.n < PANEL_N) panelFlip(q, q.cur); else { q.hold = true; q.c = 0; } }
function panelUp(q) {
  if (!q.hold) return;
  const c = q.c; q.hold = false; q.c = 0;
  if (c < .12) return;   // nur kurz angetippt: kein Fehler
  if (Math.abs(c - q.zc) <= q.zw / 2) panelAdvance(q); else { fail(q.task, 0); panelZone(q); }
}
function panelTick(q, dt) {
  if (!q.hold) return;
  q.c += dt * (.4 + .55 * q.c);
  if (q.c >= 1) { q.hold = false; q.c = 0; fail(q.task, 0); panelZone(q); }
}
/* Tastatur in Stufe 1: links und rechts wählen, 1 bis 4 direkt, Leertaste legt um. Hoch und runter: weglaufen. */
function panelKey(e) {
  if (!Q || Q.type !== 'panel' || Q.n >= PANEL_N) return false;
  const k = KMAP[e.code], num = /^(?:Digit|Numpad)([1-4])$/.exec(e.code);
  if (k !== 'l' && k !== 'r' && !num) return false;
  e.preventDefault(); if (e.repeat) return true;
  if (num) panelFlip(Q, num[1] - 1); else Q.cur = (Q.cur + (k === 'l' ? PANEL_N - 1 : 1)) % PANEL_N;
  return true;
}
const panelSlot = i => { const c = qteCenter(); return { x: c.x + (i - 1.5) * 60, y: c.y + 14 }; };
/* Antippen in Stufe 1. Der große Knopf ist dann aus, damit niemand aus Versehen rät. */
function panelTap(x, y) {
  if (!Q || Q.type !== 'panel' || Q.n >= PANEL_N) return false;
  for (let i = 0; i < PANEL_N; i++) { const s = panelSlot(i); if (Math.abs(x - s.x) <= 30 && Math.abs(y - s.y) <= 42) { panelFlip(Q, i); return true; } }
  return hitAct(x, y);
}
/* Schaltplan gelesen? (je Schritt, nur der eigene Überlebende) */
function panelStep() {
  const p = MAPDEF.plan;
  if (!p || planSeen || ROLE === 'killer' || !S || S.out || S.hidden || S.hp <= 0) return;
  if (hyp(S.x - p.x - .5, S.y - p.y - 1.4) < 1.5 && tasks.some(t => t.type === 'panel' && !t.done)) { planSeen = true; SFX.chirp(); toast(PLAN_TOAST); }
}

/* ================= Zeichnen ================= */
/* Zeichen eines Schalters: eigene Form statt Farbe */
function panelSym(k, x, y, r, col, lw) {
  ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
  if (k === 0) ctx.arc(x, y, r * .9, 0, TAU);
  else if (k === 1) { ctx.moveTo(x, y - r); ctx.lineTo(x + r, y + r * .8); ctx.lineTo(x - r, y + r * .8); ctx.closePath(); }
  else if (k === 2) ctx.rect(x - r * .85, y - r * .85, r * 1.7, r * 1.7);
  else { ctx.moveTo(x - r * .8, y - r * .8); ctx.lineTo(x + r * .8, y + r * .8); ctx.moveTo(x + r * .8, y - r * .8); ctx.lineTo(x - r * .8, y + r * .8); }
  ctx.stroke();
}
function panelTile(x, y) {
  const t = taskAt[I(x, y)], h = 1.05, n = t.done ? 6 : panelSteps(t.prog);
  ell(x + .5, y + .84, .42, .12, 'rgba(0,0,0,.4)');
  box(x + .1, y + .4, .8, .42, h, '#5a5f55', '#3f443c');
  ctx.fillStyle = '#23261f'; ctx.fillRect(x + .17, y + .82 - h + .1, .66, .52);
  for (let k = 0; k < 4; k++) {
    const on = k < n, lx0 = x + .25 + k * .165;
    ctx.fillStyle = '#0f110d'; ctx.fillRect(lx0 - .03, y + .82 - h + .17, .06, .26);
    ctx.fillStyle = on ? '#f2c14b' : '#8f958a'; ctx.fillRect(lx0 - .05, y + .82 - h + (on ? .17 : .33), .1, .09);
  }
  circ(x + .5, y + .82 - h + .53, .05, t.done ? '#7dff9a' : n >= 4 ? '#f2c14b' : '#a01818');
  ctx.fillStyle = '#c9a227'; ctx.fillRect(x + .17, y + .82 - h + .7, .66, .05);
}
/* Schaltplan: Zettel an der Wand */
function planTile(x, y) {
  const fy = y + 1 - WH, o = panelOrder();
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(x + .07, fy + .07, .9, .4);
  ctx.fillStyle = '#d9d2bd'; ctx.fillRect(x + .05, fy + .04, .9, .4);
  ctx.fillStyle = '#c3121f'; circ(x + .5, fy + .07, .03);
  o.forEach((k, i) => panelSym(k, x + .17 + i * .22, fy + .26, .075, '#1b1a17', .035));
}
function drawPlanGlow(visM) {
  const p = MAPDEF.plan; if (!p || planSeen || ROLE === 'killer' || !(visM & mask[I(p.x, p.y + 1)])) return;
  const a = REDUCED ? .5 : .4 + .25 * Math.sin(T * 3);
  ctx.strokeStyle = `rgba(235,231,220,${a})`; ctx.lineWidth = .05; ctx.strokeRect(p.x, p.y + 1 - WH, 1, .5);
}
function drawPanelQTE() {
  const q = Q, c = qteCenter(), bad = q.flash > 0, st1 = q.n < PANEL_N, F = '"Special Elite", "Courier New", monospace';
  ctx.save(); if (bad && !REDUCED) ctx.translate(Math.sin(T * 70) * 5 * q.flash, 0);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = 262, h = 150, top = c.y - h / 2;
  ctx.fillStyle = 'rgba(6,7,12,.78)'; rrp(ctx, c.x - w / 2, top, w, h, 18); ctx.fill();
  if (bad) { ctx.strokeStyle = 'rgba(255,90,50,.9)'; ctx.lineWidth = 2; ctx.stroke(); }
  const room_ = MAPDEF.plan && ROOMS[room[I(MAPDEF.plan.x, MAPDEF.plan.y + 1)]];
  const hint = !st1 ? (isTouch ? 'Knopf halten, im weißen Feld loslassen' : 'Leertaste halten, im weißen Feld loslassen')
    : planSeen ? 'Schalte in der Reihenfolge des Plans' : 'Der Schaltplan hängt an der Wand' + (room_ ? ' (' + room_.name + ')' : '') + '. Raten macht Lärm';
  ctx.font = '14px ' + F; const hw = Math.min(VW - 24, ctx.measureText(hint).width + 24);
  ctx.fillStyle = 'rgba(6,7,12,.78)'; rrp(ctx, c.x - hw / 2, top - 34, hw, 28, 14); ctx.fill();
  ctx.fillStyle = '#f2c14b'; ctx.fillText(hint, c.x, top - 19, VW - 36);
  if (st1) {
    // Plan (gemerkt oder unbekannt)
    ctx.font = '12px ' + F; ctx.fillStyle = 'rgba(235,231,220,.6)'; ctx.fillText('Plan', c.x - 78, top + 20);
    for (let i = 0; i < PANEL_N; i++) {
      const x = c.x - 34 + i * 34, done = i < q.n, now = i === q.n;
      if (planSeen || done) panelSym(q.order[i], x, top + 19, 7, done ? 'rgba(125,255,154,.8)' : now ? '#f2c14b' : 'rgba(235,231,220,.65)', 2);
      else { ctx.fillStyle = 'rgba(235,231,220,.4)'; ctx.fillText('?', x, top + 20); }
      if (now) { ctx.fillStyle = '#f2c14b'; ctx.fillRect(x - 8, top + 31, 16, 2); }
    }
    for (let i = 0; i < PANEL_N; i++) {
      const s = panelSlot(i), on = panelOn(q, i), cur = q.cur === i && !isTouch;
      ctx.fillStyle = on ? 'rgba(242,193,75,.16)' : 'rgba(235,231,220,.08)'; rrp(ctx, s.x - 26, s.y - 36, 52, 76, 9); ctx.fill();
      ctx.strokeStyle = cur ? '#ebe7dc' : on ? 'rgba(242,193,75,.7)' : 'rgba(235,231,220,.25)'; ctx.lineWidth = cur ? 2.5 : 1.5; ctx.stroke();
      panelSym(i, s.x, s.y - 20, 8, on ? '#f2c14b' : '#ebe7dc', 2.4);
      ctx.fillStyle = '#05060a'; rrp(ctx, s.x - 6, s.y - 4, 12, 36, 6); ctx.fill();
      ctx.fillStyle = on ? '#f2c14b' : '#8f958a'; rrp(ctx, s.x - 12, on ? s.y - 4 : s.y + 18, 24, 14, 4); ctx.fill();
    }
  } else {
    for (let i = 0; i < 2; i++) { ctx.fillStyle = q.n > PANEL_N + i ? '#7dff9a' : 'rgba(235,231,220,.18)'; rrp(ctx, c.x - 32 + i * 36, top + 18, 28, 14, 5); ctx.fill(); }
    const bw = 220, x = c.x - bw / 2, y = c.y + 4;
    ctx.fillStyle = '#05060a'; rrp(ctx, x, y - 14, bw, 28, 6); ctx.fill();
    ctx.fillStyle = 'rgba(235,231,220,.85)'; ctx.fillRect(x + (q.zc - q.zw / 2) * bw, y - 14, q.zw * bw, 28);
    ctx.fillStyle = bad ? 'rgba(255,90,50,.8)' : 'rgba(242,193,75,.75)'; ctx.fillRect(x, y - 7, bw * q.c, 14);
    ctx.fillStyle = '#ff3030'; ctx.fillRect(x + bw * q.c - 2, y - 18, 5, 36);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(c.x - 75, c.y + 50, 150, 6); ctx.fillStyle = '#f2c14b'; ctx.fillRect(c.x - 75, c.y + 50, 150 * q.task.prog, 6);
  }
  ctx.restore();
}
