# Auftrag (freigegebener Prompt)

Abweichungen, freigegeben am 23.12.2026: S&P 500 statt NYSE für AD-Linie, neue Hochs/Tiefs und McClellan; McClellan auf die Aktienzahl normiert; Investors Intelligence ohne Daten.

````text
Erstelle ein neues Dashboard „Markttechnik & Kostolany-Ei USA“ (Deutsch, für Handy und Desktop).

GRUNDLAGE
- Nutze Daten und Regeln meines Dashboards „Kostolany-Marktbeobachter USA“ (kurz: MB):
  https://claude.ai/artifact/S3wNSz3rmwWrCgVGv1xuD9
- Lies es zuerst. Verändere weder das MB noch seine Google Sheets.
- Lege zusätzliche Kurse in einem neuen Sheet „Kostolany-Technik“ an.
- Technischer Rahmen: John J. Murphy, „Technische Analyse der Finanzmärkte“.

ABLAUF IN ZWEI STUFEN
Stufe 1 – Datenprüfung (nur das neue Sheet darf dafür schon entstehen):
- Teste jede Quelle mit einem echten Abruf.
- Zeige eine Tabelle: Indikator | verfügbar / Ersatz / fehlt | Quelle | Historie | automatisch oder manuell.
- Nenne nötige Abweichungen von den Regeln und welche Ei-Phasen beurteilbar sind.
- Fehlen AD-Linie, neue Hochs/Tiefs und der Anteil über der 200-Tage-Linie alle drei, sage klar, ob sich der Bau trotzdem lohnt.
- STOPP: Baue erst nach meiner Freigabe.
Stufe 2 – Bau, Prüfung und wöchentliche Aktualisierung.

DATENREGELN
- Erfinde oder schätze keine Werte. Fehlendes heißt „keine Daten“ und wird nicht gewertet.
- Rechne nur mit Schlusskursen abgeschlossener Handelstage, Wochenindikatoren nur mit abgeschlossenen Wochen. Auch Hochs und Tiefs gelten auf Schlusskursbasis.
- 20 Tage = 20 Handelstage, 3 Monate = 63 Handelstage.
- Zeige je Wert Quelle und Stand. „Veraltet“ ab (Kalendertage): Kurse 5, Wochenwerte 10, Monatswerte 40. Ab dem Doppelten nicht mehr werten.
- Für alle Bestandteile der MB-Faktoren gelten stattdessen die Fristen des MB.
- Datenbasis: AD-Linie, neue Hochs/Tiefs und McClellan für die NYSE; Anteil über der 200-Tage-Linie für den S&P 500; Put/Call-Ratio der Cboe für Einzelaktien, sonst gesamt. Mische keine Reihen und nenne Abweichungen.
- Ein Perzentil oder 52-Wochen-Hoch braucht mindestens 200 Tageswerte, sonst „keine Daten“.
- Kennzeichne Ersatzindikatoren und die Herkunft jeder Regel: „Murphy“, „MB“ oder „eigene Faustregel“.

WERTUNGSREGELN (−2 ungünstig bis +2 günstig, sonst 0; die jeweils strengste erfüllte Stufe gilt)

1. Marktbreite
- AD-Linie: Index und AD-Linie mit 52-Wochen-Hoch in den letzten 20 Tagen → +2; nur Index → −2; sonst AD-Linie über ihrem 50-Tage-Schnitt → +1, darunter → −1
- Neue Hochs minus Tiefs (10-Tage-Schnitt, Anteil der gehandelten Aktien): ≥ +1 % → +1; ≥ +5 % → +2; ≤ −1 % → −1; ≤ −5 % → −2
- Aktien über der 200-Tage-Linie: ≥ 60 % → +1; ≥ 75 % → +2; ≤ 40 % → −1; ≤ 25 % → −2
  Ersatz, 11 Sektor-ETFs: ≥ 8 → +1; ≥ 10 → +2; ≤ 4 → −1; ≤ 2 → −2
- McClellan-Oszillator: über 0 bis +100 → +1; unter 0 bis −100 → −1; außerhalb ±100 → 0 mit Hinweis „überkauft“ bzw. „überverkauft“
- RSP/SPY über 3 Monate: ≥ +3 % → +1; ≤ −3 % → −1; ≤ −6 % → −2

2. Indexvergleich (S&P 500, Nasdaq, Russell 2000, Dow Industrials, Dow Transports oder passende ETFs)
- Indizes über der 200-Tage-Linie: 5 → +2; 4 → +1; 3 → 0; 2 → −1; 0–1 → −2
- Indizes mit positiver 3-Monats-Rendite: 5 → +1; 1–2 → −1; 0 → −2
- Nasdaq/S&P über 3 Monate: ≥ +3 % → +1; ≤ −3 % → −1
- Russell/S&P über 3 Monate: ≥ +3 % → +1; ≤ −3 % → −1; ≤ −6 % → −2
- Dow-Theorie, letzte 60 Tage: Industrials und Transports beide mit 52-Wochen-Tief → −2; beide mit 52-Wochen-Hoch → +1; nur einer mit Hoch → −1

3. Stimmung (konträr)
- AAII Bullen minus Bären: ≤ −10 → +1; ≤ −20 → +2; ≥ +10 → −1; ≥ +20 → −2
- Fear & Greed: ≤ 44 → +1; ≤ 24 → +2; ≥ 56 → −1; ≥ 75 → −2
- VIX: ≥ 22 → +1; ≥ 30 → +2; ≤ 16 → −1; ≤ 13 → −2
- BofA-Kassenquote: ≥ 5,0 % → +1; ≥ 6,0 % → +2; ≤ 4,0 % → −1; ≤ 3,5 % → −2
- Put/Call-Ratio (10-Tage-Schnitt, Perzentil über 12 Monate): ≥ 75 → +1; ≥ 90 → +2; ≤ 25 → −1; ≤ 10 → −2
- Investors Intelligence, Bullen: unter 35 % → +1; über 55 % → −1
- Hinweis auf der Seite: Der MB-Faktor „Psychologie“ misst die Kaufbereitschaft und hat deshalb das umgekehrte Vorzeichen.

4. Intermarket
- 10-jährige US-Rendite über 3 Monate: ≤ −0,5 Pp. → +1; ≤ −1,0 → +2; ≥ +0,5 → −1; ≥ +1,0 → −2
- HYG/IEF über 3 Monate: ≥ +1 % → +1; ≥ +3 % → +2; ≤ −1 % → −1; ≤ −3 % → −2
- Rohstoffindex oder -ETF über 3 Monate: ≤ −10 % → +1; ≥ +10 % → −1; ≥ +20 % → −2
- USD/JPY über 3 Monate: ≤ −3 % → −1; ≤ −7 % → −2
- Nur anzeigen: US-Dollar und die 63-Tage-Korrelation der Tagesrenditen von SPY und IEF.

5. Trend und Momentum (S&P 500)
- 200-Tage-Linie, Richtung gegenüber vor 20 Tagen: Kurs darüber und Linie steigt → +2; darüber und fällt → +1; darunter und steigt → −1; darunter und fällt → −2
- 50-Tage-Linie über der 200-Tage-Linie → +1, darunter → −1
- Abstand zum 52-Wochen-Hoch: < 5 % → +1; ≥ 10 % → −1; ≥ 20 % → −2
- 3-Monats-Rendite: ≥ +5 % → +1; ≤ −5 % → −1; ≤ −10 % → −2
- MACD (Woche, 12/26/9): über Signal- und Nulllinie → +1; unter beiden → −1
- RSI (Woche, 14): ≤ 30 → +1; ≥ 70 → −1

EINORDNUNG
- Je Bereich: ungewichteter Mittelwert, Ampel, Zahl der verfügbaren Indikatoren und ein Satz „Was heißt das?“.
- Ab +0,4 günstig, bis −0,4 ungünstig, dazwischen neutral.
- Weniger als die Hälfte der Indikatoren verfügbar: „Aussage unsicher“.
- Nenne Widersprüche zwischen den Bereichen ausdrücklich.
- Alle Einordnungstexte entstehen aus den aktuellen Werten, kein fest geschriebenes Fazit.

EI DES KOSTOLANY
Zeichne ein interaktives Ei: links aufwärts A1 → A2 → A3 zum Hoch X, rechts abwärts B1 → B2 → B3 zum Tief Y. Handlungen: A1 kaufen, A2 halten, A3 verkaufen, B1 verkaufen, B2 abwarten mit Bargeld, B3 kaufen.

Zuordnung der Rohdaten:
- VIX, AAII, Fear & Greed und BofA-Aktienquote zählen im MB-Faktor Psychologie. Einzige Ausnahme ist das Panik-Signal unten.
- Kassenquote und Margin Debt zählen nur im MB-Faktor Hände.
- RSP/SPY zählt nur in der Breite. Berechne Hände für das Ei ohne RSP/SPY.
- Extrem-Messer, RSI und MACD nur anzeigen, ohne Ei-Punkte. Kostolany lehnte Oszillatoren ab.

Begriffe:
- G = Geld, P = Psychologie, H = Hände, nach MB-Regeln. Prüfbar nur, wenn mindestens die Hälfte des Gewichts Daten hat.
- Anteil = S&P-500-Aktien über der 200-Tage-Linie, nie der Sektor-ETF-Ersatz.
- Abstand = Prozent unter dem 52-Wochen-Hoch.
- Panik-Signal = VIX ≥ 30 und Abstand ≥ 15 %.

A1, max. 6
- 2: 3-Monats-Rendite positiv und (Kurs unter der 200-Tage-Linie oder Abstand ≥ 5 %)
- 1: G ≥ +0,4 | 1: P ≤ −0,4 | 1: H ≥ +0,4
- 1: Anteil in den letzten 20 Tagen von unter auf über 30 % gestiegen

A2, max. 7
- 2: Kurs über steigender 200-Tage-Linie | 1: Abstand < 5 %
- 1: G > 0 | 1: P über −0,4 und unter +0,7
- 1: Index und AD-Linie mit 52-Wochen-Hoch in den letzten 20 Tagen
- 1: Nasdaq und Russell über ihrer 200-Tage-Linie

A3, max. 6
- 2: Kurs über der 200-Tage-Linie und Abstand < 3 %
- 1: G ≤ −0,4 | 1: H ≤ −0,4 | 1: P ≥ +0,7
- 1: mindestens eines davon: Index mit 52-Wochen-Hoch in den letzten 20 Tagen, AD-Linie nicht; Russell > 5 % unter seinem Hoch; RSP/SPY ≤ −3 % in 3 Monaten

B1, max. 6
- Kursblock, höchstens 3: 2 bei Abstand ≥ 3 % und < 10 %; 1 bei Kurs über nicht steigender oder unter noch steigender 200-Tage-Linie; 1 bei negativer 3-Monats-Rendite
- 1: G ≤ −0,4 | 1: H ≤ −0,4
- 1: neue Tiefs über neuen Hochs (10-Tage-Schnitt) und Abstand < 10 %

B2, max. 7
- Kursblock, höchstens 3: 2 bei Kurs unter der 200-Tage-Linie oder Abstand ≥ 10 %; 1 bei Kurs unter fallender 200-Tage-Linie; 1 bei negativer 3-Monats-Rendite. Beim Panik-Signal: 0
- 1: G ≤ −0,4 | 1: P über −1 und ≤ −0,4
- 1: Anteil unter 40 % und niedriger als vor 20 Tagen
- 1: mindestens 3 der 5 Indizes unter ihrer 200-Tage-Linie

B3, max. 6
- Panikblock, höchstens 3: 3 beim Panik-Signal; sonst 1 bei Abstand ≥ 15 % und 1 bei P ≤ −1
- 1: H ≥ +0,4 | 1: Anteil unter 20 % | 1: Put/Call-Ratio im obersten Zehntel der letzten 12 Monate

Auswertung:
- Übereinstimmung = erreichte ÷ prüfbare Punkte. Nenne sie nicht „Wahrscheinlichkeit“ und zeige daneben, wie viele Punkte prüfbar waren.
- UND-Bedingung: nicht erfüllt, sobald ein Teil falsch ist. ODER-Bedingung: erfüllt, sobald ein Teil wahr ist. Entscheiden die vorhandenen Daten nicht, ist sie „nicht prüfbar“.
- Ein Block zählt immer mit seinem vollen Maximum als prüfbar oder, wenn ein nötiger Wert fehlt, gar nicht.
- Weniger als 60 % der Maximalpunkte prüfbar: Phase „nicht beurteilbar“, sie scheidet aus der Rangfolge aus.
- Weniger als 4 beurteilbare Phasen: keine aktuelle Phase anzeigen.
- Zeige die beste und die zweitbeste Phase. Abstand unter 15 Prozentpunkten: „Übergang / unklar“.
- Ein Klick auf eine Phase zeigt erfüllte, nicht erfüllte und nicht prüfbare Bedingungen.

Tageswert und bestätigte Phase:
- „Tageswert“ ist die führende Phase aus den aktuellen Daten.
- „Bestätigte Phase“ kommt nur aus dem Wochenprotokoll und wird im Ei markiert. Weicht der Tageswert ab, zeige ihn als zweite, blasse Markierung.
- Startwert ist die letzte Phase aus dem MB-Protokoll, gekennzeichnet als „übernommen“.
- Eine neue Phase gilt, wenn sie zwei Wochen in Folge mit mindestens 15 Prozentpunkten führt oder vier Wochen in Folge mit kleinerem Vorsprung. Bis dahin: „bisher X, möglicher Wechsel zu Y“.
- Wochen ohne beurteilbare Phase zählen nicht und unterbrechen die Folge nicht.
- Ausnahme: Beim Panik-Signal zeige B3 sofort als „vorläufig“, wenn B3 führt.
- Bei Gleichstand gilt die bisherige Phase, sonst die im Zyklus nächste.
- Überspringt ein Wechsel eine Phase, erlaube ihn, aber markiere ihn als „Sprung – prüfen“.

ABGLEICH MIT DEM MB
- Zeige die Phase beider Dashboards mit Datum nebeneinander.
- Weichen sie ab, nenne die Ursache: andere Daten, andere Regel, Mindestdaten oder noch unbestätigter Wechsel.
- Bei gleichen Daten müssen G, P und H (H einschließlich RSP/SPY) mit dem MB übereinstimmen. Abweichungen über 0,05 sind ein Fehler, den du klärst.

AKTUALISIERUNG
- Kurse laden automatisch, soweit die Quelle es zulässt.
- Richte eine wöchentliche Aufgabe am Samstag ein, die nach der bestehenden MB-Aufgabe läuft. Sie übernimmt die neuen MB-Werte, aktualisiert die übrigen manuellen Werte und schreibt das Protokoll.
- Protokollzeile: Datum, fünf Bereichswerte, G, P, H, Übereinstimmung je Phase, führende Phase, bestätigte Phase, MB-Phase, S&P 500. Alte Zeilen nie ändern, je Woche nur eine Zeile.
- Schlägt ein Abruf fehl, behalte den alten Wert mit altem Datum und melde den Fehler sichtbar.

AUFBAU
1. Fazit in höchstens drei Sätzen: Phase, wichtigster Grund, größter Widerspruch.
2. Ei neben fünf Ampelkarten, darunter der Abgleich mit dem MB.
3. „Was würde die Einschätzung ändern?“: je zwei Auslöser nach oben und unten, berechnet aus den nächstgelegenen Schwellen, mit aktuellem Wert und Abstand.
4. Je Bereich ein aussagekräftiger Chart und eine Tabelle mit Wert, Wertung, Regel, Herkunft, Quelle und Stand.
5. Verlauf der Bereichswerte und Phasen aus dem Protokoll.
6. Aufklappbar: Methode, Grenzen, fehlende Daten.

PRÜFUNG
- Rechne mindestens fünf Werte und die Ei-Punkte unabhängig nach.
- Teste die Ei-Logik mit Beispieldaten: alle sechs Phasen, fehlende Daten, Gleichstand, Phasenwechsel und Panik. Pflichtfall: Bei Panik-Signal mit negativem Geld muss B3 vor B2 liegen.
- Teste Trend- und VIX-Regeln an den Tiefs 2009, 2020 und 2022, soweit Daten vorliegen. Sage klar, welche Regeln ungetestet sind.
- Ändere Schwellen nicht, um Tests besser aussehen zu lassen. Schlage Änderungen vor und begründe sie.
- Nenne zum Schluss kurz, was funktioniert, was fehlt und welche Annahmen du getroffen hast.

Das Dashboard ist eine Entscheidungshilfe, keine Anlageberatung und kein verlässliches Timing-System.
````
