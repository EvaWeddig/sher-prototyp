# SHER – Frauen & Finanzen (Prototyp V2)

SHER begleitet Frauen Schritt für Schritt in die Welt der Finanzen:
Onboarding → persönlicher Lernpfad → passende Sparpläne → Kontoeröffnung beim Partner → Akademie.

Responsive Website und installierbare Web-App (PWA). Reines HTML, CSS, JavaScript und JSON, ohne Build-Schritt.

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Grundgerüst der Seite |
| `style.css` | Design (Farben, Schriften, Layout) |
| `app.js` | Logik und Seiten |
| `data.json` | **Alle Inhalte**: Fragen, Lektionen, Pläne, Kurse, Fotos, Texte |
| `manifest.webmanifest`, `sw.js`, `icon.svg` | Web-App (Installation & Offline) |

## Inhalte ändern

Alle Texte stehen in `data.json`. Ein Wort zwischen Sternchen (z. B. `*erreichen*`) wird in Überschriften kursiv dargestellt.
Fotos tauscht ihr unter `images`: einfach die URL ersetzen oder eigene Bilder in einen Ordner `images/` legen und z. B. `"src": "images/hero.jpg"` eintragen.

## Lokal testen

Die Seite braucht einen kleinen Webserver, z. B. VS Code → Erweiterung „Live Server“ → Rechtsklick auf `index.html` → „Open with Live Server“.

## Online stellen (GitHub Pages)

1. Neues öffentliches Repository auf github.com anlegen.
2. Alle Dateien hochladen („Add file“ → „Upload files“).
3. Settings → Pages → Branch `main`, Ordner `/ (root)` → Save.
4. Nach ca. 1 Minute ist die Seite unter `https://<benutzername>.github.io/<repo-name>/` erreichbar.

Tipp: Nach größeren Änderungen in `sw.js` die Versionsnummer bei `CACHE` erhöhen (z. B. `sher-v2-2`).

## Hinweise

- Prototyp, **keine Anlageberatung**. Alle Inhalte dienen der Finanzbildung.
- Partner, Käufe und Kontoeröffnung sind Demos. Es werden keine Daten übertragen; der Fortschritt liegt nur im Browser (localStorage).
- Fotos von Unsplash (Unsplash-Lizenz): Vital Sinkevich, Christina @ wocintechchat.com, Anna Selle, Andrea Bertozzini.