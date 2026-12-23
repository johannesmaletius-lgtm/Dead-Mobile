'use strict';
/* Dead Mobile – Warnstufen für Überlebende: 0 ruhig · 1 er ist nah · 2 er sucht · 3 er jagt dich.
   Abgeleitet aus dem echten Zustand der KI (K.mode, K.aware, Sicht), ohne ihn zu ändern und ohne Zufall. Jede Stufe hat
   ein eigenes Zeichen (Form, Wort, Farbe), einen eigenen Rand und einen eigenen Ton, ist also auch stumm erkennbar.
   Es gibt nie eine Richtung oder einen Ort. Bei reduzierter Bewegung stehen die Ränder still statt zu pulsieren. */
const DANGER = { lvl: 0, t: -99, hold: 0, cue: [-99, -99, -99, -99] };
const DANGER_TXT = ['', 'Er ist nah', 'Er sucht', 'Er jagt dich'], DANGER_HOLD = [0, 1.2, 1.5, .4];
function dangerReset() { DANGER.lvl = 0; DANGER.t = -99; DANGER.hold = 0; DANGER.cue.fill(-99); }
function dangerNow() {
  const V = viewer();
  if (state !== 'play' || ROLE === 'killer' || !V || V.ghost || V.out || V.carried || V.hung) return 0;
  const team = MODE === 'team';
  if (K.mode === 'chase' && (!team || K.target === V)) return 3;
  const sees = killerSees(V);
  if (sees && K.aware > .3) return 2;
  // Team: Spuren und Lärm können von anderen sein. Darum zählt die Suche nur in Hörweite (dort, wo auch das Herz klopft).
  if ((K.mode === 'investigate' || K.mode === 'search') && (!team || terror > 0)) return 2;
  return sees || terror > .35 ? 1 : 0;
}
function updateDanger() {
  const n = dangerNow(), D = DANGER;
  if (state !== 'play') { D.lvl = 0; return; }
  if (n >= D.lvl) D.hold = T + DANGER_HOLD[n];
  if (n > D.lvl) {
    D.lvl = n; D.t = T;
    if (T - D.cue[n] > 5) { D.cue[n] = T; if (n === 1) SFX.near(); else if (n === 2) { SFX.search(); buzz(25); } }   // Stufe 3 klingt in chaseCue
  } else if (n < D.lvl && T > D.hold) { D.lvl = n; D.t = -99; D.hold = T + DANGER_HOLD[n]; }
}
/* Beginn einer Jagd: laut nur für den Gejagten und den Killer-Spieler, die anderen im Team hören in der Nähe etwas Fernes */
function chaseCue(sv) {
  if (MODE !== 'team' || ROLE === 'killer' || sv === viewer()) { SFX.sting(); chaseFlash = 1; }
  else if (terror > 0) SFX.far();
}
function drawDangerEdge() {
  const D = DANGER; if (state !== 'play' || !D.lvl) return;
  const k = clamp(1 - (T - D.t) / 1.4, 0, 1);   // kurzer Impuls beim Wechsel
  const a = D.lvl === 1 ? (REDUCED ? .1 : .07 + .16 * k) : D.lvl === 2 ? (REDUCED ? .17 : .13 + .04 * Math.sin(T * 2.2) + .12 * k) : REDUCED ? .26 : .18 + .08 * Math.sin(T * 6);
  const col = ['', '150,175,215', '225,150,40', '190,0,14'][D.lvl];
  const g = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * .55, VW / 2, VH / 2, Math.max(VW, VH) * .64);
  g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  if (D.lvl === 3) { ctx.strokeStyle = `rgba(255,45,45,${REDUCED ? .6 : .4 + .3 * Math.sin(T * 6)})`; ctx.lineWidth = 4; ctx.strokeRect(2, 2, VW - 4, VH - 4); }
}
/* Zeichen oben rechts neben der Pause: halb zu, offen, weit offen mit Strahlen; dazu das Wort */
function drawDangerBadge() {
  const l = DANGER.lvl; if (!l) return;
  const col = ['', '#b9c8e2', '#f2b14b', '#ff4b4b'][l], y = SAT + 27, xr = VW - SAR - 68, wide = VW - SAL - SAR >= 720;
  ctx.font = '14px "Special Elite", "Courier New", monospace'; ctx.textBaseline = 'middle'; ctx.textAlign = 'right';
  const tw = wide ? ctx.measureText(DANGER_TXT[l]).width + 8 : 0, w = tw + 46;
  ctx.fillStyle = l === 3 ? 'rgba(60,2,8,.82)' : 'rgba(6,7,12,.74)'; rrp(ctx, xr - w, y - 15, w, 30, 15); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = l === 3 ? 2 : 1.2; ctx.stroke();
  if (wide) { ctx.fillStyle = col; ctx.fillText(DANGER_TXT[l], xr - 12, y + 1); }
  ctx.save(); ctx.translate(xr - w + 23, y); ctx.strokeStyle = ctx.fillStyle = col; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-11, 0);
  if (l === 1) { ctx.lineTo(11, 0); ctx.moveTo(-11, 0); ctx.quadraticCurveTo(0, 10, 11, 0); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI); ctx.fill(); }
  else {
    const o = l === 2 ? 9 : 11; ctx.quadraticCurveTo(0, -o, 11, 0); ctx.quadraticCurveTo(0, o, -11, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, l === 2 ? 3 : 3.8, 0, TAU); ctx.fill();
    if (l === 3) { ctx.beginPath(); for (const a of [-.7, 0, .7]) { const s = Math.sin(a), c = -Math.cos(a); ctx.moveTo(s * 9, c * 9); ctx.lineTo(s * 13, c * 13); } ctx.stroke(); }
  }
  ctx.restore(); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}
