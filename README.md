# Fuerteventura Drohnenkarte

ENAIRE-Zonen, Wetter, Wind, Spots, Offline-Karte und Push-Warnungen für Fuerteventura.

## Mein Plan (lokal auf dem Gerät)

Über **📋 Mein Plan** gibt es drei lokale Planungsbereiche:

- **🚲 E-Bike**: eigene Basis (Karte, Standort oder Kartenmitte), Akku-Reichweite, Reisegeschwindigkeit und Reserve; berechnet E-Bike-Routen, Fahrzeit, Höhenmeter und eine Reichweiten-Ampel pro Spot.
- **📅 Tage**: Reisezeitraum, Merkliste, besuchte Spots, Tageszuordnung, Flugfenster pro Spot/Tag und Tages-Tour.
- **📍 Jetzt**: Spot-Ranking nach Wind, Regen, Sicht, Tageslicht, ENAIRE-Lage und E-Bike-Fahrzeit.

Alle persönlichen Eingaben (Basis, Einstellungen, Merkliste, Tagesplan, Routen-Cache) bleiben ausschließlich im `localStorage` des jeweiligen Geräts. Es werden keine persönlichen Daten im Quellcode gespeichert, und geteilte Routenlinks enthalten nie die private Basis. Für die Routenberechnung werden Koordinaten an FOSSGIS/OpenStreetMap und Open-Meteo gesendet.
