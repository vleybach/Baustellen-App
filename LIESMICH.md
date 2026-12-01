# Baustelle (App)

Eine kleine App für Baustellen. Jede Baustelle ist ein Ordner mit vier Reitern:
- **Infos:** Name, Adresse, Ansprechpartner, Telefon, Notizen
- **Arbeitszeit:** Datum (heute vorbelegt, änderbar), Beginn, Ende, Pause; Stunden werden automatisch berechnet
- **Tagesbericht:** pro Tag festhalten, was gemacht wurde
- **Material:** Liste, was besorgt werden muss, zum Abhaken

## Datenschutz
- Alle Baustellen-Daten werden nur im Speicher des Handys abgelegt (IndexedDB des Browsers).
- Es gibt keinen Server, kein Konto, keine Cloud und keine Statistik. Die App schickt keine Daten weg.
- Nur wenn du selbst auf „Karte öffnen“ oder „Anrufen“ tippst, wird die Adresse an deine Karten-App bzw. die Nummer an die Telefon-App übergeben.
- Die App-Dateien selbst (dieser Ordner) enthalten keine Daten und müssen einmal über eine https-Adresse geladen werden, damit Android sie installieren kann. Danach läuft sie auch ohne Internet.

## Sicherung
Menü (⋮) > „Sicherung speichern“ legt eine Datei in „Downloads“ ab. Mit „Sicherung einlesen“ holst du sie zurück, z. B. auf ein neues Handy.

## Dateien
index.html, style.css, app.js, sw.js (Offline-Betrieb), manifest.webmanifest (Installation), icons/

## Werkstatt und Kalender
- **Werkstatt:** alle Werkzeuge, Suche, Reiter „Verliehen“, Werkzeug einer Baustelle zuordnen oder verleihen.
- **Kalender:** Termine, Deadlines, Lieferungen. Einzelne Termine lassen sich per Link in Google Kalender eintragen, alle zusammen als .ics-Datei exportieren.
- **Wetter:** freiwillig. Dafür wird nur der gewählte Ort an den Wetterdienst Open-Meteo geschickt, keine anderen Daten.

## Rechnungen
Pro Baustelle können Rechnungen als PDF oder Foto abgelegt werden. Die App liest Firma, Datum, Betrag, Nummer, Fälligkeit und ggf. Zahlungsvermerk direkt auf dem Handy aus (pdf.js und Tesseract, im Ordner `vendor/`, beide Apache-2.0-Lizenz). Es wird nichts verschickt.
