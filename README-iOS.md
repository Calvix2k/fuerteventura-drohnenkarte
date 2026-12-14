# FV Drohnen als iOS-App (unsignierte IPA)

Diese Anleitung beschreibt, wie die Fuerteventura-Drohnenkarte als iOS-App gebaut und mit einer **kostenlosen Apple ID** auf dem eigenen iPhone installiert wird. Es wird nichts veroeffentlicht und es fallen keine Kosten an.

## 1. IPA bauen (automatisch auf GitHub)

Der Workflow `.github/workflows/ios-ipa.yml` baut bei jedem Push auf `main` (und manuell ueber **Actions -> iOS IPA bauen -> Run workflow**) automatisch eine unsignierte IPA:

1. GitHub-Repository oeffnen.
2. Reiter **Actions** -> **iOS IPA bauen** -> den neuesten erfolgreichen Lauf anklicken.
3. Unten bei **Artifacts** die Datei **FVDrohnen-unsigned-ipa** herunterladen.
4. Die ZIP-Datei entpacken. Darin liegt **FVDrohnen-unsigned.ipa**.

Die IPA ist absichtlich **unsigniert**. Signiert und installiert wird sie auf dem Windows-PC mit Sideloadly und der eigenen Apple ID.

## 2. Auf dem iPhone installieren (Windows + Sideloadly)

Voraussetzungen:

- Windows-PC mit Internet und USB-Kabel
- iPhone mit aktivierter Apple ID (2-Faktor-Authentifizierung ist ok)
- [Sideloadly](https://sideloadly.io/) (kostenlos) und die Apple-Geraetetreiber (iTunes bzw. "Apple Geraete" aus dem Microsoft Store)

Schritte:

1. iPhone per USB anschliessen und auf dem iPhone **"Diesem Computer vertrauen"** antippen.
2. Sideloadly starten, die Datei **FVDrohnen-unsigned.ipa** hineinziehen.
3. Als Apple ID die eigene kostenlose Apple ID eintragen.
4. **Start** klicken. Falls nach einem Passwort gefragt wird: bei 2FA ein App-spezifisches Passwort auf [appleid.apple.com](https://appleid.apple.com) erzeugen und in Sideloadly verwenden.
5. Nach der Installation auf dem iPhone: **Einstellungen -> Allgemein -> VPN & Geraeteverwaltung -> Entwicklerprofil** (Apple ID) antippen und **Vertrauen** waehlen.
6. Falls iOS nach dem **Entwicklermodus** fragt: **Einstellungen -> Datenschutz & Sicherheit -> Entwicklermodus** aktivieren und das iPhone neu starten.

Danach erscheint **FV Drohnen** mit dem eigenen Icon auf dem Home-Bildschirm.

## 3. Wichtig bei kostenloser Apple ID

- Die App ist **7 Tage** gueltig. Danach startet sie nicht mehr und muss mit Sideloadly erneut installiert/signiert werden. Die IPA bleibt dabei dieselbe.
- Maximal **3 eigene Apps** gleichzeitig pro Geraet.
- Kein automatisches Verlaengern wie bei einem bezahlten Developer Account.
- Optional: **AltStore** kann die App im gleichen WLAN automatisch verlaengern, solange AltServer auf dem PC laeuft.

## 4. App aktualisieren

Die Webseite bleibt die Quelle. Wenn sich `index.html` oder die Web-Dateien aendern und auf `main` gepusht werden, baut GitHub automatisch eine neue IPA. Diese einfach herunterladen und in Sideloadly ueber die alte Installation druecken.

## Technische Details

- Huelle: Capacitor 8 mit Swift Package Manager, Bundle-ID `de.calvix2k.fvdrohnen`, Anzeigename **FV Drohnen**
- Web-Dateien werden im Workflow nach `www/` kopiert und in die App gebuendelt
- Icon und Startbild liegen unter `ios-assets/`
- Der Workflow erzeugt das Xcode-Projekt bei jedem Lauf neu; es muss nicht eingecheckt werden
