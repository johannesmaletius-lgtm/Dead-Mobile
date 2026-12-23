# Dead Mobile – Review & Verbesserungsplan (James, 23.12.2026)

**Ziel:** Das vorhandene Stealth-Horror-Spiel behalten, nicht zum Shooter oder bloßen Jump-Scare-Spiel machen. Die Jagd soll wie ein selbst erzählter Horrorfilm wirken: man hört/ahnt etwas, entscheidet bewusst, riskiert einen Fehler und entkommt gerade noch. Spielbar im Browser, Solo ebenso verständlich wie Team und Killer. Dieses Dokument enthält ausschließlich Vorschläge; kein Spielcode geändert.

## Grundlage und Abgrenzung

- Geprüft: `main` bei `38a50cb2e1a08261157395c5007077cc4c2e8c90` (12.12.2026), README, CLAUDE.md, Karten-/Team-Dokumentation und die nachfolgend genannten Skripte. Main enthält bereits PR #2 (Killer-Spielmodus, Endspiel, KI-Schwierigkeit und Feinschliff).
- `claude/practical-archimedes-wxo4hq` und `claude/quirky-mendel-t842ow` sind von main vollständig enthalten. `claude/nifty-bell-4e0epa` hat einen eigenen Commit `900c525` (10.11.2026), main ist gegenüber seinem Abzweig vier Commits weiter. Dieser alte alternative Stand hatte bereits Killer-Spieler (`hkiller.js`), längere Aufgaben, Jungle Gyms und lokalisierte Jagdmusik. Main löst den Killer-Spieler mittlerweile anders (`kplayer.js`). Nicht pauschal mergen; interessante Teile nach Vergleich gezielt übernehmen. Insbesondere Aufgaben-Dauer und Kartenvarianten sind bereits diskutierte Ideen, keine völlig neuen Features.
- Tests: lokale Chromium-Ausführung auf unverändertem main, kein Live-Deployment und kein physischer iPad-/Handy-Test. Spielerschwierigkeit und Spielzeit sind **nicht** durch Blindtest ermittelt.

## Was bereits gut funktioniert

1. **Echte Entscheidungen statt reiner Reaktion:** Sichtkegel, Spuren beim Rennen, leises Schleichen, Umwege, Paletten, Fenster, Spinde und aufmerksamkeitsbasierte KI greifen ineinander. `js/survivor.js`, `js/killer.js` und `js/map.js` (Wegfindung/Sichtlinie) tragen die Kernspannung.
2. **Atmosphäre mit eigenem Gesicht:** Die Taschenlampe lässt Räume nur stückweise sichtbar werden, Wetter (Nebel/Regen), Jagdmusik, Herzschlag und Geräusche erzeugen eine glaubwürdige Bedrohung. Die tatsächliche Solo-Szene im Browser (Klassenzimmer, rote Spuren, warmes Lampenlicht) funktioniert viel besser als eine grelle Horrorgrafik. Der dunkle Stil soll bleiben.
3. **Vier verschiedene Aufgaben plus Duo-Aufgabe:** Aggregat mit kreisförmigem Skill-Check, Sicherung mit bewegtem Ziel, Funkcode mit zwei Folgen und Ventil mit Regelung. Ein Fehlversuch erzeugt Lärm und kann den Killer anlocken; das verbindet Minispiel und Welt. Vgl. `js/tasks.js` / `js/rules.js`.
4. **Technisch ungewöhnlich weit:** Solo, Tutorial, Bots, asymmetrischer Killer-Spielmodus, Online-Räume und Tests ohne Build-System. Host-Autorität, Netzzustände, Zustandswechsel und geteilte Regel-Funktionen sind eine gute Basis (`js/net.js`, `js/sync.js`, `js/rules.js`).

## Reale Prüfung

| Check | Ergebnis |
|---|---|
| Frischer Browser ohne Testmodus, Titel → Spielen | Tutorial Übung 1/10 sichtbar, Erklärung zu WASD/Shift; Halten von D bringt Übung 2. |
| Tutorial überspringen, Solo | Start in Schule, Figur bewegt sich beim Halten von D, Pause und Fortsetzen funktionieren. Der Menü-Knopf in Solo-Pause ist verborgen; für Wechsel zu Team war Neuladen nötig. |
| Team → Mit Bots spielen | Drei Überlebende, sechs benötigte Punkte, Pause → Menü kehrt zum Titel zurück. |
| Titel → Killer | Rolle Killer gegen drei Überlebende, Leertaste führt Angriff mit anschließender Erholung aus. |
| JavaScript-Syntax | Alle JS-Dateien einschließlich Karten und Werkzeuge mit `node --check` geprüft. |
| Automatisierter Repo-Test `tools/regress.js index.html` | Gelaufen: Aufgabe, Jagd/Erwischt-Sequenz, Palette, Spind, Flucht/Endbild, Tutorial. Keine gemeldeten Seitenfehler. Test verwendet feste Zufallswerte, Teleport und testinterne Zustandszugriffe; kein kompletter natürlicher Spieldurchlauf. |
| `tools/mapcheck.js` für alle 3 Kartendateien | Ferienlager/Krankenhaus/Schule in Ordnung. Kleine Team-Schule spielbar, aber nur 5 normale Aufgaben, 5 Haken, 10 Paletten, 6 Fenster; Prüfer meldet erwartete Team-Mengen unterschritten. |

Keine Seiten-Ausnahme beim UI-Smoke. Externe Google-Fontanfragen wurden bewusst blockiert und Fallback-Schriften funktioniert; WebRTC, reales Audio-Hören, Touch, LAN/WAN, komplette Online-Runde und Mehrgeräte-Safari blieben offen. Die fehlenden Tests sind keine nachgewiesenen Fehler. Browser war Chromium bei 1000×600, reale Spielschleife und Tastatureingaben im UI-Smoke, lokal via file://.

## Priorisierte Vorschläge

Aufwand: **S** eng begrenzter Fix, **M** mehrere zusammenhängende Änderungen mit Tests, **L** eigener Entwicklungsabschnitt. Die Abnahmekriterien sind geplante Zielwerte, keine bereits gemessenen Spielergebnisse.

### 1. P0 – Ohne Neuladen von Solo/Tutorial zu anderen Modi (S, Claude + James)

**Befund:** `index.html` hat `#leaveP` und `#endLeave`; `js/lobby.js:gameButtons(on)` blendet sie außerhalb des Teams aus. `js/main.js:againPressed/restartPressed` starten Solo stets erneut. UI-Smoke bestätigt fehlenden Menüweg aus Solo-Pause. Tutorial kann nur übersprungen (und Solo gestartet) werden. Nach einem Tod will ich häufig die andere Rolle spielen, nicht das Spiel neu laden.

**Lösung:** Pause und Endbild in allen Modi mit expliziten beschrifteten Aktionen »Weiter«, »Neu starten«, »Zum Menü«; im Tutorial »Übung verlassen« separat von »Übung überspringen«. Vor dauerndem Verlust eines laufenden Versuchs kurze Bestätigung, keine Bestätigung nach Rundenende. Online unverändert deutlich »Raum verlassen«; Pause darf nicht als echte Pause gelten. James gestaltet klar lesbare, zur Horroroptik passende Knöpfe; Claude vereinheitlicht den zentralen Zustandsreset, ohne Online-Raumaustritt neu zu erfinden.

**Abnahme:** In einem Tab Titel → Tutorial → Titel → Solo → Pause → Titel → Killer → Titel; anschließend Team → Titel → Solo. Jede Rückkehr null alte Aktions-/Inputzustände, richtige Figur, keine sichtbaren Überlagerungen, lokale Einstellungen unverändert. Zwei Tests mit Escape und Pointer.

### 2. P1 – Horror durch Ton und glaubwürdige Warnsignale (M, James Klang-/UX-Konzept, Claude Audio/Engine)

**Befund:** `js/audio.js`, `js/light.js:drawLight/render`, `js/flow.js:updateHeart` und `js/killer.js:updateKiller` bieten already Bedrohungsinfo aus Licht, Musik und Herzschlag. QTE-Fehler sind laut; in der dunklen Szene kann man jedoch nicht mit einem schnellen Blick oder ohne Ton unterscheiden, ob Gefahr nur nah oder wirklich aufmerksam ist. Die Goldpfeile zu Aufgaben wirken ohne Einführung abstrakt.

**Lösung:** Drei abgestufte, aus echter KI abgeleitete Signale: unsicher (leiser kurzer Impuls), untersucht (räumlich hörbares Geräusch + matter Randimpuls), echte Jagd (vorhandene Musik und klarer pulsierender Rand). Ein kurzes visuelles Geräuschsymbol für Fehler, Schritte und wichtige Funkhinweise, nicht die genaue Position durch Wände. Fügt keine Wallhack-Markierung hinzu. Musik beim Verstecken herunterfahren und Restgeräusche bewusst stehen lassen. Ton aus / Reduced Motion als gleichwertig spielbare Option.

**Abnahme:** Fünf vorgegebenen Annäherungs-/Sicht-/Lärmzuständen mit und ohne Ton folgen jeweils dieselben erkennbaren Warnstufen; kein Signal verrät unbekannte Killerposition; niemand bekommt Jagdmusik nur wegen der Jagd auf einen anderen Spieler. Für Reduced Motion weder Strobo noch unnötiger starker Shake. Claude stellt testbare Zustands-/Audio-Events bereit, James arbeitet auf Basis realer Screenshots.

### 3. P1 – Abwechslung durch Rätsel unter Druck, nicht längere Balken (M, Claude + James)

**Befund:** `js/tasks.js:newQTE/updateQTE/qteDown/qteArrow` hat tatsächlich vier verschiedene Mechanismen; Aggregate laufen 14 s bei ununterbrochener Arbeit, Ventilfortschritt 6 s im Zielbereich (`CFG.genTime/valveTime`), Funkfolge 3+4 Eingaben. `gameplay` entsteht aus der Unterbrechung durch den Killer; bloßes Verdoppeln der Zeiten (ein Ansatz im alten Claude-Zweig) riskiert Wartezeit. Main benötigt im Solo alle fünf Aufgaben, im Team 6 von 9 beziehungsweise 5 von 7 Punkten. Die Aufgabe soll taktische Wahl sein.

**Lösung:** Ein neuer 2-phasiger Aufgabe-Typ als Prototyp: Sicherungstafel mit zwei gleichzeitig eingeschalteten Stromkreisen, Reihenfolge über Raumhinweis erkennbar, anschließend kurzer Skill-Check zum Aktivieren. Alternativ eine Funksuche: zwei verschiedene Empfangsorte, beim Zurückkehren sofort korrekte Frequenz zuordnen. Zwischenergebnis bleibt, Fehlversuch setzt nicht alles zurück; bestehendes Lärmrisiko bleibt. James gestaltet Geräte als echte interaktive Objekte (nicht übergroße abstrakte Dialogfenster), Claude kapselt Typ und synchronisierbare Zustände. Für einen ersten Sprint nur EINEN Typ einbauen, keine Minispiel-Flut.

**Abnahme:** Neue Aufgabe in Solo/Team mit Pause/Abbruch/Fortsetzung und Bots/Online-Sync testbar; fehlerhafte Lösung gibt aussagekräftiges Feedback und erzeugt erwarteten Lärm; niemals Softlock. Blindtest: 4/5 Personen verstehen die Regel innerhalb 20 s; typische Bearbeitung 15–35 s, nicht mehrere Minuten. Zwei Spieler dürfen nicht widersprüchlich denselben Fortschritt setzen.

### 4. P1 – Eigene KI-Persönlichkeiten und faire Bedrohungssteigerung (M, Claude)

**Befund:** `js/core.js:DIFFS` skaliert auf Leicht/Normal/Schwer primär Tempo (0,92/1/1,06), Aufmerksamkeit (0,7/1/1,35) und Sicht (0,88/1/1,12). `js/killer.js` enthält bereits Patrouille, Jagd/Suche, Spuren und Zielwechsel; `js/bots.js` plant Rettung, Duo-Aufgabe, Flucht. Ein Anfänger kann nach zwei Treffern sofort ausgeschieden sein. Härter durch Tempo allein ist für Anfänger schwer nachvollziehbar.

**Lösung:** In einer separaten „Killer-Persönlichkeit“-Option Verhaltensprofile mit korrespondierender visueller Silhouette statt permanent steigender Werte: Wächter patrouilliert relevante Räume, Lauscher reagiert etwas stärker auf Aufgabenfehler, Verfolger hält länger Sichtkontakt, verliert aber leichter den stillen Spieler. Immer nur ein Profil pro Runde; allen Profilen dieselben Grundregeln. Anfänger-KI mit stärkerer Wahrnehmungsreaktionszeit und einer kurzen Schonzeit nach Spawn, nicht durch Wände sehen. Bereits vorhandene Anti-Camp-Mechanik nicht ersetzen. James entwirft erkennbare Varianten des gleichen Originals, keine kopierten bekannten Horrorfiguren.

**Abnahme:** 30 reproduzierbare Bot-Durchläufe je Profil und Karte mit dokumentierter Spawn-Variation (Bots sind kein Ersatz für Menschen); Median Jagdzeit, Fluchten, Anteil sofortiger Treffer und Haken-Campzeit protokollieren. Mit mindestens fünf neuen Spielern: erste 60 s bieten Gelegenheit für eine selbständige Entscheidung; Tod durch sicht-/hörbaren Grund erklärbar. Falls Profile deutlich unterschiedlich stark sind, Werte kalibrieren statt willkürlich nach HP zu drehen.

### 5. P1 – Karten lesbarer machen, ohne alles aufzuhellen (M, James + Claude)

**Befund:** `js/tiles.js` / `js/render.js` zeichnen prozedural Räume und Möbel, `js/figures.js` Figuren, `js/light.js` Sichtmaske und Wetter. Im ersten Klassenzimmer-Screenshot waren Fenster und Pfeile nur punktuell erkennbar, vor allem auf dunklem Hintergrund. Drei atmosphärisch verschiedene Schauplätze sind vorhanden. `mapcheck` weist auf knappere Obstakeldichte der kleinen Schule hin; das ist absichtlich „klein“, sollte aber als schnelles/Solo-nahes Team-Format kenntlich sein.

**Lösung:** Bildgenerierte kleine, stilgleiche Wand-/Boden- und Requisiten-Texturen pro Map (Klassenzimmer Kreide/Schulpläne, Krankenhaus kaltes Fliesenlicht, Ferienlager verwittertes Holz); vorgerenderte Tiles mit Canvas, KEIN riesiger neuer statischer Hintergrund, keine veränderten Kollisionen. Kritische Spielelemente mit konstantem Kontrast und eigener Form codieren: Fenster helle Doppelkontur, Palette schräge Holzleisten, Spind vertikaler Griff; Reparatur beim Nahbereich zusätzlich klarer Aktionsname. Sichtkegel und Dunkelheit bleiben. James liefert 3 Mockups plus optimierte Texturen aus realer Spielansicht. Claude bindet als optionalen Satz in Tiles ein und misst FPS.

**Abnahme:** Test-Screenshotvergleich in gleichen Spawn-/Sichtbedingungen; 4/5 Testpersonen erkennen Fenster, Palette und Spind ohne Tooltip. Kein Vorher/Nachher-Unterschied bei Kollision/Navigation, keine neuen fehlenden Assets. Ziel 60 FPS auf Laptop, stabile 30 FPS auf älterem Mobilgerät bei vielen Partikeln; Messung bei DPR 1/2, bei Bedarf Texturgröße und Effektbudget begrenzen. Desktop und Mobilbrowser getrennt prüfen.

### 6. P2 – Wiederholbarkeit mit handgemachten Rundenvarianten (L, Claude + James)

**Befund:** `js/state.js:startGame` nutzt `useMap('schule')`, Solo variiert Startposition zufällig aus `SPAWNS`; Aufgabenlayout kommt aus statischen Kartendefinitionen. Team hat Ferienlager und Krankenhaus (je 9 Punkte, nötig 6) und kleine Schule (7/5). Nach wenigen Runden kennt man Wege/Aufgaben und ideale Schleifen.

**Lösung:** Nicht sofort prozedurale Karten bauen. Je vorhandener Map 3 geprüfte Szenarien: Stromausfall (Beleuchtung reduziert, Hinweise gut sichtbar), Sturm (hörbare Wetterfenster dämpfen Schrittgeräusche, kein KI-Cheat), Sabotage (andere Auswahl/Position aktiver Aufgaben). Vorab Regelkarte mit Ziel und Schwierigkeit. Seed-basierte Auswahl erlauben, Runde wiederholbar; Variante immer host-seitig synchronisieren. Solo später zwei größere Maps mit ausgewogenem Bedarf statt Team-Modus blind zu kopieren. James gestaltet Karten-/Variantenkarten und stimmige Farb-/Wetterprofile.

**Abnahme:** 3×3 Kombinationen mit festem Seed durch mapcheck und Wegfinder prüfen: jeder Survivor-Spawn zu allen benötigten Aufgaben und mindestens einem Tor erreichbar; keine neuen Einbahn-Softlocks; Team-Duo und Haken erreichbar. Gegenüberstellung von 10 Runden pro Variante (Zeit, Flucht, genutzte Paletten). Spieler soll Varianten bereits bei Start unterscheiden können.

### 7. P2 – Fortschritt ohne Grind, sinnvolles Rundenfeedback (M, James + Claude)

**Befund:** `js/state.js` speichert lokal; `js/flow.js:showEnd` wertet u.a. erfolgreiche Checks, Stuns, gewonnene Chases, Zeit in Chase und Escape als Grade aus. Gute Grundlage, aber die Bewertung sagt wenig darüber, was konkrete Verbesserung gewesen wäre. Diese Endkarte ist im Solo schwer verlassbar (P0).

**Lösung:** Rundenbericht mit drei verständlichen Werten (Aufgaben, Überleben/Flucht, Teamhilfe), einem konkreten Tipp basierend auf Ereignissen, zum Beispiel „2 Fehlversuche haben Lärm ausgelöst; Funksignal erst ganz ansehen“. Optionale lokale Herausforderungen: eine Flucht ohne Haken, Team retten, Funkfolge beim ersten Versuch; keine künstliche Spielstärke, keine Pay-to-win-/Daily-FOMO-Mechanik. Visuelle Abzeichen und alternative Kleidung ohne Spielvorteil. Ereignisse nur lokal und anonym (keine externen Analytics).

**Abnahme:** Jede Auswertung aus tatsächlichem Ereignis ableitbar, Survivor und Killer separat, kein falsches „Du hast wen gerettet“, kein Vorteil für Wiederholungsfarm; Einstellungen und Freischaltungen bleiben nach Reload, altes Save bleibt gültig. Endbild bei Tastatur/Touch vollständig nutzbar.

### 8. P1 – Regressionssicherheit und Offline-/Online-Robustheit (M, Claude)

**Befund:** Es gibt schon gute Scripts (`tools/regress.js/teamtest.js/killertest.js/nettest.js/botsim.js/mapcheck.js`), aber klassische globale JS-Skripte mit wichtiger Ladereihenfolge und kein Build. `js/net.js` lädt PeerJS erst bei Bedarf über zwei CDNs; `index.html` hängt für spezielle Fonts an Google. `js/main.js:installAppMeta` erzeugt Web-App-Metadaten, aber nirgends ist ein Service Worker eingebunden. README verspricht Offline-Bots ohne Installation, nicht Offline-WebRTC. Host-Ausfall ist als Grenze dokumentiert.

**Lösung:** Vor neuen Features schlanken verbindlichen Testlauf dokumentieren: Syntax + Karten + Tests für Solo/team/killer/net/local. Ergänze einen UI-Smoke ohne #test, der keine Teleports nutzt und den Moduswechsel testet. CDN-Ausfall für Solo bewusst simulieren; Google-Fonts lokal hosten mit Lizenz oder Systemfallback bewusst gestalten. Online-Fehlertext (Host weg, Verbindungsfehler, Netzwerk blockiert) mit Rückkehr/Neuversuch, keine riskante Host-Migration im nächsten Sprint. Erst später optionale echte installierbare Offline-Web-App mit sauberer Asset-Cache-Invalidierung.

**Abnahme:** Testmatrix runbook grün, keine fehlenden lokalen Assets oder JS-Ausnahmen; Offline-Solo funktioniert bei blockierten externen Requests. Ein verlorener Client wird nachvollziehbar Bot, Host-Ende ergibt klare Nachricht; Nettest lokal und ein manueller WebRTC-Test zwischen zwei echten Geräten separat. Desktop-Safari / iOS-Homescreen erst nach realem Gerätecheck als unterstützt markieren. Keine Geheimnisse, Tokens oder persönlichen Namen im öffentlichen Repo.

## Empfohlene Reihenfolge

1. **Jetzt (ein kurzer Sprint):** P0 Menü, P1 Testbasis und Paket 2 Warnsignale als Minimalversion. James parallel 1–2 echte Spielscreens und einen Bildvergleich für Lesbarkeit, Claude Tests/UX-Zustände.
2. **Danach:** ein neuer Aufgaben-Prototyp (P1), drei ausgewogene KI-Profile zunächst als Konfig + Test, Kartenoptik abschließen. Erst nach kurzem Blindtest die Schwierigkeit ändern.
3. **Wenn die Kernrunde trägt:** Varianten/Seeds, Fortschrittsanzeige und zusätzliche Solo-Orte.

Nicht alles gleichzeitig bauen. Keine Asset- oder Engine-Neustrukturierung bevor feststeht, dass der neue Loop Spaß macht. Ein erfolgreicher Meilenstein ist eine kurze, eigenständig verständliche Runde mit *mindestens* einer bewussten riskanten Entscheidung, nachvollziehbarer Bedrohung und einem einfachen Neustart/Moduswechsel. Gute Horrorqualität heißt, dass Leute nach ihrer ersten Niederlage freiwillig noch einmal spielen wollen.

**Handoff:** James übernimmt Design-Audits, Originalgrafiken/Texturen, Icons, visuelle Hinweise, UX-Entwürfe und konkrete Abnahmeszenarien. Claude übernimmt Gameplay, Regeln, KI, Wegefindung, Synchronisation, Tests und Integration. Beide arbeiten auf getrennten Branches, prüfen die aktuelle main-Basis vor jeder Integration; dieser Review ist keine Freigabe zur Produktion.
