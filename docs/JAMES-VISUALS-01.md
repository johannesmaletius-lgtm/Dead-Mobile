# Dead Mobile – James Visuals 01

Basis: main `38a50cb2e1a08261157395c5007077cc4c2e8c90`. Keine Änderung an Engine-Regeln, KI, Netzwerk, Kartenlayout, Sichtmaske, Lampen, Spielzuständen oder Eingaberegeln.

![Vorher/nachher: Original und James, drei tatsächliche Spielszenen](visuals/dead-mobile-visuals-before-after.webp)

## Neu
- Originaler 6-Material-Atlas `assets/visuals/floor-atlas.webp`, 768×512, 25.650 Bytes: Schulparkett, Krankenhaus-Fliesen, Hüttenholz, Linoleum, Beton, Waldboden. Bildgenerierung, als WebP optimiert. Je 256×256 Feld, 2×2 Weltkacheln pro Material, Kanten 2px ausgespart. In `js/render.js` auf der ohnehin vorberechneten Bodenfläche mit 32 % Deckkraft; _danach_ Original-Wandschatten, Raumdekoration, Papiere/Flecken und unveränderte dynamische Sichtmaske. Kein pro Frame geladenes Material.
- `js/tiles.js`: Fenster erhalten eine dezente Doppelkontur, aufgestellte und abgelegte Paletten hellere Kanten, geschlossene Spinde deutlicheren Griff und Rand. Bestehende geometrische Positionen und Zustandszeichnungen bleiben erhalten, keine neuen Leucht-/Wallhack-Elemente. Zerstörte Paletten unverändert.
- `js/hud.js`: kurze deutsche Beschriftung der vorhandenen kontextabhängigen Aktion, nur bei verfügbarem Aktionsknopf außerhalb eines QTE. Nicht als neue Mechanik, nur Erklärung; im Team oder Solo.
- Bild fehlt oder falsche Größe → ursprünglicher prozeduraler Boden bleibt vollständig nutzbar. Keine CDN-Abhängigkeit, file:// getestet.

## Prüfung und Grenzen
Lokales Chromium, echter Start ohne #test, Desktop 1000×600: Tutorial durch Eingabe zur zweiten Übung, Solo-Bewegung/Pause/Weiter, Team mit Bots/Ferienlager, Killermodus/Angriff. Simulierte Touch-Eingabe 844×390 mit DPR 2, Tutorial-Figur bewegte sich von (27,5/12,5) zu (31,56/12,5). Keine Seitenfehler, keine fehlgeschlagenen lokalen Requests. Google-Fonts bewusst blockiert.

Zusätzlicher kontrollierter visueller Vergleich via #test (gleicher Seed/Teleport an bestehenden Spind/identische Blickrichtung), jeweils vorher/nachher in Schule, Krankenhaus, Ferienlager. Spielzustand, Aufgaben-/Fenster-/Paletten-/Spind-Anzahl, verlangte Punkte, Position und Aktion (hide) sind identisch; Assets geladen. Die beigefügte Vorschau enthält tatsächliche Screenshots, keine Mockups. Alle geänderten JS-Dateien Syntax OK. Keine Messung physischer iPad-/Handy-Geräte, FPS-Benchmarks, kompletter Stealth-Durchlauf oder Online-WebRTC in diesem Paket.

## Claude-Handoff
Dieser Branch enthält nur Render/Asset/HUD. Bei gleichzeitig geänderten Renderdateien auf die kleinen gezielten Patches beschränken (Materialatlas-Loader + `materialTexture` im bisherigen Boden-Loop, Kontur-/Griffzeichnen, Labels im vorhandenen HUD-Bereich). Keine Regeln oder Zustände zurückportieren. Für die spätere mehrstufige Gefahr-Warnung zuerst gemeinsame echte KI-Events definieren; noch nicht integriert, damit keine inkorrekten Warnungen oder Konflikte mit Engine-Arbeit entstehen.
