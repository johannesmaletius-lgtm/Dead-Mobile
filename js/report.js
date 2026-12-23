'use strict';
/* Dead Mobile – Rundenbericht: drei Werte und ein Tipp. Alles stammt aus Ereignissen dieser Runde (stats, K), nichts wird
   geraten oder verschickt. stats zählt nur, was der eigene Spieler getan oder erlebt hat. */
function missed(type) { stats.fails++; stats.missBy[type] = (stats.missBy[type] || 0) + 1; }
/* Warum beginnt diese Jagd auf mich? 'noise' | 'trail' | 'sight' (vor dem Wechsel nach 'chase' aufrufen) */
function chaseWhy() {
  const inv = K.inv && (K.mode === 'investigate' || (K.mode === 'search' && T - K.inv.t < 14)) ? K.inv.kind : '';
  const w = inv === 'noise' || inv === 'trail' ? inv : 'sight';
  stats.chases++; stats.lastWhy = w; stats.why[w] = (stats.why[w] || 0) + 1;
}
const times = (n, one, many) => n === 1 ? one : n + ' ' + many;
const MISS_AT = { gen: 'am Aggregat', fuse: 'an der Sicherung', radio: 'am Funkgerät', valve: 'am Ventil', duo: 'an der Duo-Aufgabe', heal: 'beim Heilen', panel: 'am Schaltschrank' };
const MISS_TIP = { gen: 'Warte, bis die Nadel im weißen Feld steht.', fuse: 'Lass den Strich lieber einmal hin und her laufen.', radio: 'Sieh dir erst die ganze Folge an.',
  valve: 'Lass früher Druck ab und halte nur kurz.', duo: 'Warte, bis die Nadel im weißen Feld steht.', heal: 'Warte, bis die Nadel im weißen Feld steht.', panel: 'Such zuerst den Schaltplan an der Wand.' };
/* Der wichtigste Tipp gewinnt (größtes Gewicht). Jeder Satz nennt zuerst, was passiert ist. */
function survTip(won) {
  const s = stats, c = [], add = (w, txt) => c.push([w, txt]);
  const type = Object.keys(s.missBy).sort((a, b) => s.missBy[b] - s.missBy[a])[0], sec = Math.round(s.chase);
  const d = MODE === 'team' && typeof deaths !== 'undefined' ? deaths.find(x => x.sv === S) : null;
  if (d && d.how === 'collapse') add(100, 'Die Zeit am offenen Tor war um. Lauf los, sobald die Sirene heult.');
  if (s.found) add(won ? 45 : 90, s.foundSeen ? 'Er hat dich in den Spind steigen sehen. Brich erst die Sicht, dann versteck dich.' : 'Er hat deinen Spind durchsucht. Versteck dich nicht dort, wo er gerade sucht.');
  if (type) add(20 + 12 * s.missBy[type] + (!won && s.lastWhy === 'noise' ? 40 : 0), times(s.missBy[type], 'Ein Fehlversuch', 'Fehlversuche') + ' ' + MISS_AT[type] + (s.missBy[type] === 1 ? ' hat' : ' haben') + ' Lärm gemacht. ' + MISS_TIP[type]);
  if (s.why.trail) add(!won && s.lastWhy === 'trail' ? 75 : 28, 'Er hat dich über deine Spuren gefunden. Wer schleicht, hinterlässt keine.');
  if (sec >= 6 && !s.pallets && !s.vaults) add(won ? 25 : 62, `Du wurdest ${sec} Sekunden gejagt und hast weder Palette noch Fenster genutzt. Beides hält ihn auf.`);
  if (s.pallets >= 2 && !s.stuns) add(34, `Du hast ${s.pallets} Paletten geworfen und ihn nie getroffen. Wirf erst, wenn er direkt hinter dir ist.`);
  if (s.moveT > 20 && s.runT / s.moveT > .85 && s.chases) add(32, `Du bist ${Math.round(100 * s.runT / s.moveT)} Prozent deiner Laufzeit gerannt. Rennen hinterlässt Spuren.`);
  if (won) {
    if (!s.chases) add(40, 'Er hat dich kein einziges Mal gejagt. Stark geschlichen!');
    else if (!s.fails && s.checks) add(24, 'Kein einziger Fehlversuch. Sauber gearbeitet!');
    add(1, `Entkommen nach ${fmt(s.end - s.t0)}. Bleib beim nächsten Mal so ruhig.`);
  } else {
    if (endgame) add(50, 'Die Tore waren schon offen. Such dir den Weg dorthin, bevor du die letzte Aufgabe beendest.');
    const left = NEED - taskPoints();
    if (left > 0) add(5, MODE === 'team' ? `Euch ${left === 1 ? 'fehlte noch ein Punkt' : 'fehlten noch ' + left + ' Punkte'}. Die Duo-Aufgabe zählt doppelt.` : `Dir ${left === 1 ? 'fehlte noch eine Aufgabe' : 'fehlten noch ' + left + ' Aufgaben'}. Angefangenes behält seinen Fortschritt.`);
  }
  return c.sort((a, b) => b[0] - a[0])[0][1];
}
function killerTip(kills, esc) {
  const c = [], add = (w, txt) => c.push([w, txt]);
  if (K.lost) add(70 + K.lost, times(K.lost, 'Ein Opfer kam', 'Opfer kamen') + ' beim Tragen frei. Such dir den Haken aus, bevor du aufhebst.');
  if (stats.stuns) add(40 + 10 * stats.stuns, times(stats.stuns, 'Eine Palette hat', 'Paletten haben') + ' dich betäubt. Lauf außen herum oder zerbrich sie.');
  if (K.whiffs > K.hits) add(45 + K.whiffs, `${K.whiffs} von ${K.whiffs + K.hits} Angriffen gingen daneben. Schlag erst zu, wenn du ganz nah bist.`);
  if (!K.chases && !K.hits && !K.hooksN && !K.lost) add(90, 'Du hast niemanden aufgespürt. Folge Spuren und Lärm am Bildrand.');
  if (esc && !K.kicks) add(35, `${esc === 1 ? 'Einer ist' : esc + ' sind'} entkommen und du hast keine Aufgabe getreten. Ein Tritt kostet sie Fortschritt.`);
  add(1, kills >= SV.length ? 'Niemand ist entkommen. Probier die Jagd auf einer größeren Karte.' : `${K.hits} Treffer, ${K.hooksN} Mal am Haken. Bleib nach einem Treffer dran, dann fällt das Opfer.`);
  return c.sort((a, b) => b[0] - a[0])[0][1];
}
function fillReport(tiles, rows, tip) {
  $('#tiles').innerHTML = tiles.map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join('');
  $('#sgrid').innerHTML = rows.map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('');
  $('#tip').textContent = tip;
}
function showReport(won, tries) {
  const s = stats, team = MODE === 'team', done = tasks.filter(t => t.done).length;
  fillReport([
    team ? ['Punkte im Team', Math.min(taskPoints(), NEED) + '/' + NEED] : ['Aufgaben', done + '/' + tasks.length],
    ['Jagden überstanden', Math.min(s.chasesWon, s.chases) + '/' + s.chases],
    team ? ['Teamhilfe', s.heals + s.rescues] : ['Fluchten insgesamt', save.wins],
  ], [['Jagdzeit', fmt(s.chase)], ['Treffer kassiert', s.hits], ['Paletten', s.pallets], ['Betäubt', s.stuns], ['Fenster', s.vaults], ['Skill-Checks', s.checks + '/' + tries],
    ...(team ? [['Geheilt', s.heals], ['Gerettet', s.rescues]] : [])], survTip(won));
}
function showKillerReport(kills, esc) {
  fillReport([['Geopfert', kills + '/' + SV.length], ['Treffer', K.hits], ['Am Haken', K.hooksN]],
    [['Entkommen', esc], ['Jagden', K.chases], ['Jagdzeit', fmt(stats.chase)], ['Daneben', K.whiffs], ['Paletten zerbrochen', K.breaks], ['Betäubt', stats.stuns]], killerTip(kills, esc));
}
