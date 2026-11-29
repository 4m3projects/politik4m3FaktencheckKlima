# Veröffentlichung über GitHub Pages

1. Pull Request prüfen und nach `main` zusammenführen.
2. Repository Settings → Pages → Build and deployment → Source: **GitHub Actions** wählen.
3. Unter Actions den Workflow **Klima-Faktencheck Webseite** starten oder den nächsten Push auf `main` abwarten.
4. Die Adresse ist voraussichtlich https://4m3projects.github.io/politik4m3FaktencheckKlima/ .
5. Erst nach erfolgreichem Test und vorhandenen geprüften Videos die Hauptseite verlinken (erledigt am 20.11.2026: Menü am Seitentitel auf allen drei Seiten).

Bei null Videos bleibt `daten/index.json` leer. Ein späterer Import muss den Index sowie die zugehörigen strukturierten Daten und Berichte erzeugen. Keine unverifizierten Video-Datensätze veröffentlichen.

## Seitenaufbau, Ladezeit und Bedienung (29.11.2026)

Erstellt von: Claude, auf Auftrag von Jens, übernommen von der Hauptseite (politik4m3Facktencheck, dort seit 28.11.2026; Einzelheiten in deren docs/WEBSEITE.md).

- **Aufbau**: `node scripts/build-index.js` (Videoliste, im Workflow mit Commit), danach `node scripts/build-site.js <Zielordner>`. Das Skript kopiert alle Seitendateien aus `site/` außer Tests, hängt an jede lokale Skript- und Stildatei in `index.html` `?v=<Commit>` und bricht ab, wenn eine eingebundene Datei fehlt oder ein Skript nirgends eingebunden ist. Lokale Vorschau: Zielordner über einen lokalen Webserver öffnen, z. B. `python -m http.server`.
- **Übersichtsdaten** (`daten/uebersicht.json`): Startseite, Methodik, Rangliste und Themenseiten laden eine kompakte Datei statt aller Aussagedateien. `site/build-site-test.js` prüft, dass Faktenindex, Ampel und Reihenfolge daraus exakt gleich sind; `site/portal-browser-test.js` vergleicht die gezeichneten Seiten mit und ohne Übersichtsdaten. Beide Tests sind bytegleich mit dem Hauptprojekt.
- **Aussagekarten**: „Fundstellen, Quellen und Prüfgrundlage“ wird erst beim Öffnen erzeugt; Suche und Direktlinks funktionieren weiter.
- **Bedienung**: Fokus auf die Hauptüberschrift nach Seitenwechsel, einzeilige wischbare Navigation unter 720 px, Knopf „Link teilen“ mit Einstiegsseiten `video/<ID>/` (Titel, Beschreibung, Open-Graph-Angaben, Weiterleitung ohne Skript, kein Bild von YouTube).
- Die Datei `index.html` im Hauptverzeichnis wird nicht veröffentlicht; die Webseite ist `site/index.html`.
