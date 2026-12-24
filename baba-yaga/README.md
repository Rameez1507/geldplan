# БАБА-ЯГА

VR-Horrorspiel für die Meta Quest 2 (und den Bildschirm), läuft als Webseite im Browser. Kein Installieren, kein Build-Schritt.

**Auf der Quest:** Seite im Meta-Browser öffnen, warten bis geladen ist (rund 23 MB), „In VR betreten“.

## Lokal starten
```
cd baba-yaga && python3 -m http.server 8000
```
VR braucht HTTPS oder `localhost`.

## Aufbau
| Pfad | Inhalt |
|---|---|
| `src/main.js` | Start, Menü, Spielschleife |
| `src/story.js` | Gegenstände, Rätsel, Kapitel, Spielstand |
| `src/yaga.js` | Baba Jaga: Sehen, Hören, Suchen, Jagen |
| `src/nav.js` | Wände, Böden, Wegfindung, Schallwege |
| `src/grab.js` | Dinge greifen, tragen, werfen, zerbrechen; Türen von Hand ziehen; Laternen |
| `src/parts.js` | jedes Teil im Haus einzeln anfassen; Schränke, Schubladen, Truhen, Vorhänge, Fenster (Liste: `data/parts.json` aus `tools/parts.py`) |
| `src/dread.js` | Angst, Glöckchenschnüre, wandernde Puppe, Stromausfall, Schrift an der Wand |
| `src/missions.js` | fünf Nebenaufgaben |
| `src/rustic.js` | Brettertüren, Balken, Leisten, Flecken, Ahnenbilder, Zifferblätter |
| `src/gore.js` | Gesicht, Augen und Blut der Baba Jaga |
| `src/scares.js` | Schreckmomente, Ratten, Insekten |
| `src/forest.js` | Finale im Wald, Enden |
| `src/player.js` | Bewegung, Hände, Verstecke, Taschenlampe, VR-Eingabe |
| `src/gfx.js`, `src/world.js` | Materialien, Licht, Türen, Sichtbarkeit |
| `src/text.js` | alle Texte |
| `tools/` | Python-Skripte, die Haus, Licht, Modelle und Töne erzeugt haben (Blender `bpy`) |

Der Grundriss steht in `tools/layout.py`. Wer ihn ändert, muss das Licht neu backen: `build_level.py <arbeitsordner> geo`, dann `bake moon|lamp|fire 40`, dann `pack`, danach `finish.py`.

## Rechte
Modelle, Geräusche und Stimmen Dritter stehen mit Urheber und Lizenz in `data/credits.json` und im Spiel unter „Mitwirkende“. Das Dorf, die Figuren und die Lieder stammen aus russischen Volksmärchen.

## Quest-App (APK)
Die App ist ein mit `@meta-quest/bubblewrap-cli` verpackter Start dieser Seite (Paket `io.github.rameez1507.babayaga`, Modus `immersive`). Spielupdates kommen über die Webseite, eine neue APK ist dafür nicht nötig. Horizon OS startet sie nur, wenn `https://rameez1507.github.io/.well-known/assetlinks.json` den Fingerabdruck des Signaturschlüssels nennt. Der Schlüssel gehört nicht ins Repository.
