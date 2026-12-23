# kosto-murphy

Dashboard „Markttechnik & Kostolany-Ei USA“: Marktbreite, Indexvergleich, Stimmung, Intermarket und Trend mit fester Punktewertung, dazu das Ei des Kostolany.

**Ansehen:** `index.html` herunterladen und im Browser öffnen. Die Datei enthält alle Daten und braucht keine Internetverbindung.

| Datei | Inhalt |
|---|---|
| `index.html` | fertige Seite (wird erzeugt, nicht von Hand ändern) |
| `src/regeln.mjs` | Schwellen, Ei-Punkte, Bestätigung der Phase |
| `src/berechnen.mjs` | Indikatoren und Texte |
| `src/mb.mjs` | führt die Regeln des Marktbeobachters unverändert aus |
| `src/vorlage.html` | Gestaltung |
| `daten/` | Rohdaten, Ergebnis, Wochenprotokoll |
| `AUFGABE.md` | Ablauf der wöchentlichen Aktualisierung |
| `PROMPT.md` | Auftrag |

```
npm ci
node scripts/aktualisieren.mjs              # Daten holen und Seite bauen
node scripts/test.mjs                       # Logiktests
python3 scripts/nachrechnen.py              # unabhängige Kontrolle
node scripts/historie.mjs                   # Tiefs 2009, 2020, 2022
```

Entscheidungshilfe, keine Anlageberatung und kein verlässliches Timing-System.
