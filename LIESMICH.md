# Baustellen-App (Version 1)

Eine kleine App zum Anlegen von Baustellen mit Name, Adresse, Ansprechpartner, Telefonnummer und Notizen.

## Datenschutz
- Alle Baustellen-Daten werden nur im Speicher des Handys abgelegt (IndexedDB des Browsers).
- Es gibt keinen Server, kein Konto, keine Cloud und keine Statistik. Die App schickt keine Daten weg.
- Nur wenn du selbst auf „Karte öffnen“ oder „Anrufen“ tippst, wird die Adresse an deine Karten-App bzw. die Nummer an die Telefon-App übergeben.
- Die App-Dateien selbst (dieser Ordner) enthalten keine Daten und müssen einmal über eine https-Adresse geladen werden, damit Android sie installieren kann. Danach läuft sie auch ohne Internet.

## Sicherung
Menü (⋮) > „Sicherung speichern“ legt eine Datei in „Downloads“ ab. Mit „Sicherung einlesen“ holst du sie zurück, z. B. auf ein neues Handy.

## Dateien
index.html, style.css, app.js, sw.js (Offline-Betrieb), manifest.webmanifest (Installation), icons/
