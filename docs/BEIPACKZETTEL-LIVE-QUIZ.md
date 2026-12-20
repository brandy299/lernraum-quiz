# Beipackzettel: Live-Quiz

Stand: 07.12.2026 · Adresse: https://quiz.yannikbrand.eu · Für Lehrkräfte und Schüler/innen
(Die Bilder zeigen den Demo-Modus mit erfundenen Spitznamen. Im echten Betrieb sieht es genauso aus.)

**Kurz gesagt:** Du legst einen Raum an, die Klasse tritt mit einem Code oder QR-Code bei, alle beantworten Fragen am Handy, und alle sehen live, wer vorne liegt. Am Ende gibt es eine Siegerehrung. Es werden nur Spitznamen gespeichert, keine echten Namen. Nach 24 Stunden ist alles gelöscht.

---

## Für die Lehrkraft

### 1. Quiz zusammenstellen
Auf der Seite „Neues Quiz“ gibst du einen Titel ein und wählst eine Quelle aus dem Bereich **Fragen hinzufügen**: **Fertige Quizze laden** (inkl. Demo-Quiz und Rechenbeispiel), aus einem Lernraum-Kurs, eigene Fragen, Datei (CSV/JSON) oder KI-Erstellung.

![Neues Quiz](img/01-neues-quiz.jpg) ![Fertige Quizze laden](img/33-fertige-quizze.jpg)

- **Fertige Quizze laden:** Enthält sofort einsatzbereite Unterrichts-Quizze (u. a. **Allgemeinwissen ab 17**, **Allgemeinwissen für Gen Z**, **Simple Past – Englisch A2–B1** und **Sechseck und Sozialpolitik**) sowie darunter unter **Beispiele zum Ausprobieren** das Demo-Quiz **Deutsche Geschichte (10 Fragen)** und **Rechenaufgaben (6 Zahlenfragen)**.
- **Alle löschen** (rechts neben der Fragenzahl, sobald Fragen in der Liste stehen) leert die ganze Liste und den Titel (mit Rückfrage).
- **🐴 Warte-Spiel ausprobieren (Demo)** (ruhig ganz unten unter „Raum öffnen“) zeigt dir das Warte-Spiel, ohne dass ein Raum nötig ist. Es wird nichts gespeichert oder gesendet.
- **Antworten mischen** sorgt dafür, dass die richtige Antwort nicht immer an derselben Stelle steht.

![Spiel-Demo](img/02-spiel-demo.jpg) ![Simple Past mit sofortigem Lösungsfeedback](img/34-simple-past-feedback.jpg)

### 1a. Rechenaufgaben mit Zahleneingabe (neu)
Für Kaufmännisches Rechnen, Lagerkennzahlen oder Ladungssicherung: Unter „Eigene Frage schreiben“ die Art **Zahl (Rechenaufgabe)** wählen.

![Zahlenfrage anlegen](img/14-zahl-editor.jpg)

- **Richtige Zahl:** z. B. `1.250,49` oder `1250.49`.
- **Einheit** (optional): z. B. €, daN, %, kg. Sie steht auf dem Handy neben dem Eingabefeld.
- **Erlaubte Abweichung:** damit Rundungsunterschiede als richtig zählen. Entweder **± absolut** (z. B. 0,01 €) oder **± Prozent** (z. B. 1 % der Lösung). 0 heißt: genau diese Zahl. Unter den Feldern steht sofort, welcher Bereich als richtig zählt.
- **Rechenaufgaben (6 Zahlenfragen · Beispiel)** unter **Fertige Quizze laden → Beispiele zum Ausprobieren** lädt ein fertiges Beispiel zum Ausprobieren (Bruttopreis, Rabatt, Skonto, Prozent, Lagerumschlag, Reibungskraft).
- **Per Datei oder KI:** In der CSV-Tabelle in der Spalte „Richtig“ `ZAHL` eintragen, Spalte B = richtige Zahl, C = Einheit, D = Abweichung (`0,01` oder `1 %`). Die Vorlage und der KI-Prompt enthalten ein Beispiel.
- In der Fragenliste steht bei jeder Zahlenfrage die Lösung und die Abweichung (z. B. „= 95,20 € · ± 0,01 €“), damit du sie vor dem Start prüfen kannst.
- Im Rennen zählt eine richtige Zahl genau wie jede andere richtige Antwort.

### 2. Raum öffnen und Warteraum
Mit „Raum öffnen“ bekommst du einen 5-stelligen Code und einen QR-Code. Die Klasse tritt bei, spielt im Warteraum das Hürdenritt-Spiel und du siehst, wer da ist. Direkt unter den Teilnehmenden stehen nur der große Knopf **Quiz starten**, **Beamer-Ansicht** und **💰 Goldrausch**. Alle Regeln und Anzeige-Optionen stecken geordnet im aufklappbaren Bereich **Einstellungen** (mit kompakter Statuszeile in der Überschrift); **🐴 Spiel ausprobieren** und **Raum löschen** liegen ruhig ganz unten.

![Warteraum der Lehrkraft](img/05-lehrer-warteraum.jpg)

- **QR-Code antippen** zeigt ihn im Vollbild, gut für den Beamer und die hintere Reihe. Tippen oder Esc schließt.

![QR-Code groß](img/06-qr-gross.jpg)

- **Einstellungen → 🛡 Anti-Cheat (Standard an):** Wer während des laufenden Quiz das Fenster, den Tab oder die App verlässt (z. B. schnell zu Google oder ChatGPT wechselt), bekommt **1 Punkt abgezogen**. Es zählt erst, wenn jemand **länger als 3 Sekunden** weg ist. Benachrichtigungen, kurz heruntergezogenes Kontrollzentrum oder versehentliches Neuladen zählen nicht, und der Bildschirm bleibt während der Fragen an (keine automatische Sperre). Über den Knopf **🛡 Anti-Cheat: an/aus** kannst du es im Warteraum (unter „Einstellungen“) und während des Quiz jederzeit umschalten (z. B. ausschalten, wenn Hilfsmittel erlaubt sind). Im Warteraum, nach der letzten Frage (Zuschauer-Ansicht) und nach Quiz-Ende gibt es keinen Abzug.

![Anti-Cheat im Warteraum](img/24-anticheat-warteraum.jpg)

- **Einstellungen → Quiz auf Zeit:** Wähle ein Zeitlimit (3, 5, 10, 15, 20 oder 30 Minuten). Die Uhr startet mit „Quiz starten“ und läuft für alle gleich. Danach können keine Antworten mehr abgegeben werden.
- **Einstellungen → Aufholbonus:** Wer weit hinten liegt, bekommt für richtige Antworten doppelte Punkte (ab 4 Personen). Siehe „Wie wird gewertet?“ unten.
- **Einstellungen → Anzeige & Ton:** **Namen ausblenden** zeigt „SuS 1, 2 …“ statt der Spitznamen (für den Beamer); **Musik** schaltet fröhliche Renn-Musik nur auf deinem Gerät zu (Standard aus).
- **💰 Goldrausch:** Im Warte-Spiel regnet es bei allen sieben Sekunden lang Münzen. Gut, wenn die Klasse noch auf Nachzügler wartet. Danach hat der Knopf 30 Sekunden Pause.

![Goldrausch-Knopf im Warteraum](img/22-lehrer-goldrausch.jpg)

### 3. Quiz starten und beobachten
„Quiz starten“ schickt alle los (Countdown 3-2-1). Du siehst die Rennbahn: Jede richtige Antwort bringt das Pferd ein Stück näher ans Ziel. Verlässt jemand bei aktivem Anti-Cheat die Seite, erscheint kurz eine Meldung („Fenster verlassen (−1)“), ein rotes `−1` über dem Pferd und die Punktzahl sinkt sofort (bei „Namen ausblenden“ anonym als `SuS …`). Mit **Beamer-Ansicht** wird alles groß und ohne Bedienknöpfe gezeigt. Die Pferde gleiten fließend, und die Rennbahn zeigt nicht, wer welche Frage richtig oder falsch hatte (Details unten unter „Rennbahn ohne Richtig/Falsch, fließende Pferde“).

![Rennbahn am Beamer](img/09-lehrer-rennen-beamer.jpg)
![Rennbahn mit Anti-Cheat-Abzug](img/26-anticheat-lehrer-rennen.jpg)

### 4. Siegerehrung
Der Knopf **🏆 Siegerehrung** (wird rosa, sobald alle fertig sind, die Zeit abgelaufen ist oder du beendet hast) startet die Show: Platz 3, Platz 2, dann der Sieger mit Pferd, Krone, Namen und Konfetti. Ohne Ton. Ein Tipp auf den Bildschirm springt zum Ergebnis, „Nochmal abspielen“ wiederholt die Show.

![Siegerehrung am Beamer](img/13-siegerehrung-beamer-sieger.jpg)

### 5. Beenden und auswerten
„Quiz beenden“ stoppt alles. **Ergebnis exportieren** speichert eine Tabelle (CSV für Excel) mit Platz, Punkten, Bonus, Strafpunkten (Anti-Cheat), der Zeit bis zur letzten richtigen Antwort und jeder Einzelantwort. „Raum löschen“ entfernt den Raum sofort.

---

## Für Schüler/innen (Handy)

1. Seite öffnen, Code eingeben oder QR-Code scannen, **Spitznamen** wählen (nicht den echten Namen).
2. Im Warteraum siehst du, ob Anti-Cheat an ist, und kannst das Spiel spielen (siehe „Das Warte-Spiel“ unten).

![Beitreten](img/03-beitreten.jpg) ![Warteraum Handy](img/04-schueler-warteraum.jpg)

3. Wenn es losgeht, beantwortest du die Fragen. **Oben siehst du immer deinen Platz, deine Punkte und (bei Zeitlimit) die Restzeit.** Wenn Anti-Cheat an ist, bleib im Quiz-Fenster – wechselst du länger als 3 Sekunden zu einer anderen App oder einem anderen Tab, wird **1 Punkt abgezogen** und oben rot angezeigt. Eine Benachrichtigung oder ein kurzer Blick ins Kontrollzentrum zählt nicht. Der Bildschirm geht während der Fragen nicht von allein aus.

![Anti-Cheat-Hinweis im Warteraum](img/40-anticheat-handy-warteraum.jpg)

![Frage mit Platz und Punkten](img/07-schueler-frage.jpg) ![Warnung bei Fensterwechsel](img/25-anticheat-handy-abzug.jpg)

   **Bei Rechenaufgaben** tippst du die Zahl ein, es öffnet sich die Zahlentastatur. Komma oder Punkt sind beide erlaubt, auch mit Tausenderpunkt (`1.250,50`). Die Einheit musst du nicht mittippen. Tippst du keine Zahl ein (z. B. Buchstaben), kommt ein Hinweis und dein Versuch ist **nicht** verbraucht. Bei falscher Zahl siehst du die richtige Lösung und den Rechenweg.

![Zahl eingeben](img/15-zahl-handy-eingabe.jpg) ![Falsche Zahl](img/16-zahl-handy-falsch.jpg) ![Keine Zahl](img/17-zahl-handy-keine-zahl.jpg)

4. Bist du fertig, kannst du direkt zwischen **🏁 Rennen live** (Zuschauer-Ansicht) und **🐴 Weiterspielen** (Hürdenritt) umschalten – oben bleibt dein Platz und deine Punktzahl immer sichtbar (ab jetzt gibt es keinen Anti-Cheat-Abzug mehr). Sobald die Lehrkraft beendet, wechselt dein Handy automatisch zur Siegerehrung.

![Fertig mit Umschalter](img/08-schueler-fertig.jpg) ![Nach dem Quiz weiterspielen](img/30-fertig-weiterspielen.jpg)

5. Am Ende kommt die Siegerehrung auf dein Handy, danach dein Platz, deine Punkte, der Knopf **🐴 Hürdenritt weiterspielen** und der **Lernzettel** mit allem, was du wiederholen solltest. Speichere ihn, der Raum wird nach 24 Stunden gelöscht.

![Siegerehrung Handy](img/10-siegerehrung-handy.jpg) ![Ende](img/11-schueler-ende.jpg)

---

## Das Spiel „Hürdenritt 2.0“ (neu: Weiterspielen nach dem Quiz, Portal-Labor & Space-Pferd)

**Neu: Startbild „HYPERHUF“ als Duell.** Bevor die erste Runde losgeht, zeigt das Spiel ein großes, detailreiches Pixelbild: Herr Brand als Cyber-Herkules steht einem riesigen Cyberpferd gegenüber, gezeichnet im Retro-Arcade-Pixelstil (wenige Farben, dicke Pixel). Alle paar Sekunden schnellt sein Arm vor und er schleudert einen Feuerball auf das Pferd (Einschlag mit Blitz und Wackeln). Das Bild zoomt langsam heran, Funken steigen auf. Darüber stehen der Titel (flackert mit kleinen Glitch-Effekten) und „Presented by Herr Brand“. Ohne Ton. Antippen startet das Spiel. Gibt es schon einen Rekord auf dem Handy, steht er oben rechts.

![Startbild HYPERHUF: Fäuste](img/41-spiel-splash.jpg)

![Startbild HYPERHUF: Feuerball](img/44-spiel-splash-feuerball.jpg)

**Neu: Zwischenboss „Herr Brand“ als Cyber-Herkules, in zwei Kampfphasen.** In jedem zweiten Level (2, 4, 6 …) kommt vor der Zielflagge der Zwischenboss. Sein Kopf ist bewusst groß, damit man ihn sofort erkennt.

**Phase 1: Feuerbälle.** Er schwebt oben und wirft zwei Feuerbälle (unten oder in Kopfhöhe, zufällig). Liegt einer unten, springst du drüber, fliegt er in Kopfhöhe, rutschst du drunter durch.

**Phase 2: Herr Brand am Boden.** Danach springt er hinunter, wird klein und **läuft zu deinem Pferd und wieder zurück**. Jetzt kannst du ihn mit einem ganz normalen Sprung **von oben auf den Kopf springen**. Ein Treffer genügt pro Runde, dann rennt er weg und schwebt wieder nach oben. Nicht draufspringen und ihn berühren kostet ein Herz.

**Er wird mit jedem Boss-Level kräftiger** (Einstieg leicht, dann ansteigend):

| Boss-Level | Leben | Feuerbälle in Phase 1 | Besonderes |
|---|---|---|---|
| 2 | 3 | 2 | langsam, einfach draufspringen |
| 4 | 4 | 3 | schnellere Bälle, läuft schneller |
| 6 | 5 | 4 | Doppelwürfe (unten + oben), wirft beim Laufen flache Feuerbälle |
| 8 und höher | 5 | bis 5 | noch schneller, kürzere Pausen |

Hat er nur noch die Hälfte seiner Leben, wirft und läuft er zusätzlich etwas schneller. Pro Treffer +50 Punkte, beim Sieg +200 und Konfetti, dann kommt die Zielflagge. Er hat vier Gesichter: freundlich, streng (beim Werfen), überrascht (bei einem Treffer) und besiegt. Oben zeigt eine kleine Leiste seine Leben.

![Zwischenboss Herr Brand: Phase 1](img/42-spiel-zwischenboss.jpg)

![Zwischenboss Herr Brand: Phase 2, läuft am Boden](img/45-spiel-boss-laeuft.jpg)

![Hürdenritt 2.0 mit Arcade-Steuerung](img/27-spiel-v2-steuerung.jpg) ![Aktiver ⚡ Boost 2× Punkte](img/28-spiel-v2-boost.jpg)

- **Direkte Steuerung:** Unter dem Spielfeld liegen drei große Knöpfe (**↓ Rutschen** · **⚡ Boost** · **↑ Springen**), sodass deine Daumen das Spielfeld nicht verdecken (Tippen/Wischen direkt im Bild geht weiterhin). Am Computer: `Leertaste`/`↑`/`W` = springen, `↓`/`S` = rutschen/stampfen, `Shift`/`→`/`E` = Boost. Kurzes Tippen springt flach und knackig, Halten springt hoch.
- **⚡ Boost (schneller + 2× Punkte!):** Münzen, Gegner-Stomps, Boost-Ringe, Portale und Drunterrutschen laden den Boost-Knopf auf. Ab 35 % Ladung leuchtet er auf: Tippen startet den Turbo (**+42 % Tempo**, dafür **doppelte Punkte auf alles**!). Nochmal tippen bremst jederzeit wieder ab.
- **Sturzflug-Stampfer & Combo:** In der Luft `↓` drücken lässt das Pferd schnell nach unten stampfen – damit zerschmetterst du sogar **Holzkisten** (+30 Pkt, im Boost +60!). Mehrere Stomps/Boost-Ringe/Portale in Folge bringen einen **Combo-Multiplikator (×2 bis ×4)**.
- **7 Welten (mit 2 Spezial-Leveln!):** Reite alle 20 Sekunden bis zur **Zielflagge** (+50 Pkt, +1 Herz) durch **Steppe → Wüste → Portal-Labor → Stadt → Galaxis (Space-Pferd!) → Cyberpunk → Vulkan**.
- **Neu · Level 3 „Portal-Labor“ (wie bei Portal):** Leuchtende **blaue Eingangsportale** teleportieren dich blitzschnell aus dem passenden **orangenen Ausgangsportal** an eine andere Stelle – über Hindernisse oder Abgründe hinweg direkt auf hohe Plattformen oder in Münzreihen (+35 Warp-Bonus & Boost-Ladung).

![Portal-Labor mit blauem und orangenem Portal](img/31-spiel-portal.jpg)

- **Neu · Level 5 „Galaxis“ (vertikales Space-Invaders-Level!):** Plötzlich geht es **vertikal durch den Weltraum**: Dein Pferd (in deinem gewählten Skin!) setzt einen Astronauten-Helm auf, zündet Raketendüsen und schießt automatisch mit dem Laser auf anrückende Pixel-Aliens und Bonus-UFOs. Die Steuerung schaltet automatisch auf **◀ Links · ⚡ Boost · ▶ Rechts** um (oder einfach mit dem Finger im Bild ziehen). Mit aktivem **⚡ Boost** feuert das Space-Pferd einen **3-fach-Laser** mit doppelten Punkten! Am Ende zieht dich das Warp-Tor weiter nach Cyberpunk.

![Vertikales Space-Invaders-Level mit Space-Pferd](img/32-spiel-space-invaders.jpg)

- **Hindernisse, Ringe & Gegner:**
  - **Boost-Ringe** in der Luft: durchspringen gibt Extrapunkte und +35 % Boost-Ladung.
  - **Hängender Balken** (mit Pfeil ↓): drunter durchrutschen.
  - **Sprungfeder:** fliegt sehr hoch, oben hängen Münzen.
  - **Rollendes Fass:** drüberspringen, nicht draufspringen.
  - **Frosch** & **Sturzvogel:** von oben anspringen (+25, mit Combo/Boost deutlich mehr).
  - Dazu bewegte Plattformen, Kisten (im Portal-Labor als Begleiter-Würfel), Zäune, Abgründe (im Vulkan mit glühender Lava) und die bekannten Gegner.
- **Power-ups** (in Blasen): **Magnet**, **Schild**, **Stern** (unverwundbar) und **Doppelsprung** (im Space-Level: **Doppel-Laser**).
- **Freischaltbare Spezial-Pferde (nur lokal auf deinem Handy):** Neben den 5 Grundfarben schaltest du über deinen Rekord **🦄 Einhorn** (400 Pkt), **✨ Goldpferd** (1.000 Pkt) und **⚡ Cyber-Ross** (1.800 Pkt) frei.
- **Missionen & Goldrausch:** Drei Aufgaben pro Runde (je +100) und zufälliger oder von der Lehrkraft ausgelöster Münzregen (auch im Weltraum!). Immer noch **ohne Ton**.

![Freigeschaltete Skins & Einhorn](img/29-spiel-v2-skins.jpg)
![Level 1 Steppe](img/21-spiel-welt-1.jpg) ![Level 2 Stadt](img/21-spiel-welt-2.jpg)
![Level 3 Cyberpunk](img/21-spiel-welt-3.jpg) ![Level 4 Weltraum](img/21-spiel-welt-4.jpg)
![Goldrausch](img/23-spiel-goldrausch.jpg)

---

## Wie wird gewertet?

- **Punkte = richtige Antworten (+ Bonuspunkte bei Aufholbonus − Strafpunkte bei Anti-Cheat).** Falsche Antworten geben keine Minuspunkte. Wer bei 0 Punkten die App verlässt, landet direkt bei −1 Punkt.
- **Gleichstand:** Haben zwei Personen gleich viele Punkte, liegt vorn, wer seine letzte richtige Antwort früher abgegeben hat (gemessen ab Start des Quiz). Bei Gleichstand sieht man die Zeit auch in der Siegerehrung.
- **Warum kann jemand 33 von 30 Punkten haben?** Das kommt vom **Aufholbonus**: Wer weit hinten liegt, bekommt für eine richtige Antwort 2 Punkte statt 1. Mit 30 Fragen und 3 Bonus-Antworten sind das 33 Punkte. Das war früher in der Rennbahn missverständlich („33/30“). Jetzt steht in der Rennbahn immer „Pkt“ statt „/30“, und auf dem Handy steht „30 richtig + 3 Bonuspunkte = 33 Punkte“. Wer das nicht möchte, schaltet den Aufholbonus aus.

## Häufige Fragen

- **Kann ich nach Ablauf der Zeit noch antworten?** Nein. Die Antwort wird abgelehnt, das Handy zeigt das Ende mit Platz und Punkten.
- **Ein Schüler hat die Seite zugemacht.** Einfach wieder öffnen, die Antworten sind gespeichert (auf demselben Handy). Bei aktivem Anti-Cheat wird das Verlassen als −1 Punkt gezählt.
- **Kein Ton?** Stimmt. Das Spiel und die Siegerehrung sind absichtlich stumm. Nur die Lehrkraft kann Hintergrundmusik zuschalten.
- **Datenschutz:** Nur Spitznamen, keine Konten, nach 24 Stunden gelöscht.

## Schätzfragen am Slider, Typesafe-Animationen & Gen-Z-Allgemeinwissen (aktualisiert 07.12.2026)

- **Fertiges Quiz „Allgemeinwissen für Gen Z (25 Fragen · inkl. Schätzfragen)“:** Unter **„Fertige Quizze laden“** direkt per 1-Klick-Knopf verfügbar (`quizzes/allgemeinwissen-gen-z.json`). Enthält 25 abwechslungsreiche Fragen aus Digitales & KI, Popkultur, Gesellschaft, Wirtschaft, Wissenschaft, Geografie und Gaming – inklusive **5 Schätzfragen** am Slider.
- **Fragetyp „Schätzfrage (Slider – Nächster gewinnt)“:** Schüler/innen stellen ihre Schätzung am **Slider** mit integrierter Skalenleiste (oder über die `−`/`+`-Feinjustier-Knöpfe) ein. Nach der Abgabe zeigt eine Skala den eigenen Tipp direkt neben der echten Lösung. **Nur wer am Ende am nächsten an der Lösung dran ist, bekommt den Punkt** (bei exaktem Gleichstand alle Nächsten). Die Wertung aktualisiert sich automatisch live, sobald weitere Personen schätzen. Auch im Editor („Eigene Frage schreiben“ → „Schätzfrage“), per JSON (`"t": "est"`) und per CSV (`SCHAETZEN`) nutzbar.
- **Stimmige Typesafe-Animationen (`fx.js` & `quiz.css`):** Statt dunkler Cyber-Banner läuft im Login-Screen eine sanft animierte rosa **Bayer-8×8-Pixelwolke** im Lernraum-Stil. Im Quiz bleiben Kopf- und Punkteleiste beim Beantworten ruhig stehen, nur die neue Frage gleitet weich ein; richtige Antworten lösen kurzes **Pixel-Konfetti**, einen grünen `✓`-Marker und schwebende **`+1`/`+2 ★`-Punkte** an der Punkteleiste aus. Bei `prefers-reduced-motion: reduce` bleibt alles statisch.

![Aufgeräumte Quizfrage im Typesafe-Stil ohne Cyber-Banner](img/36-fx-code-animation.jpg)

![Schätzfrage mit Slider, Feinjustier-Knöpfen und integrierter Skala](img/37-schaetzfrage-slider.jpg)

![Rückmeldung zur Schätzfrage mit Vergleichsskala (Dein Tipp vs. Lösung)](img/38-schaetzfrage-feedback.jpg)

## Rennbahn ohne Richtig/Falsch, fließende Pferde (neu, 08.12.2026)

Die Rennbahn läuft meist auf dem Beamer. Darum zeigt sie jetzt weniger über einzelne Personen:
- **Keine Einzelergebnisse am Beamer:** Keine „x Antw.“ mehr neben den Punkten, kein „/Fragenzahl“ und keine Zwischenmarken auf der Bahn. In der **Beamer-Ansicht** bleiben die grünen/roten Punkte je Frage, „x ✓ · y“ und „Serie“ immer aus, auch wenn „Einzelantworten: an“ gewählt ist. Auf dem eigenen Bildschirm der Lehrkraft (ohne Beamer-Ansicht) kann man sie weiter einschalten.
- **Stattdessen ein Klassen-Zähler:** Oben rechts in der Rennbahn steht „Die Klasse hat schon 15 richtige Antworten“. Das ist anonym und spornt alle gemeinsam an.
- **Fließende Pferde:** Die Pferde springen nicht mehr Frage für Frage, sondern gleiten. Zwischen zwei richtigen Antworten traben sie langsam weiter (höchstens etwas weniger als eine Frage). Bei der nächsten richtigen Antwort galoppieren sie weich an die neue Stelle. So kann man nicht abzählen, wie viele Fragen bis zum Ziel fehlen.
- **Wertung unverändert:** Das Traben ist nur Anzeige. Mehr Punkte liegen immer vorn. Bei gleichen Punkten liegt vorn, wer die Punkte früher hatte (wie in der Wertung). Ins Ziel kommt nur, wer alle Punkte hat. Nach „Quiz beenden“ hört das Traben auf.
- Spitzenreiter-Podest: „x Punkte“ statt „x von n richtig“.

![Rennbahn am Beamer: Pferde gleiten, nur Punkte und Platz, oben der Klassen-Zähler](img/46-rennbahn-fliessend-beamer.jpg)

Die Pferde gleiten weich an und laufen aus, statt zu rucken. Die Beine galoppieren im Takt: schnelle Pferde laufen schneller, wer gerade nichts beantwortet, trabt langsam.

## Probelauf, Schub statt Sprung, Fragen am Beamer ausblenden (neu, 09.12.2026)

- **Probelauf mit Test-Pferden:** Unten auf der Seite „Neues Quiz“ steht „🏇 Probelauf mit Test-Pferden“. Ein Tipp öffnet einen Testraum, in dem 8 Test-Pferde schon im Warteraum sind. Nach „Quiz starten“ antworten sie von selbst, jedes mit eigenem Tempo. Genutzt werden die Fragen aus der Liste, ohne Fragen das Demo-Quiz. Der Probelauf läuft nur auf diesem Gerät: Handys können nicht beitreten, nichts geht an den Server, eine PIN braucht es nicht. Testräume haben einen Code mit 0 vorne.
- **Schub statt Sprung:** Jedes Pferd trabt stetig ein Stück weiter. Eine richtige Antwort ist ein Schub über zwei bis drei Sekunden, kein Sprung.
- **Fragen am Beamer ausblenden:** In der Beamer-Ansicht steht oben rechts „Fragen ausblenden“. Dann verschwindet „Fragen im Überblick“, bis man „Fragen zeigen“ tippt. Die Wahl bleibt auf diesem Gerät gespeichert.

![Probelauf in der Beamer-Ansicht](img/47-probelauf-beamer.jpg)

## Heimliches Aufholen auf der Rennbahn (neu, 09.12.2026)

Damit das Rennen knapper wirkt, holen hintere Pferde unbemerkt auf:
- Auf der Bahn bekommt jedes Pferd hinter der Spitze 30 % seines Abstands zur Spitze als Punkte dazu, gerundet. Beispiel: Spitze 10 Punkte, ein Pferd mit 4 Punkten zeigt 6 Pkt.
- Hintere Pferde traben zwischen zwei Antworten etwas weiter und bekommen bei einer richtigen Antwort einen kräftigeren Schub.
- Die Reihenfolge bleibt fair: Wer mehr echte Punkte hat, zeigt nie weniger Punkte. Niemand erreicht die Spitze, ohne wirklich gleichauf zu sein.
- Nur Anzeige: Plätze, Siegerehrung, Export und Einzelantworten zeigen weiter die echten Werte.

## Rennbahn-Show: Kommentator, Schlussspurt, Fotofinish (neu, 09.12.2026)

- **Kommentator:** Unter der Tribüne läuft eine Zeile wie bei einem Sportreporter, z. B. „Kopf-an-Kopf-Rennen um die Spitze!“ oder „Das Feld rückt eng zusammen!“. Die Sätze entstehen nur aus Plätzen und Abständen, nie aus richtig/falsch einzelner Personen. Sie wechseln alle 7 Sekunden.
- **Schlussspurt:** Hat die Spitze 80 % der Fragen geschafft oder läuft die letzte Minute, wird die Zeile rot, das Publikum jubelt durchgehend und die Zielflagge weht. Mit Musik kommt ein leiser Herzschlag dazu.
- **Fotofinish:** Liegen Platz 1 und 2 beim ersten Pferd im Ziel oder bei „Quiz beenden“ höchstens einen Punkt auseinander, gibt es einen Blitz, kurze Zeitlupe und eine Karte „📸 FOTOFINISH“.
- **Windschatten:** Läuft ein Pferd dicht hinter einem anderen, zeigen Windlinien, dass es mitzieht (höchstens zwei zugleich).
- **Platz gewonnen:** Die Bahn leuchtet kurz gelb auf und die Platzzahl hüpft.
- **Mehr Tiefe:** Wimpelkette über der Tribüne, die Zuschauer wandern leicht mit dem Feld mit, eine Markierung „½“ zeigt die Hälfte der Strecke.
- **Pferde mit Charakter:** Startnummer auf der Satteldecke, Satteldecken in verschiedenen Farben. Im Ziel schüttelt das Pferd die Mähne.

![Schlussspurt in der Beamer-Ansicht](img/48-rennbahn-schlussspurt.jpg)

## Stärkeres Aufholen, nie rückwärts, neue Musik (neu, 09.12.2026)

- **Kein Pferd läuft mehr zurück.** Vorher konnte ein Pferd kurz zurückrutschen, z. B. wenn es selbst gepunktet hat oder die Spitze sich änderte. Jetzt geht es nur vorwärts oder bleibt stehen.
- **Deutlich stärkeres Aufholen:** Je weiter ein Pferd zurückliegt, desto stärker zieht es nach vorn. Es läuft mit der Zeit bis auf die Hälfte seines Abstands an die Spitze heran. Eine richtige Antwort gibt hinten bis zu dreimal so viel Schub. Wer mehr echte Punkte hat, liegt trotzdem immer vorn. Das ganze Feld liegt nie gemeinsam im Ziel.
- **Neue Musik:** Statt ruhiger Klangflächen läuft jetzt ein fröhlicher Chiptune-Groove mit Bass, Melodie und Schlagzeug. Im Schlussspurt wird er schneller und bekommt Klatscher.

## Automatische Siegerehrung und Zieleinlauf (neu, 09.12.2026)

- **Automatische Siegerehrung:** Sobald das Podest feststeht, öffnet sich nach ein paar Sekunden die Siegerehrung. Das heißt: Die ersten 3 sind im Ziel, und wer noch unterwegs ist, kann sie selbst mit lauter richtigen Antworten nicht mehr einholen. *(Geändert am 10.12.2026, vorher: sobald 5 im Ziel waren.)* Das passiert nur einmal je Raum. Schließt du sie, öffnet sie sich nicht erneut. Über den Knopf **Siegerehrung** kannst du sie jederzeit wieder aufrufen. Das Quiz läuft im Hintergrund weiter.
- **Zieleinlauf:** Kommt ein Pferd ins Ziel, steigt es auf. Ein Goldstreifen läuft über seine Bahn, dazu gibt es Feuerwerk und Konfetti, und die Tribüne jubelt. Ein Stempel zeigt den Platz in der Wertung, z. B. „🏁 Platz 1“. Platz 1 bis 3 sind gold, silber und bronze. *(Geändert am 10.12.2026, vorher: Reihenfolge im Ziel.)*

## Langsamere Siegerehrung, Abgeschlagene bleiben im Rennen (neu, 09.12.2026)

- **Siegerehrung mit mehr Spannung:** Platz 3 und Platz 2 stehen jeweils 5 Sekunden allein auf dem Podest. Danach kommen wie vorher der kurze Trommelwirbel und der Sieger, insgesamt nach etwa 13 Sekunden. Die Plätze schweben langsamer ein. Ein Tipp auf die Ehrung zeigt sofort alles.
- **Abgeschlagene bleiben dran, auch ohne richtige Antworten:** Wer weit hinten liegt, wird mit der Zeit von selbst schneller und läuft bis auf etwa ein Fünftel seines Abstands an die Spitze heran. Vorher war es die Hälfte. Je weiter zurück, desto schneller geht das. Wer mehr echte Punkte hat, bleibt trotzdem vorn. Die Wertung bleibt echt.

## Ziel nach X Fragen und faire Wertung (neu, 10.12.2026)

- **Ziel nach X Fragen:** Beim Erstellen stellst du unter den Fragen ein, nach wie vielen Fragen man im Ziel ist. Im Warteraum kannst du es unter **Einstellungen → Ziel nach** bis zum Start noch ändern (neu, 13.12.2026). Vorschlag: zwei Drittel, höchstens 15, also z. B. 15 von 25 oder 10 von 15. Trägst du die volle Zahl ein, beantworten alle alle Fragen.
- **Gleiche Fragen, eigene Reihenfolge:** Für jeden Raum werden einmal zufällig X Fragen ausgewählt. Alle bekommen dieselben, jede Person aber in eigener Reihenfolge. So ist es fair, und Abschreiben vom Nachbarhandy lohnt sich kaum.
- **Wertung:** Wer die meisten Punkte hat, gewinnt. Bei Gleichstand gewinnt, wer zuerst im Ziel war. Die Siegerehrung zeigt dazu „im Ziel nach … Min“. Die Stempel auf der Bahn zeigen jetzt den Platz in der Wertung („🏁 Platz 2“). Sie können sich noch ändern, wenn später jemand mit mehr Punkten ankommt.
- **Siegerehrung startet, sobald das Podest feststeht:** Die ersten 3 sind im Ziel, und wer noch unterwegs ist, kann sie selbst mit lauter richtigen Antworten nicht mehr einholen. Meist laufen dann nur noch ein oder zwei.
- **Krone wippt mit:** Die Krone des Siegers wippt jetzt im Takt mit dem Pferd.
- **Für Yannik:** Das neue SQL aus `supabase/quiz.sql` muss einmal ausgeführt werden. Bis dahin beantworten im echten Raum alle weiterhin alle Fragen, wenn auch in eigener Reihenfolge. Im Probelauf funktioniert alles schon jetzt.

![Siegerehrung mit Zielzeit: Bei gleichen Punkten gewinnt, wer zuerst im Ziel war](img/49-ziel-nach-fragen-siegerehrung.jpg)

## Rennen nach Punkten, Krone auf dem Kopf (neu, 14.12.2026)

- **Vorne ist, wer die meisten Punkte hat:** Die Position auf der Bahn hängt nur an den Punkten. Wer früher fertig ist, läuft deshalb nicht mehr ins Ziel. Bei mehr Punkten liegt ein Pferd immer sichtbar vor allen mit weniger Punkten, je Punkt Unterschied ein Stück weiter.
- **Zieleinlauf erst am Ende:** Wenn alle die Zielzahl beantwortet haben oder du das Quiz beendest, läuft das Pferd mit den meisten Punkten ins Ziel. Alle anderen rücken im Verhältnis ihrer Punkte nach. Nur die Plätze 3, 2 und 1 bekommen dann nacheinander ihren Stempel mit Feuerwerk.
- **Abgeschlagene bleiben dran, aber weniger stark:** Sie rücken weiterhin langsam nach, damit niemand allein ganz hinten steht. Am Abstand sieht man aber jetzt deutlich, wer mehr richtig hat.
- **Echte Punkte:** Neben der Bahn stehen immer die echten Punkte, ohne geschönte Zwischenwerte.
- **Keine Antwortreihe mehr unter dem Pferd:** Die grünen und roten Kästchen sind weg. Auf deinem eigenen Bildschirm steht bei Fertigen klein „fertig“.
- **Krone auf dem Kopf:** Die Krone in der Siegerehrung sitzt jetzt auf dem Helm des Reiters und wippt mit.
- **Fragenreihenfolge:** Wie seit dem letzten Update bekommt jede Person die Fragen in eigener, zufälliger Reihenfolge. Im Probelauf hatten die 8 Test-Pferde 6 verschiedene erste Fragen.

![Rennbahn am Ende: Platz 1 bis 3 mit Stempel, alle anderen nach Punkten dahinter](img/50-rennen-nach-punkten.jpg)

## Ergebnisliste, Rennen mit Grundtempo, Bonus voreingestellt (neu, 14.12.2026)

- **📋 Ergebnisse:** Neuer Knopf in der Live-Ansicht. Er klappt eine Liste mit Platz, Name, richtigen Antworten, beantworteten Fragen, Punkten (mit Bonus oder Abzug) und Zeit auf. Die Liste erscheint nur auf deinem Bildschirm, nicht in der Beamer-Ansicht. Bei „Namen ausblenden“ steht dort „SuS 1“ usw.
- **Wertung:** Es zählen zuerst die Punkte. Bei Gleichstand gewinnt, wer schneller im Ziel war. Mit Aufholbonus zählen die Bonuspunkte mit.
- **Rennen ohne Sprünge:** Das ganze Feld läuft im Grundtempo mit dem Fortschritt der Klasse. Die Punkte bestimmen, wie weit vorn ein Pferd innerhalb des Feldes liegt. Bei gleichen Punkten liegt vorn, wer schneller war. Jede Änderung wird über zwei bis drei Sekunden weich gelaufen. Am Ende läuft das Feld gemeinsam weiter, der Punktbeste kommt im Ziel an.
- **Voreingestellt:** „Antworten mischen“ und „Aufholbonus“ sind beim Erstellen immer angehakt, auch im Probelauf. Die Fragen kommen ohnehin für jede Person in eigener Reihenfolge.

![Ergebnisliste über der Rennbahn](img/51-ergebnisliste.jpg)

## Ziel nach richtigen Antworten, automatisches Ende, mehr Zeit je Frage (neu, 14.12.2026)

- **Ziel = richtige Antworten:** „Ziel“ heißt jetzt: so viele **richtige** Antworten. Wer z. B. bei Ziel 10 nach 10 Fragen erst 7 richtig hat, bekommt weitere Fragen, bis 10 richtig sind, höchstens alle Fragen des Quiz (z. B. 15). Mit Aufholbonus zählt eine richtige Antwort doppelt, wie bei den Punkten.
- **Automatisches Ende:** Sobald alle fertig sind (Ziel erreicht oder alle Fragen beantwortet), beendet das Quiz sich selbst und die Siegerehrung startet. Wer alle Fragen beantwortet und das Ziel nicht erreicht hat, steht in der Ergebnisliste mit „alle Fragen beantwortet, Ziel nicht erreicht“.
- **Stempel:** Nach dem Antworten kommt ein Stempel „RICHTIG! +1“ (mit Bonus „+2 ★“) oder „LEIDER FALSCH“. Die anfängliche Wartezeit gibt es nicht mehr, siehe „Keine Wartezeit mehr je Frage“.
- **Für Yannik:** Neue SQL-Funktion `quiz_fin`; `quiz_answer`, `quiz_penalize` und `quiz_ft` wurden angepasst. Bitte `supabase/quiz.sql` einmal ausführen. Bis dahin endet ein Lernender weiterhin nach der eingestellten Zahl von Fragen.

![Ergebnisliste: alle im Ziel, eine Person ohne Ziel nach allen Fragen](img/52-ziel-richtige-auto-ende.jpg)

## Platzierung am Beamer ausblenden (neu, 14.12.2026)

- In der Beamer-Ansicht steht oben rechts der Knopf **„Platzierung ausblenden“**. Er blendet das Podest „Spitzenreiter“ unter der Rennbahn aus. Mit „Platzierung zeigen“ kommt es zurück.
- Die Einstellung bleibt auf diesem Gerät gespeichert. In der normalen Ansicht ist das Podest weiterhin zu sehen. Die Siegerehrung am Ende kommt trotzdem.

![Beamer-Ansicht mit Knopf „Platzierung zeigen“ oben rechts](img/54-beamer-platzierung.jpg)

## Rennen endet nach 5 Personen im Ziel (neu, 14.12.2026)

- **Seit 20.12.2026 einstellbar**, siehe „Rennende einstellbar“. Voreinstellung: Sobald **5 Personen im Ziel** sind, endet das Quiz automatisch und die Siegerehrung startet. Wer noch unterwegs ist, kann danach nicht mehr antworten.
- Sind weniger als 5 Personen im Raum, endet das Quiz wie bisher, wenn alle fertig sind (Ziel erreicht oder alle Fragen beantwortet).
- Die Zahl 5 steht im Code als `END_AT` in `quiz.js`.

![Siegerehrung startet automatisch, sobald 5 Personen im Ziel sind](img/55-ende-nach-5.jpg)

## Keine Wartezeit mehr je Frage (neu, 20.12.2026)

- Frage und Antworten erscheinen sofort zusammen. Nach der Antwort ist „Weiter“ gleich klickbar. Die Lesezeit und die Pause vom 14.12.2026 sind wieder entfernt, jede Person bestimmt ihr Tempo selbst.
- Geblieben sind der Stempel und das eigene Pferd, das nach vorn galoppiert (richtig) oder stolpert (falsch). Beides läuft nebenbei und hält niemanden auf.

![Rückmeldung nach einer richtigen Antwort, „Weiter“ ist sofort da](img/56-ohne-wartezeit.jpg)

## Rennende einstellbar (neu, 20.12.2026)

- Im Warteraum unter **Einstellungen** gibt es „Rennen endet, wenn“: **3 Personen im Ziel sind**, **5 Personen im Ziel sind** (Voreinstellung), **die Hälfte im Ziel ist** oder **alle fertig sind**.
- Danach ist für alle Schluss und die Siegerehrung startet. Sind vorher alle fertig, endet das Rennen sofort.
- Bei „alle fertig“ wartet das Quiz auch auf Personen, die nicht mehr antworten (z. B. Handy aus). Dann auf „Quiz beenden“ tippen.
- Die Siegerehrung startet während des Rennens nicht mehr von allein, nur weil die ersten drei Plätze schon feststehen. Sie kommt erst, wenn das Rennen vorbei ist.
- Die Auswahl merkt sich das Gerät der Lehrkraft, sie gilt auch beim nächsten Quiz.

![Einstellungen im Warteraum mit „Rennen endet, wenn“](img/57-rennende-einstellbar.jpg)

## Für die Technik (Wartung)

- **Typesafe-Polish für Login & Quiz (07.12.2026, kein SQL nötig):**
  - Die deplatzierten dunklen `#14141D`-`.fx-card`-Banner sowie das `#ofx`-Dropdown im Editor und die `.fx-tag`-Badges wurden entfernt (`importFile` ignoriert Legacy-`"anim"`-Felder stillschweigend; `QuizFx.NAMES`/`html`/`mount` bleiben als leere Rückwärts-Stubs erhalten).
  - **`fx.js` neu aufgebaut:** `QuizFx.cloud(canvas)` (rosa Bayer-8×8-Pixelwolke im `.qz-hero` des Login-Screens `viewStart`), `QuizFx.burst(el, opts)` (14 gerahmte Pixelquadrate in `position: fixed; overflow: hidden`) und `QuizFx.floatPts(el, text, opts)` (schwebendes `+1`/`+2 ★`-Badge unter der Rankbar). Alle drei respektieren `prefers-reduced-motion` und pausieren bei `document.hidden`.
  - **Quiz-Choreografie (`quiz.js`, `quiz.css`):** `viewPlay → render()` nutzt `show(..., false, true)` (`still = true`), sodass Rankbar und Fortschrittsbalken nicht flackern; nur die neue Frage (`.q-stage.q-enter`) und Optionen gleiten sauber ein. Taktile Antwortkarten mit `is-pick`/`✓`/`✗`, `.term.is-ok`/`is-no`/`is-est`, integrierte `.est-ticks` unter dem Slider, `.is-ready` + `.qz-shake` beim Beitreten sowie gerahmter `Los!`-Countdown.
  - **Cache-Version:** `--quiz-css: 26` (`quiz.css`), `CSS_NEED = "26"` (`quiz.js`), `?v=20261207b` (`index.html`).
- **Lehrkraft-Hauptseite & Warteraum aufgeräumt (07.12.2026, kein SQL nötig):**
  - **Hauptseite (`#/lehrer`, `viewSetup` in `quiz.js`):** Die 5 Fragen-Quellen sind als zusammenhängende Box `.add-group` unter „Fragen hinzufügen“ gebündelt. `#demoQ` und `#demoN` liegen unter **Fertige Quizze laden → Beispiele zum Ausprobieren** (IDs unverändert), `#clearQ` steht kompakt als Text-Knopf in `.sec-bar` rechts neben der Fragenzahl (nur sichtbar bei vorhandenen Fragen), und `#gameDemo` („🐴 Warte-Spiel ausprobieren (Demo)“) liegt ruhig unten in `.quiet-foot` unter „Raum öffnen“.
  - **Warteraum (`#/raum/<code>`, Lobby in `viewRoom`):** Direkt sichtbar bleiben **Quiz starten**, **Beamer-Ansicht** und **💰 Goldrausch**; Zeitlimit (`#tlSel`), **🛡 Anti-Cheat**, **Aufholbonus**, **Namen ausblenden** und **♪ Musik** sowie die Kurz-Erklärungen stecken im klappbaren Bereich **Einstellungen** (`#dLobbyOpts`, Zustand `optsOpen` bleibt beim 2-s-Polling und Umschalten erhalten, Live-Statuszeile `.opt-meta` im Kopf). **🐴 Spiel ausprobieren** und **Raum löschen** liegen getrennt in `.quiet-foot`.
  - **Cache-Version:** `--quiz-css: 25` (`quiz.css`), `CSS_NEED = "25"` (`quiz.js`), `?v=20261207a` (`index.html`). Playwright-Skripte in `docs/tools/` (`anticheat-test.js`, `beipackzettel-screenshots.js`, `spiel-screenshots.js`) entsprechend aktualisiert.
- **Boss-Schwierigkeit nach Level (07.12.2026):** In `updateBoss` gilt `dif = Level / 2 − 1`. Leben `3 + min(2, …)`, Feuerbälle in Phase 1 `2 + min(3, dif)`, Wurfpause `max(0,65; 1,5 − Level · 0,09)`, Laufgeschwindigkeit `min(70; 30 + 6 · dif)` (+10 in der zweiten Hälfte). Ab Level 6 (`dif ≥ 2`) Doppelwurf und flache Feuerbälle beim Laufen. Test: Playwright-Bot besiegt ihn in Level 2 (3 Hüpfer) und Level 6 (5 Hüpfer).
- **Bosskampf in Phasen (07.12.2026, kein SQL):** Zustände in `updateBoss`: enter → hover (2 Feuerbälle, `v = 50 + 3·Level`) → land → walk (Boss auf Skalierung `b.sc` 0,5, läuft zum Pferd und zurück, 3 Strecken) → bei Treffer flee, sonst rise → wieder hover. Der Stampf-Treffer am Boden ist großzügig (`sl = 26`, Kopfzone ±17), damit schon ein kurzer Hüpfer reicht. Leben: 3, ab Level 6: 4. Sprungfeder und Doppelwürfe aus dem vorherigen Stand entfallen. Test: Playwright-Bot springt ihn mit drei Hüpfern aus.
- **Bosskampf knackiger (06.12.2026, kein SQL):** `startBoss`/`updateBoss` in `game.js`. Leben des Bosses je nach Level (Level 2: 3, Level 4: 4, ab Level 6: 5), Feuerbälle schneller (`v` wächst mit dem Level), die Höhe wechselt nicht mehr nur abwechselnd, sondern zufällig. In der zweiten Phase (Boss hat noch die Hälfte der Leben oder weniger) wirft er schneller, jeder zweite Wurf ist ein Doppelwurf (unten und oben kurz hintereinander), die Sprungfeder erscheint schon nach zwei Würfen und der Boss bleibt kürzer unten.
- **Boss-Kopf (06.12.2026):** `drawBoss()` zeichnet über dem Körperbild einen rund ausgeschnittenen, 2,3-fach vergrößerten Kopf (Ausschnitt x 88, y 0, 62 × 66 im Quellbild). Die Trefferflächen sind unverändert.
- **Neu (06.12.2026): Startbild als Duell (kein SQL).** `drawSplash()` zeichnet die zwei KI-Bilder `assets/duell-a.jpg` (Fäuste) und `assets/duell-b.jpg` (Feuerball, Pixel-Art-Stil) im 3,6-Sekunden-Takt mit Überblenden, Zoom, Einschlag-Blitz und Funken; sind die Bilder nicht geladen, zeichnet `drawSplashPixel()` das alte Pixel-Startbild. Der Boss wirft jetzt Feuerbälle statt Hefte (gleiche Trefferfläche, nur anderes Aussehen). Bilder mit Erlaubnis von Herrn Brand aus seinem Foto erzeugt.
- **Neu (05.12.2026): Startbild (Splash) im Spiel (kein SQL).** `drawSplash()` in `game.js` zeichnet im Zustand „ready“ auf 480 × 270 Pixeln (statt 240 × 135). Eigene 5×7-Pixelschrift `F57`, der Spielname steht in `GAME_NAME` und lässt sich dort ändern. Das Porträt ist ein Pixel-Raster in `FACE` (32 Spalten) mit Farben in `FACE_PAL`. Zwischenboss: `startBoss`/`updateBoss`/`hitBoss`/`drawBoss`, Gesichter über `FACE_FX`. Die Boss-Bilder liegen in `assets/brand-<happy|angry|surprised|sad>.png` (240 × 365, KI-Bild aus einem Foto von Herrn Brand, mit seiner Erlaubnis erstellt), das Porträt fürs Startbild in `assets/brand-portrait.jpg`. Fehlen die Bilder, zeichnet das Spiel ein Pixel-Porträt. Die Spiel-Canvas ist jetzt 960 × 540 (`S = 4`).

- **Neu (04.12.2026): Zweites fertiges Allgemeinwissen-Quiz „Allgemeinwissen ab 17 (20 Fragen · inkl. Schätzfragen)“ (kein SQL nötig).** Neue Quiz-Datei `quizzes/allgemeinwissen-17.json` (12 Mehrfachauswahl-, 2 Richtig/Falsch-, 2 Kurzantwort- und 4 asymmetrische Schätzfragen zu Alltag/Recht, Führerschein, Finanzen/Wohnen, Digitales/KI, Politik, Sport, Gaming und Wissenschaft); in `quiz.js` über `READY_QUIZZES` direkt unter **„Fertige Quizze laden“** per 1-Klick-Knopf verfügbar (`?v=20261204d`).
- **Neu (05.12.2026): Anti-Cheat ohne Fehlauslöser (kein SQL nötig).**
  - Abzug erst ab **3 s** Abwesenheit (vorher 1,2 s), Desktop-`blur` ebenfalls 3 s.
  - **Wake Lock:** Solange Fragen offen sind, hält `navigator.wakeLock` den Bildschirm an. Vorher sperrte sich das Handy beim Nachdenken von selbst, das zählte als Verlassen (häufigster Fehlauslöser).
  - **`pagehide`** zieht nicht mehr sofort ab (z. B. versehentliches Neuladen per Herunterziehen). Die Zeit wird in `localStorage` (`quiz.away.<code>`) gemerkt; bei der Rückkehr zählt der Abzug nur, wenn jemand länger als 3 s weg war.
  - Test: `node docs/tools/anticheat-test.js` (Benachrichtigung, 1,5 s weg, 4 s weg, schnelles Neuladen, Schließen und Wiederkommen).
- **Neu (04.12.2026): Anti-Cheat bei Handy-Benachrichtigungen & Schätzfragen-Slider verbessert (kein SQL nötig).**
  - **Anti-Cheat auf Touch-Geräten (iPhone/Android):** Eingehende Push-Benachrichtigungen lösen nur `window.blur` aus, ohne die Seite auszublenden – auf Touch-Geräten zählt jetzt nur noch echtes Verlassen von Tab/App (`visibilitychange` ab 1,2 s inkl. Zeitprüfung bei Rückkehr, sowie `pagehide`). Auf Desktop-Geräten greift `window.blur` weiter gegen Split-Screen/zweites Fenster (mit 2 s Puffer).
  - **Schätzfragen ohne „Mitte-stehen-lassen“-Abkürzung:** Der Slider startet am linken Rand (`—`, Knopf *„Erst Slider bewegen“* zunächst inaktiv) und gibt erst nach aktiver Bewegung bzw. Tippen auf `−`/`+` frei. Alle 5 Schätzfragen in `quizzes/allgemeinwissen-gen-z.json` sowie die Beispiele in Editor/CSV/KI-Prompt nutzen asymmetrische Skalen (Lösungen bei ~26–28 % bzw. ~74–76 % statt in der Mitte). Cache-Versionen aktualisiert (`--quiz-css: 24`, `CSS_NEED = "24"`, `?v=20261204c`).
- **Neu (04.12.2026): Schätzfragen am Slider (`t: "est"`), algorithmische Code-Animationen (`fx.js`) & Gen-Z-Quiz (25 Fragen). SQL muss in Supabase ausgeführt werden** (`supabase/quiz.sql`, wiederholbar). `quiz_answer` berechnet bei `t = 'est'` nach jeder Abgabe die kleinste Abweichung im Raum neu und setzt `ok = true` ausschließlich für den/die nächsten Tipp(s) (verliert jemand die Führung, wird auch ein eventueller Aufholbonus dieser Frage zurückgesetzt). Neue Dateien: `fx.js` (Canvas-2D-Engine) und `quizzes/allgemeinwissen-gen-z.json`. Cache-Versionen aktualisiert (`--quiz-css: 23`, `CSS_NEED = "23"`, `?v=20261204b`).
- **Neu (04.12.2026): Fertiges Quiz „Simple Past – Englisch A2–B1“ (15 Fragen) & eigener Bereich „Fertige Quizze laden“ (kein SQL nötig).** Neue Quiz-Datei `quizzes/simple-past.json` (11 Mehrfachauswahl- + 4 Kurzantwort-Fragen mit deutschem Lösungsfeedback, Unterthemen und direktem Lernraum-Link für den Lernzettel); in `quiz.js` über `READY_QUIZZES` und das neue Akkordeon `#dReady` gemeinsam mit `quizzes/sechseck-sozialpolitik.json` per 1-Klick-Knopf ladbar (`?v=20261204a`).
- **Neu (03.12.2026): Nach dem Quiz weiterspielen + Portal-Labor + Vertikales Space-Invaders-Level (kein SQL nötig).** Rein clientseitig in `quiz.js`, `game.js` und `quiz.css` (`--quiz-css: 22`, `CSS_NEED = "22"`, `?v=20261203a`): Umschalter **🏁 Rennen live** / **🐴 Weiterspielen** in der Fertig-Ansicht (mit weiterlaufendem Live-Polling und sauberem Wechsel zur Siegerehrung), zusätzlicher Knopf **🐴 Hürdenritt weiterspielen** am Quiz-Ende, Level 3 **Portal-Labor** (Blau→Orange Teleport-Portale) und Level 5 **Galaxis** (vertikaler Space-Invaders-Shooter mit Space-Pferd, Auto-Laser, 3-fach-Laser-Boost und dynamischen `◀ Links · ⚡ Boost · ▶ Rechts`-Knöpfen).
- **Neu (01.12.2026): Hürdenritt 2.0 (kein SQL nötig).** Rein clientseitig in `game.js` und `quiz.css` (`--quiz-css: 21`, `CSS_NEED = "21"`, `?v=20261201b`): echtes Multitouch + Arcade-Knöpfe unter dem Spielfeld, aktivierbarer ⚡-Boost (+42 % Tempo, 2× Punkte), 6 Welten (neu: Wüste & Vulkan), weicher 6-Bänder-Himmel, Combo-System, Boost-Ringe, Sturzflug-Stampfer gegen Kisten und lokal freischaltbare Skins.
- **Neu (01.12.2026): Anti-Cheat. SQL muss in Supabase ausgeführt werden** (`supabase/quiz.sql`, wiederholbar). Neue Spalten `quiz_rooms.anticheat` (Standard `true`) und `quiz_players.penalties` (Standard `0`) sowie die Funktionen `quiz_set_anticheat` und `quiz_penalize`. Keine neuen personenbezogenen Daten (nur ein Punktabzug-Zähler am Spitznamen, verschwindet nach 24 h mit dem Raum). Ohne das SQL funktioniert der Anti-Cheat-Knopf bzw. der Punktabzug auf dem Server noch nicht.
- **Neu (28.11.2026): Spiel-Paket. SQL muss in Supabase ausgeführt werden** (`supabase/quiz.sql`, wiederholbar). Neue Spalte `quiz_rooms.game_event` und Funktion `quiz_game_rush` für „Goldrausch für alle“. Ohne das SQL läuft alles, nur der Goldrausch-Knopf meldet einen Fehler. Test und Screenshots: `node docs/tools/spiel-screenshots.js`.
- **Neu (25.11.2026): Fragetyp Zahl. SQL muss in Supabase ausgeführt werden** (`supabase/quiz.sql`, wiederholbar). Neue Hilfsfunktionen `quiz_num_cands` und `quiz_num_ok`, `quiz_answer` bewertet Fragen mit `t: "num"`. Ohne das SQL würden Zahlenantworten auf dem Server meist als falsch gewertet. Datenformat: `{ "t": "num", "q": "…", "a": 1250.5, "d": 0.01, "dp": false, "unit": "€", "e": "…" }` (`d` = erlaubte Abweichung, `dp: true` = Abweichung in Prozent). Keine neuen personenbezogenen Daten.

![Rennen mit Rechenaufgaben am Beamer](img/18-zahl-lehrer-rennen.jpg)

- **Neu in dieser Version: SQL muss einmal ausgeführt werden.** Die ganze Datei `supabase/quiz.sql` im Supabase-SQL-Editor ausführen (sie ist wiederholbar). Sie ergänzt Zeitlimit (`time_limit`, `started_at`, `quiz_set_time`) und die Schnelligkeit (`lt`) in den Abfragen. Ohne dieses SQL laufen Quiz und Spiel weiter, nur das Zeitlimit und die Schnelligkeit bei Gleichstand fehlen.
- Dateien: `quiz.js` (Ansichten, Demo-Backend), `fx.js` (Typesafe-Micro-FX: Pixelwolke, Konfetti, Punkte), `race.js` (Rennbahn), `ceremony.js` (Siegerehrung), `game.js` (Spiel), `quiz.css`.
- Neue Screenshots für dieses Dokument entstehen mit Playwright im Demo-Modus (siehe `docs/LIVE-QUIZ.md`).

> **Projektregel:** Zu jeder Änderung am Live-Quiz gehört, dass dieser Beipackzettel mit aktuellen Screenshots mitgepflegt wird.
