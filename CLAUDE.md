# MySuperSkis: one app, six resorts

The owner named the app MySuperSkis on 30 December 2026. The repository keeps its first name because the address of the installed app depends on it.

Isola 2000, Auron, La Colmiane, Valberg, Tignes – Val d'Isère and Flachau (Snow Space Salzburg + Shuttleberg). The list at the top of the panel switches resort, and the app reopens on the last one.

**Standing rule from the owner: every change asked for on one ski map goes to all resorts, in all places,** unless he says it is for one resort only.

Where it lives:
- `theogoogle.github.io/isola-2000-map/`: the one app. Isola at the root, the others in `auron/`, `colmiane/`, `valberg/`, `tignes/`, `flachau/`.
- `theogoogle.github.io/tignes-val-disere-map/`: the older Tignes app, kept working. Its list opens the one app.
- Claude artifacts: "MySuperSkis" (`a7d3d859-add1-45d3-b113-8cd14e072a33`, all resorts, was Isola only) and "Tignes and Val d'Isère in 3D" (`4a6d45d0-dc6c-474e-9f8f-ad9814c41a5d`).

All of it is built from `source/` in this repository. `index.html`, `sw.js`, `version.json` and the resort folders at the root are build output: never edit them by hand.

- `source/core/`: shared code (`app.js` with `air.js`, `sun.js`, `lifts.js`, `weather.js`, `gaze.js`, `turn.js`, `diary.js`, `route.js` and `after.js` put in at the `/*<name.js>*/` marks, all in one scope, so names must not clash; `index.html`, `pages.js`, `sw.js`, `loader.html` for the artifact). Write features here once. `⟦name⟧` marks a value that differs per resort. Many lines are very long: never add a `//` comment in the middle of one.
- `source/resorts/<r>/`: `slots.json` (the values) and the map data. For auron, colmiane, valberg and flachau, `slots.json` is written by `source/data/slots.py`: edit that, not the json.
- Browser storage keys start with `⟦id⟧-`, because all apps live on the same address. Ticks and favourites are therefore shared between the older Tignes app and the one app.

## Making a change
1. Clone both `theogoogle/isola-2000-map` and `theogoogle/tignes-val-disere-map` and pull the latest.
2. Edit `source/core/`, `source/data/slots.py` (then run it) or a resort's data.
3. `python3 source/build.py --private PRIVATE.json --repos <isola clone> <tignes clone>` writes both sites, `source/out/claude/` and `source/out/tignes-claude/`.
4. Copy both sites into a FOLDER, then `python3 source/test_all.py FOLDER` (six resorts, desktop and phone, switching), `python3 source/test_offline.py FOLDER` and `python3 source/test.py FOLDER`. They fail or print PAGE ERROR on any page error.
5. Push both repositories, then publish `source/out/claude/` and `source/out/tignes-claude/` to the two artifacts.

## Adding a resort
`source/data/`: `config.py` (official names, colours, bulletin keys, planner settings), then `bake.py RESORT RAW`, `plan.py RESORT`, `views.py RESORT RAW`, `lifts.py` (seats, bubbles, button or T-bar, tunnels), `wide.py` (mountains around the map), `food.py RAW.json` (food and WC), in that order, then `slots.py`. RAW holds elevation and map extracts (IGN RGE ALTI and BD TOPO in France, OpenStreetMap, Terrain Tiles in Austria), which are not in the repository. Add the id to `RES` in `build.py`, `RESORTS` in `core/app.js`, the redirect in `build.py` and the list in `core/loader.html`.

## Correcting a piste by hand
`source/data/redraw.py` redraws pistes that OpenStreetMap has wrong and works out their figures and the ski plans again. Isola, 2 January 2027: Levant, Louveteau and Chapelle follow the official map. Running `bake.py` or taking new OpenStreetMap data brings the old lines back, so run it again after that.

## Privacy
This repository is public. The chalet's street address must not be in it. The private Isola artifact shows it: its `private.json` file holds the values to pass to `--private`. Never commit that file.

## Opening status
Where each resort's status comes from (`bulletins` in the slots, readers in `core/app.js`):
- Isola, Tignes, Val d'Isère, Valberg: Lumiplan pages.
- Auron: the resort's own bulletin, a one-page Calaméo document shown on hiver.auron.com/bulletin-des-pistes/ (`readCalameo`, book id in the slots). It is posted the afternoon before, so from mid-afternoon it shows the next day. The table is real text; a few ticks sit in the background picture and are looked up there by colour. If it fails: skipass.com, pistes only (`nolifts`: lift status shown as not published).
- La Colmiane: a daily picture. `readPicture` reads the ticks at fixed places, after checking the coloured letters beside each row. If the layout changes it fails and the last bulletin stays.
- Flachau: snow-space.com/openlifts, which also gives the valley and mountain snow depths.

The app reads the resorts' bulletin pages live, through the public page reader r.jina.ai (the pages refuse direct reading by other sites): when it opens, when you come back to it after 20 minutes, and with Refresh. `python3 source/test_live.py FOLDER` tests this.

If that fails, Isola and Tignes use `status.json` on the `data` branch, written by `tools/bulletin.mjs` and `.github/workflows/bulletin.yml`, which are separate in each repository. GitHub's timer proved unreliable (about one run a day, hours late), so this copy is only a fallback. A change to the page format must be made in `source/core/app.js` and in both `tools/bulletin.mjs`.

The box at the bottom of the map (`#key`: bulletin time, colours, Refresh) closes with its cross and comes back with the i (`keyOn`, `shutKey`, `ski-key` in the browser, for all resorts). The i has an orange dot when the bulletin is old. `python3 source/test_key.py FOLDER` tests this.

## My place
`placeHome`, `findPlace` and `homeForm` in `source/core/app.js`. The pin is set by tapping the map or by address: data.geopf.fr (IGN, French addresses) and nominatim.openstreetmap.org (hotels, residences, Austria), only when Find is pressed. `towns` in the slots lists the communes added to a French address that is not found on its own. Kept in the browser only (`⟦id⟧-home`), never in this repository. The Claude artifacts can't fetch, so they offer the pin only. `python3 source/test_home.py FOLDER` tests this.

## Snow cover and weather
The ground is painted from Météo-France's off-piste snow depths, given at 1,500, 2,000 and 2,500 m on north and on south slopes (`snowDepth`, `snowCover`, `paintSnow` in `source/core/app.js`). The depth needed for full cover (14 cm north, 30 cm south) was set to match the skiable limits in the bulletin of 30 December 2026.
- Depths: the Alti-Mag massif page through r.jina.ai. Avalanche risk and skiable limits: `static.avalanche.report/eaws_bulletins` (regions FR-23 Mercantour for the four southern resorts, FR-06 Haute-Tarentaise, AT-05-12 for Flachau). Read when the app opens, at most every 3 hours.
- `snow0` in each `slots.json` holds the starting figures. The Claude artifacts can't fetch, so they show only these.
- `python3 source/test_snow.py FOLDER` tests this and the Weather tab.

## Planned lifts
`next` in each `slots.json` lists lifts due to be replaced, removed or added, each with a source link. They show under "Planned lifts" in the Lifts tab and on the lift's own card; `tag` also puts a label on the map. Researched by hand on 29 and 30 December 2026: when updating, change `checked` in the slots. Nothing was found for La Colmiane and Valberg. `python3 source/test_next.py FOLDER` tests this.

## Lifts
`source/core/lifts.js`: one small model per kind, drawn in pools. Full detail within 900 m of the camera, a few boxes beyond that; pylons thin out with distance (`thinLifts`). Lifts stand still and empty at night. `source/data/lifts.py` adds `occ` (seats), `bub`, `dt` (p button, t T-bar, r rope), `tun`, `tr` to `resort.json`: run it again after `bake.py`.

## Sky, sun and shade
- `air.js`: sun, moon and stars from the date and the resort's position (sun within 0.02° of NREL's algorithm). `weather.js`, `setAir()`: the one place that sets all light, from the shown time and the weather.
- The sky (`air.js`): `airLut` works out the clear-sky colours for the sun's height (scattering, haze, ozone); the dome, stars, moon and cloud layer are drawn in that order. `planetAt` gives Venus, Mars, Jupiter and Saturn. Moon and planets are within 0.15° of astropy. On the map the sky tips with the camera and the sun and moon are drawn lower than they are (`lower`), so that they stay in sight; in the sky view everything is at its true height.
- `gaze.js`: the sky view (`startGaze`), from the top of an open lift near the middle of the map or from My place, with the day's paths of sun and moon and the mountains around (`farM`, from `wide`); and the sun and moon pointers (`stepTips`).
- `sun.js`: `castFor` sweeps the terrain away from the sun, after the wider terrain (`wide` in `resort.json`: 160 m cells, 20 km around, from Terrain Tiles by `source/data/wide.py`). `sunny` answers for one point; `sunCurve` gives a piste's sun hours. Everything is shown in resort time (`TZ`).
- The slider sets `off`, in minutes from now, up to 12 h each way. 0 is live.
- The play button beside the slider (`startPlay` in `weather.js`) runs from the shown time to +12 h at 30 minutes a second. Between two forecast hours the weather is mixed (`blend`), and `#wcap` says what is shown. `python3 source/test_play.py FOLDER` tests this.
- Clouds: `AIR.cloud` is the share of the sky covered at the shown time (null when unknown or switched off), `AIR.beam` how much direct sun is left: at 0 no shadow is cast. `cloudAt` gives the hours of a piste card. Percentages stay the geometry; the text says when clouds hide the sun.
- Open-Meteo: `readWx` asks for the bottom, middle and top of the lifts, now and by the hour. `wxFor` picks the hour shown. `digest` finds the rain and snow limit from the wet-bulb temperature. The Claude artifacts can't fetch, so they show sun and shade but no weather.
- `python3 source/test_sky.py FOLDER` tests all this against separate calculations. `window.__now` sets the clock in tests.

## Share of the resort skied
`pctText` and `doneHTML` in `source/core/app.js`: ticked pistes over all mapped pistes (open or not), in total under the resort’s name and by colour in the Pistes tab. `openDone` gives the same for the pistes open or due to open in the bulletin, when it is not out of date. By number of pistes, not length. `python3 source/test_pct.py FOLDER` tests this.

## Recording the day
`source/core/diary.js`. Off until asked for with the red button, and for one day at a time (`ski-rec` in the browser's storage holds the date, for all resorts).
- `meFix` hands every accepted position to `noteFix`. `guess` names the piste or lift: from the direction of travel when moving, from distance when standing still (never near the chalet or buildings). It must give the same answer for 3.5 seconds, except when the phone is put away after one look. If two fit, it asks.
- `⟦id⟧-log` holds the days: kind, name, first and last time seen, and whether this entry set the tick. No positions are stored. Lift ticks are in `⟦id⟧-rode`, piste ticks in `⟦id⟧-done`.
- On a recorded day the app looks for the position by itself when opened, if the browser already allows it, without keeping the screen on.
- In simulated 8-second looks on every lift and piste, 1% or fewer were wrong in each resort. Never tested on real skis when written.
- `python3 source/test_day.py FOLDER` tests this, the compass and the switches in the panel.

## Compass
`source/core/turn.js`: the needle makes the map follow the phone's direction and tilt; a second tap faces north. A one-finger drag stops it. Phones without a compass, computers and the Claude artifacts just face north. `toast` (short messages at the top of the map) is here too.

## Get me home and the way there
`source/core/route.js`. Buttons on the map, "Way home from the bottom" on a piste card, "Show the way" on food, WC and best-run cards.
- `getNet` turns pistes (12 m steps), link paths and lifts into a network once; `search` is a least-trouble search that keeps the clock; `findWay` adds the start (`startsAt`), the walk at the end (`goalAt`) and the reasons when there is no way; `stepsOf` gives the steps in the format of the ski plans, so `setPlan` and `playLoop` draw them.
- Uses only what is open (`st`), respects No tire-fesses, and avoids pistes above the chosen level (`ski-level` in the browser, for all resorts, blue at first) unless nothing else leads there. Paces and queues are those of the plans.
- Closing times (`hoursOf`): the bulletin, else `trip.hours` in the slots (La Colmiane, Flachau: general hours, checked 31 December 2026, set in `slots.py`), else a careful guess. 10 minutes are kept in hand (`SAFE`).
- Cabins and the funicular may be ridden down as a last resort; the card says to ask first.
- `homeCheck` warns once when the last lift home is near. Only while the app is open with the position: a web app can't do it when closed.
- Beuil-les-Launes has no mapped way to Valberg and back, so the app says there is none.

## Best run, snow guess, food and WC
`source/core/after.js`.
- `snowRun` steps through the last 49 hours of the forecast for the upper and the lower half of a piste: melt water, refrozen ice and new snow, from the wet-bulb temperature, sun on that slope (`beamOn`), clouds, snowfall and grooming. The constants were set by hand to give sensible answers in eight kinds of weather, not fitted to measurements. The words are in `SNOWS`.
- `bestRuns` scores open pistes up to the level for sun, snow, not skied yet, level, length and distance, and drops those from which home can no longer be reached. Outside lift hours it answers for the next morning.
- `food` and `wc` records in `resort.json` come from OpenStreetMap by `source/data/food.py` (its text gives the query). Run it again to update, change the date in `after.js` and `index.html`, then `slots.py`; for Isola and Tignes set the size in `js.json` by hand.
- `python3 source/test_way.py FOLDER` tests this and the ways.
