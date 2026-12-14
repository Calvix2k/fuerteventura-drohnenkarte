# Fuerteventura Drohnenkarte

ENAIRE-Zonen, Wetter, Wind, Spots, Offline-Karte und Push-Warnungen für Fuerteventura.

## Mein Plan (lokal auf dem Gerät)

Über **📋 Mein Plan** gibt es vier lokale Planungsbereiche:

- **🚲 E-Bike**: eigene Basis (Karte, Standort oder Kartenmitte), Akku-Reichweite, Reisegeschwindigkeit und Reserve; berechnet E-Bike-Routen, Fahrzeit, Höhenmeter und eine Reichweiten-Ampel pro Spot.
- **📅 Tage**: Reisezeitraum, Merkliste, besuchte Spots, Tageszuordnung, Flugfenster pro Spot/Tag und Tages-Tour.
- **📍 Jetzt**: Spot-Ranking nach Wind, Regen, Sicht, Tageslicht, ENAIRE-Lage und E-Bike-Fahrzeit ab Basis – dazu das beste Flugfenster für morgen und übermorgen sowie GPS-Status (Fix, Genauigkeit, Alter, Höhe/Tempo) und der NOAA-Weltraumwetterindex Kp als GNSS-Störungshinweis. Die Satellitenanzahl ist im Browser/iOS nicht verfügbar.
- **📦 Offline**: Offline-Paket-Check (App-Shell, Kartenkacheln, Wetterstand, Planung) sowie lokaler Export/Import der Planung als JSON.

Alle persönlichen Eingaben (Basis, Einstellungen, Merkliste, Tagesplan, Routen-Cache) bleiben ausschließlich im `localStorage` des jeweiligen Geräts. Es werden keine persönlichen Daten im Quellcode gespeichert, und geteilte Routenlinks enthalten nie die private Basis. Für die Routenberechnung werden Koordinaten an FOSSGIS/OpenStreetMap und Open-Meteo gesendet.

## Spots

Neben den bisherigen Spots sind drei bike-taugliche Nord-Spots ergänzt: **Majanicho – Fischerbucht**, **Lajares – Lavafeld** und **Costa de Lajares**. Die **Nazi-Villa (Villa Winter)** bei Cofete ist als Sehenswürdigkeit auffindbar – sie liegt im Naturpark Jandía (ENP) und ist kein Drohnenspot.
