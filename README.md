# Levelbande

Eine deutschsprachige Familien-App für Handy und Desktop. Läuft als statische Website auf GitHub Pages. Alle Bilder, Schriften und Skripte liegen im Repository. Keine externen Dienste, kein Konto.

## Start

Im Elternbereich unter **Einstellungen** die beiden Beispielprofile anpassen oder Kinder hinzufügen. Über die drei Punkte einer Karte lässt sich das Profil direkt öffnen. Im Abschnitt **Aufgaben vergeben** ein Kind wählen und eine Aufgabe antippen. Jedes Blatt und jede Heftseite können erneut gebucht werden. Im Verlauf kann die letzte Aufgaben- oder Belohnungsbuchung pro Kind zurückgenommen werden.

* Neue Profile starten mit 30 Minuten, begrenzt durch Level 1. Das Konto lädt in jeder Spielpause um eine Minute je vier Minuten auf. Pausenanteile bleiben bis zur nächsten Gutschrift erhalten, am Limit verfällt die weitere Ladezeit.
* Timer zählen Minuten und Sekunden. Die Uhr läuft auch bei geschlossenem Tab weiter. Ein leeres Konto pausiert automatisch und hat keinen Einfluss auf die XP. Der Timer steuert keine Konsole.
* XP-Schwellen und Attribute gelten für alle Kinder und sind anpassbar. Bonuszeit wird nach einem möglichen Aufstieg gutgeschrieben und bleibt innerhalb des Limits. Auf Level 3 und 5 entwickeln sich die Begleiter.
* Tageskontingente (z. B. Süßigkeiten) können als Attribute angelegt und eingelöst werden. Um Mitternacht werden die Einlösungen zurückgesetzt. Das Zeitkonto wird unabhängig davon weitergeführt.
* In der Kinderansicht sind die Bedienelemente ausgeblendet. Der Wechsel zurück zu den Eltern ist nicht per PIN geschützt.

## Handy und Daten

Über die Glocke Browser-Meldungen erlauben, testen und speichern. Nach Möglichkeit bleibt das Display bei laufendem Timer wach. Betriebssysteme können Seiten im Hintergrund anhalten, Benachrichtigungen verzögern oder Ton und Vibration unterdrücken. Bei geschlossener App ist kein Wecker aktiv. Der Ablauf wird beim nächsten Aufruf erkannt. Für zeitkritische Alarme zusätzlich einen Gerätewecker verwenden.

Die Zustände liegen im lokalen Browserspeicher des jeweiligen Geräts. Die Uhr des Geräts bestimmt die verstrichene Zeit. Keine automatische Synchronisierung über Geräte hinweg. Der Verlauf umfasst bis zu 3.000 Einträge. Vor Löschen der Websitedaten oder Gerätewechsel eine JSON-Sicherung unter **Einstellungen → Lokale Daten** speichern. Backups enthalten persönliche Daten, bitte privat aufbewahren. Websitedaten können auch von anderen Seiten derselben Origin gelesen werden.

## Entwicklung

Kein Build nötig. Mit einem lokalen HTTP-Server im Projektverzeichnis öffnen. Für Service Worker und Systemmeldungen ist HTTPS oder localhost erforderlich. Nach dem ersten vollständigen Laden werden die App-Dateien offline vorgehalten. Bei Asset-Updates die Cache-Version in sw.js erhöhen.

Tests mit Node.js 22 oder neuer über `node --test`. Der Pages-Workflow veröffentlicht nur die App-Dateien bei einem Push auf `main`.

Schrift Nunito (SIL OFL) und Lucide-Symbole, Lizenztexte im Verzeichnis assets. Die Illustrationen wurden für die App generiert.

## Darstellung

Der Sonne-/Mond-Schalter wechselt zwischen heller und dunkler Oberfläche, auch im Kindermodus. Die Auswahl wird lokal gespeichert. Im Kinderprofil können die Begleiter einen eigenen Namen bekommen. Der Timer erscheint als kreisförmige Ausdaueranzeige in einer eigenen Fantasy-Abenteuerkulisse. Die Ausdauer sinkt beim Spielen und regeneriert sich in Pausen. Ein Herzcontainer steht für jedes erreichte Level; der nächste zeigt den XP-Fortschritt. Die Kinderansicht nutzt große Aufgabenbilder und kurze Beschriftungen. Buchungen und Timer-Steuerung bleiben im Elternbereich.


## Attribute und Level

Unter **Einstellungen → Level 0 · Basiswerte** werden Attribute einmal definiert: Name, Typ, Ausgangswert und bei freien Zahlenwerten optional eine Einheit. Die Systemattribute **Max. Ausdauer** und **Regenerationszeit** sind fest mit der Timer-Logik verbunden. Kleinere Regenerationszeiten laden schneller. **Taschengeld** bestimmt die tägliche virtuelle Münzgutschrift. Tageskontingente sind einlösbar und werden täglich zurückgesetzt; freie Zahlenwerte werden als Statuswerte angezeigt.

Level 0 ist ausschließlich die Konfigurationsbasis; alle Kinder starten wie bisher auf Level 1 mit 0 XP. Ein Level speichert nur seine XP-Schwelle und eine Zuordnung von Attribut-IDs zu vorzeichenbehafteten ganzzahligen Änderungen. Ohne Eintrag wird der bisherige Wert übernommen. Effektiver Wert = Basiswert + Summe aller Änderungen bis zum erreichten Level. Beispiel: 60 Min. Basis, Level 2 +15 Min., Level 3 +15 Min. ergeben 60, 75 und 90 Min. Die Änderung eines Basiswerts wirkt auf alle folgenden Level. Ungültige effektive Werte (auch in späteren Leveln) werden beim Speichern abgelehnt. Sinkt das Zeitlimit, wird überschüssiges Guthaben gekürzt.

Vorhandene V1-, V2- und V3-Daten sowie JSON-Sicherungen werden automatisch zu V4 migriert. Absolute Limits werden bei V1 in kumulative Differenzen umgerechnet. Erreichte Werte, XP, Profile, Einlösungen und Timer bleiben erhalten. Die ursprünglichen Browserdaten werden nicht überschrieben; ab der Migration wird der neue Schlüssel verwendet.

## Helden, Herzcontainer und Ausdauer

Ein großer, runder Herzcontainer mit Goldrand, der sich von unten mit Rot füllt, zeigt den Fortschritt zum nächsten Level. Erwachsene sehen weiterhin die XP als Zahl. Aufgabenkacheln zeigen Herzanteile, Ausdaueranteile und farbige Rubine. Die beiden eigens gestalteten Abenteurer haben drei Ausrüstungsstufen; bisherige Begleiternamen werden übernommen. Das Rubinguthaben steht oben beim Helden. Jeder Ausdauerring entspricht 60 Minuten, einschließlich anteiliger Ringe bei einem nicht vollen Stundenlimit. Bis zu vier Ringe wachsen von innen nach außen um den unveränderten ersten Ring; zusätzliche Ringe werden kompakt darunter dargestellt. Nur der gerade aufladende oder verbrauchende Ring pulsiert, bei voller Ausdauer oder reduzierter Bewegung bleibt die Anzeige ruhig. Optional geben Aufgaben Ausdauerfragmente: vier ergeben einen zusätzlichen persönlichen Ring (+60 Minuten Kapazität und Gutschrift, maximal 1440 Minuten gesamte Ausdauer). Standardaufgaben erhalten keine permanenten Fragmente automatisch; Eltern konfigurieren diese ausdrücklich.

## Virtuelles Taschengeld und Laden

- Das Systemattribut Taschengeld bestimmt die tägliche Gutschrift auf das individuelle Rubinkonto. Standard: 30 Rubine bei Level 1, +10 je weiterem Level. Bei der Migration wird mit der heutigen Gutschrift gestartet, nicht rückwirkend für vergangene Tage.
- Aufgaben haben zusätzlich ein konfigurierbares Rubinbonusfeld. Bestehende Aufgaben erhalten einen kleinen Standardbonus anhand ihrer XP. Rubine verfallen nicht um Mitternacht; beim erneuten Öffnen werden fehlende Kalendertage mit der aktuell wirksamen Rate gutgeschrieben.
- Unter **Einstellungen → Belohnungsladen** können Eltern Artikel, Symbole und Preise festlegen, z. B. eine Süßigkeit für 50 oder ein kleines Spielzeug für 300 Rubine. Es handelt sich ausschließlich um virtuelles Geld. 100 Rubine entsprechen 1 € virtuellem Taschengeld. Grün = 10, Blau = 50, Rot = 100, Violett = 200, Gold = 500; kleine Kristalle/Silber = 1/5. V3-Münzwerte einschließlich aller Preise, Guthaben, Boni, Modifikatoren und Buchungen werden einmal mit 10 multipliziert; die Kaufkraft bleibt dadurch unverändert.
- In der Elternübersicht: Rubine manuell hinzufügen/abziehen oder den Laden öffnen und einen Kauf bestätigen. Kinder sehen Guthaben und Artikel, dürfen aber nicht selbst buchen. Preise und tatsächliche Buchungen erscheinen im Verlauf. Die letzte reversible Buchung pro Kind lässt sich rückgängig machen.
- Vorhandene tägliche Belohnungskontingente bleiben unabhängig vom Laden erhalten.

Für zukünftige Entwickler und KI-Agenten: siehe [AGENTS.md](AGENTS.md) und [tests/AGENTS.md](tests/AGENTS.md).
