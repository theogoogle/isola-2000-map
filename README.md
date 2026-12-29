# Isola 2000 in 3D

Interactive 3D ski map of Isola 2000 with live GPS. The map is in `index.html`; it installs as an app and works offline (`manifest.webmanifest`, `sw.js`).

- Terrain, building heights, forest: IGN (RGE ALTI, BD TOPO)
- Pistes, lifts, roads, summits: © OpenStreetMap contributors (ODbL)
- 3D: three.js r128 (MIT)

Opening status comes from the resort bulletin twice a day in season (09:05 and 12:05 Paris time): `.github/workflows/bulletin.yml` writes `status.json` on the `data` branch. Not for navigation or avalanche decisions.

The app is built from `source/`, which it shares with [tignes-val-disere-map](https://github.com/theogoogle/tignes-val-disere-map). See `CLAUDE.md`.
