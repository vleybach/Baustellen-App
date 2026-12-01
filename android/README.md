# Baustelle als Android-App

Eine kleine Android-Hülle um die Web-App (https://vleybach.github.io/Baustellen-App/).
Sie kann zusätzlich Mails mit Empfänger und Anhang vorbereiten, Dateien teilen und in „Downloads“ speichern.

- Gebaut wird automatisch bei GitHub (`.github/workflows/android.yml`), Ergebnis im Branch `apk-build` (unsigniert).
- Signiert wird außerhalb von GitHub mit einem privaten Schlüssel, der nicht im Repository liegt.
- Die fertige App liegt unter `download/Baustelle.apk`.
