# Ski maps: Isola 2000 and Tignes – Val d'Isère

**Standing rule from the owner: every change asked for on one ski map goes to both, in all four places** (two GitHub Pages apps, two Claude artifacts), unless he says it is for one resort only.

Both apps are built from `source/` in this repository. `index.html`, `sw.js` and `version.json` at the root of each repository are build output: never edit them by hand.

- `source/core/`: shared code (`app.js`, `index.html`, `pages.js`, `sw.js`). Write features here once. `⟦name⟧` marks a value that differs per resort.
- `source/resorts/<isola|tignes>/`: `slots.json` (the values) and the map data.
- Browser storage keys start with `⟦id⟧-`, because both apps live on the same address and would otherwise overwrite each other. The same goes for service worker caches.

## Making a change
1. Clone both `theogoogle/isola-2000-map` and `theogoogle/tignes-val-disere-map` and pull the latest.
2. Edit `source/core/` (or a resort's `slots.json` or data).
3. `python3 source/build.py --private PRIVATE.json --repos <isola clone> <tignes clone>` writes both sites and `source/out/<resort>/claude/`.
4. `python3 source/test.py FOLDER`, where FOLDER holds copies of both sites. It fails on any page error.
5. Push both repositories, then publish `index.html`, `app.js` and any changed data to both Claude artifacts: "Isola 2000 in 3D" (`a7d3d859-add1-45d3-b113-8cd14e072a33`) and "Tignes and Val d'Isère in 3D" (`4a6d45d0-dc6c-474e-9f8f-ad9814c41a5d`).

## Privacy
This repository is public. The chalet's street address must not be in it. The private Isola artifact shows it: its `private.json` file holds the values to pass to `--private`. Never commit that file.

## Opening status
The app reads the resorts' bulletin pages live, through the public page reader r.jina.ai (the pages refuse direct reading by other sites): when it opens, when you come back to it after 20 minutes, and with Refresh. `python3 source/test_live.py FOLDER` tests this.

If that fails it uses `status.json` on the `data` branch, written by `tools/bulletin.mjs` and `.github/workflows/bulletin.yml`, which are separate in each repository. GitHub's timer proved unreliable (about one run a day, hours late), so this copy is only a fallback. A change to the page format must be made in `source/core/app.js` and in both `tools/bulletin.mjs`.
