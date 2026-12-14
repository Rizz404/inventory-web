# inventory-web: bundle report

Measured with `npm run build` on 2026-12-14 (Vite 8, production). Sizes are minified, gzip in brackets.

## Loaded on every page

| Chunk | Size | Contents |
|---|---|---|
| `index` | 227 kB (72 kB) | React, TanStack Router/Query, i18next, English strings, API client, app shell |
| `index.css` | 38 kB (8 kB) | Tailwind output |
| Fonts | 68 kB | Archivo (latin + latin-ext); B612 Mono loads with the first code on screen |

Indonesian (`id`, 27 kB / 10 kB) and Japanese (`ja`, 32 kB / 11 kB) strings load only when that language is chosen. Before this pass all three languages were in `index` (572 kB, over Vite's 500 kB warning).

## Loaded on demand

| Chunk | Size | Loaded by |
|---|---|---|
| `ResourceInsights` (Recharts) | 476 kB (133 kB) | `/insights/*` statistics pages |
| `xlsx` (SheetJS 0.20.3, vendored) | 488 kB (160 kB) | Opening an Import dialog |
| `LeafletMap` + CSS | 150 kB + 15 kB (44 kB + 6 kB) | Location map, coordinate picker, scan map |
| `bwip-js` (Data Matrix only) | 139 kB (53 kB) | Asset form preview, duplicate wizard |
| `zxing_reader.wasm` + reader | 959 kB + 45 kB (419 kB + 14 kB) | Starting the camera on `/scan` |
| Route chunks | 1–20 kB each | Each page (TanStack Router auto code splitting) |

The wasm is served from the app's own origin (nginx serves `application/wasm`), not from a CDN. Leaflet tiles come from `tile.openstreetmap.org`.
