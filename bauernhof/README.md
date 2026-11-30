# Mein Bauernhof

Ein 3D-Bauernhof-Spiel im Browser (three.js, WebGPU mit WebGL2-Fallback). Dieselbe Figur und dieselbe Welt wie
„Mein erstes Spiel“ – aber ohne Häuser und Handwerk: nur Wiesen, Wald, Hügel, Kühe, Schafe und Pferde.

## Starten

```bash
npm install
npm run dev
```

Dann http://127.0.0.1:5173/ öffnen und ins Bild klicken.

## Spielen

Du startest mit 150 Münzen und einem fertigen Stall (2 Hühner, 1 Schaf, 1 Pferd).

| Taste | Aktion |
|---|---|
| Maus | lenken (ins Bild klicken) |
| W / Shift+W / Leertaste | gehen / sprinten / springen |
| **B** | Menü: Stall bauen, Feld anlegen, Tiere kaufen, Saatgut wählen |
| **F** | beim Stall: Eier, Wolle, Milch, Dünger einsammeln und verkaufen · beim Feld: säen / ernten |
| **E** | aufs Pferd steigen / absteigen (W/S, A/D, Shift = Galopp) |
| **G** | beim eigenen Pferd (oder im Sattel): Pferd ausrüsten |
| N · T | Wetter wechseln · +2 Stunden |

- **Ställe** werden direkt vor dir gebaut (Platz lassen!). Die Tiere liefern von allein:
  - Stall: 200 Münzen, 6 Tiere
  - Grosser Stall: 600 Münzen, 14 Tiere
  - Gestüt: 700 Münzen, nur Pferde, 8 Plätze, mehr Dünger – aus zwei Pferden wird nach einer Weile ein Fohlen
- **Hofladen** (300 Münzen): holt Waren aus den Ställen in der Nähe (bis 70 m) und verkauft sie mit 30 % Aufschlag.
  Mit F leerst du die Kasse.
- **Tiere**: Huhn 30, Schaf 80, Schwein 110 (Trüffel), Kuh 150, Lama 190 (Lamawolle), Pferd 250 Münzen. Sie kommen in den nächsten Stall mit freiem Platz.
- **Pferde-Ausrüstung** (G): Schabracke (6 Farben), Sattel (englisch/Western), Zaumzeug mit Zügeln, Brustgurt und Halsband mit Glocke oder Blumenkranz, 25–130 Münzen. Einmal gekauft, kannst du sie jedem Pferd anlegen. Wird mit dem Hof gespeichert.
- **Felder** (40 Münzen): Weizen, Mais, Karotten, Erdbeeren oder Kürbisse säen, warten, ernten.
- Steigst du ausserhalb des Stalls vom Pferd, bleibt es dort – es gehört dir weiter und du kannst es wieder reiten.
- Der Hof wird automatisch im Browser gespeichert.

Andere Welt: `?seed=42` an die Adresse anhängen.

## Lizenzen

Alle 3D-Modelle sind CC0 – Details in [`public/models/LIZENZEN.txt`](public/models/LIZENZEN.txt).

## Neu: Fahrzeuge, Füttern, Einfangen

- **Start**: Du hast keinen Stall mehr. Zuerst mit **B** einen Stall bauen (200 Münzen).
- **Einfangen (C)**: Wilde Kühe, Schafe und Pferde in der Nähe (6 m) kommen kostenlos in den nächsten Stall mit Platz.
- **Füttern**: Tiere brauchen Futter, sonst liefern sie nichts. Heu kaufen (B, 5 Ballen = 60 Münzen) oder auf Feldern Weizen ernten (+1 Ballen). **F** beim Stall füttert und sammelt ein. Ein Ballen = 10 Mahlzeiten, jedes Tier frisst alle 20 s eine.
- **Traktor** (600) und **Pickup** (900) im Menü kaufen, **E** zum Ein-/Aussteigen, W/S Gas, A/D lenken, Shift schneller. Der Traktor erntet reife Felder, über die er fährt, und sät sofort die gewählte Frucht neu.
