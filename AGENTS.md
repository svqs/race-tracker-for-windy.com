# AGENTS.md: start here

This is the entry point for anyone (human or agent) changing **racetrack**, a Windy.com plugin that follows one sailor
live on the map during a race. The first race is Milan Koláček in the Route du Rhum 2026 (start 1 November 2026).

racetrack is spotlog's sibling: the same build and the same phone behaviour, but its own look (Windy's greys and
orange, the boat photo behind the panel; owner's decision). For phone behaviour, do what spotlog does
(`../spotlog-Windy.com-plugin`, its `docs/decisions.md`).

**Reviewing or testing?** [docs/plugin.md](docs/plugin.md) explains the whole plugin; [docs/testing.md](docs/testing.md)
lists every test scenario and the checks to do by hand in real Windy.

## What it does

- **Map:** the track so far (black line; start green, finish blue), the boat (a black Class40 seen from above with a white
  edge, turned to its course, in a live blue ring with a soft pulse; the ring turns grey when the tracker is quiet or the race
  is over; owner's pick, 2 Nov). It shrinks as the map zooms out: 20, 16, 13 px wide (zoom 7+, 5–6, below 5; a class
  rt-zmid / rt-zfar on the map container), and phones draw it one step smaller (16, 13, 11), then a black tag (on the boat's right;
  on its left when Windy's wind arrows at the boat point right, so it never covers them; `tagSide()` checks every second,
  measuring the arrows from the boat: Windy's marker box sits 100 px left of its point): the
  athlete's photo, the name, the speed, the rank, the flag, start and finish, and a dotted great-circle line to the finish.
  Tapping the boat or its tag: desktop shows Find Milan's page, pans the boat to the middle (same zoom) and opens
  Windy's point forecast there on its Wind tab; phones open the forecast. There is no card on the map (owner's decision).
- **Boat photos** (race.json, all optional): `athlete.background` (`data/boat-bg.jpg`, upright) behind the whole panel,
  fading to grey; the cards are dark glass (Windy's darkest greys, see-through and blurred, no colour added; a darker tint was too dark); text right on the photo is white and the grey labels near-white (owner's picks, 29 Oct). Two more ideas are built but switched
  off: `athlete.cover` fills the top card (logo row and numbers on glass), `athlete.boatPhoto` sits behind "The boat".
- **Name and logo:** "Race Tracker" (owner, 29 Oct; it was "Racetrack"), in Bariol Regular, no sparkle. The code keeps the id
  `racetrack` (`windy-plugin-racetrack`, `/racetrack`); the repository is `svqs/Race-Tracker-for-Windy.com`. The font file isn't in the plugin
  yet: `node scripts/embed-logo-font.mjs <bariol regular .woff2>` adds it; until then it shows where Bariol is installed.
- **Panel:** who and which race, three numbers (speed, to finish, time at sea), all in the top bar: full width, flush to the panel's top and corners,
  staying put while the panel scrolls (desktop); then ONE row of three buttons that
  are also the pages (owner's decision, 29 Oct: no separate tabs, no Forecast button):
  **Find Milan** → Now page + the map goes to the boat; **Whole race** → Track page + the map shows the race;
  **Follow Milan** → the Follow page: his social media (`athlete.links`), others to follow (`follow` in
  race.json: Windy.com) and the race website, nothing else (owner's decision, 29 Oct). Now: "Conditions right now" (three numbers: wind, gusts, waves, a small label above
  each, nothing else), the athlete's newest YouTube video right under it, only once there is one (desktop: thumbnail and play
  button first, YouTube's player only on play, its own title bar was too big; phones: a link "Watch video updates from
  the boat" to the newest video in the playlist on YouTube, because YouTube's player refuses some phone setups, error 153; owner, 31 Oct;
  race.json `videos`, or found by the update-track Action (scheduled every 15 min) from race.json `youtube`: data/videos.json), "Things to look out for" (Windy layers, one line each, a tap switches Windy's map; lines from
  `src/lib/layers.ts` + copy.ts, changeable in race.json `watch`), the boat's numbers. Windy's own point forecast is
  open below the map (desktop), on its Wind tab; the map is on Wind whenever racetrack opens (owner, 30 Oct).
  Phones: the same three buttons in the bar; each opens its page in the panel and moves the map above it
  (Find: never closer than zoom 7, or Windy switches to its outdoor map; owner, 31 Oct).
- **Phases:** before the start (countdown, wind at the start, the course; the boat where it is now, no track), racing (live), quiet (no position for
  3 hours: the boat turns grey; the Now page only ever says when the last position came, no other notes), finished or retired (race time, sailed, average).
- **Data:** two JSON files in this repository, read by everyone. See [docs/data.md](docs/data.md).
- **Ranking** (owner, 2 Nov): `scripts/fetch-ranking.mjs`, a step of update-track, reads Milan's rank in his class from
  the official tracker's current report into `data/ranking.json` (only opens the map when versions.txt says there's a
  new report). Shown only while racing: a soft orange pill "8th of 49" next to the name (drops to its own line on
  narrow phones; it opens the race tracker in a new window), and "8th" in the boat's tag on the map (owner's picks, 2 Nov). The plugin reads the file next to race.json
  like videos.json (optional; anything odd, or a status other than RAC, shows nothing).
- **Race tracker link** (owner, 2 Nov): a quiet underlined line at the very end of Find Milan's page, "See the whole fleet
  on the Route du Rhum tracker" (race.json `official.name`; never the word "official"), no arrow, opens a new window.
- **Videos** (owner, 2 Nov): an upright video (a Short) is 150 px wide on the left with its title beside it, at the top; a wide one
  is full width with the title under it. Earlier videos: a short list with small thumbnails (64 x 36) that scrolls inside
  the card (about two and a half rows), so the card never grows. Phones keep the single link to YouTube.
- **Windy's wind marker** (its point forecast on the Wind tab draws, where it is, a 200 px white circle with the unit
  and one arrow per model; `.ww-marker`, `.ww-marker__circle`, `.ww-marker__arrow`, checked on windy.com 2 Nov): the
  circle is hidden while Race Tracker is open (a style added on open, removed on close), the arrows stay (owner, 2 Nov).
- **YouTube's player** is loaded larger and shrunk to fit (1.4x wide, 2x upright), so its own buttons and title come out
  smaller; YouTube's player can't be styled from outside (owner, 2 Nov).
- **Speed** matches the organisers' tracker (checked 2 Nov 15:00 UTC: theirs 15.7 kn, heading 295°; ours 15.5 kn, 296°).
- **Forecast never closes the plugin** (bug, 2 Nov): Windy's rqstOpen of a bottom-pane plugin (the forecast) closes
  everything in the right-hand pane; racetrack opens the forecast with `plugins.detail.open({ params })` instead (desktop).
- **Whole race** opens the track page only; it doesn't move the map (owner, 2 Nov).
- **Race tracker backup** (owner, 16 Nov; YB sent nothing 7 Nov 05:00–8 Nov 04:00 and from 12 Nov 21:00 UTC):
  `scripts/fetch-track.mjs` fills every hole in the feed of over 90 minutes, and a feed quiet for over 90 minutes, with
  the organisers' map's positions (every 15 minutes), each marked `"src": "official"`, never within 30 minutes of a feed
  position; the feed stays first. A feed that fails is fine when the backup fills in; the map unreadable never stops the
  feed. Repository variable `OFFICIAL_BACKUP=off` switches it off. No plugin release needed (data only).
- **Live race since 2 Dec: Koen Darras** (owner): `data/race.json` is Koen's (the teaser until his start is confirmed),
  with `"feed": "off"` because the Actions variables still hold Milan's YB feed (remove it once Koen's tracker is set).
  Milan's Route du Rhum is kept in `data/archive/milan-rdr-2026/` (race, track, ranking, videos, photos); `npm start`
  still makes its made-up day 4 from there. `npm run start:real` shows the live data (Koen) in developer mode.
- **Koen's feed: the support boat's Actisense gateway** (owner, 8 Dec): race.json `"feed": { "type": "actisense",
  "device": "W2K-348447" }` (beats the YB variables), token in the secret `ACTISENSE_TOKEN`; `scripts/actisense.mjs`
  decodes PGN 129029/129025/129026 from ActisenseCloud's raw blocks, one position per 5 minutes, cursor in
  `data/actisense.json`. See docs/data.md, "The boat's own gateway".
- **The private test plugin** (owner, 8 Dec; 1.2.13): "Race Tracker (test)", `windy-plugin-racetrack-test`, private
  (not in Windy's gallery; installed by its link: windy.com/plugins → Load plugin directly from URL). Same code, built by
  `npm run build:test` (scripts/build-test.mjs writes the test name into src/pluginConfig.ts for the build and puts it
  back), reads `data/test/race.json`: the support boat's real data (Actisense, `"from": "oldest"`), shown as a crossing
  Galicia → Tenerife with the dashboard. publish-plugin has an `edition` choice (public / test). `npm run start:test`
  serves it to developer mode with the live test data. The public plugin and `data/race.json` are untouched.
- **Measured on the boat** (owner, 8 Dec; dashboard, test plugin): track points can carry the boat's own readings
  (`tws`, `twd`, `gust`, `hdg`, `stw`, `sea`; knots, degrees, °C), kept by readTrack as `on`. Quiet
  (owner 14 Dec, after red, white, blue and green felt chaotic): the words, a little weather station
  (`src/ui/Station.svelte`) and the arrows in the labels' grey (`--rt-onBoardText`, `--rt-onBoardIcon`); colour only where the
  boat's wind is opened: its line in sky blue (`--rt-onBoard` #62b6f0), a filled blue "On board" button
  (`--rt-onBoardButton`) and its row in the hover tag: wind and gust tiles show the measured value ("on board"; waves "forecast"), an "On the boat" row
  ("Live" in green with a soft pulse; wind from, sea, boat speed; opened, owner's pick A of 14 Dec: the big number with
  "now · last reading", "Gusts up to", the last 24 hours averaged over an hour every half hour of the boat's own time
  in sky blue with the gusts dotted, drag or hover along it and the number, arrow, time and gusts follow, let go and it's
  back to now; then speeds, heading, sea),
  the measured line for the last day before "now" in the wind and gusts charts, and each day's wind in Whole route.
  Only while a reading is under 90 minutes old; without readings nothing changes.
- **Boat first, then Koen** (owner, 8 Dec; 1.2.14): with readings from the boat, Find's page is two cards: "The boat"
  (route ring without a "from to" title, wind / gusts / waves, "Live" readings) and, a little apart, the athlete's own
  ("Koen · updated 13:00": the last 7 days, today, on the kite; his own device will sync at the end of the day, for now
  worked out from the boat's track). The wind chart: the measured line (solid sky blue, soft fill) is the main one, the models
  dashed from the day before to days ahead, a row of arrows under it (measured before now, then the first model; a
  model's chip picks that model for the row, its line and the big number), and the hover tag lists on board first,
  then each model, each with an arrow. `ModelLine.dirs`, `src/ui/ModelChart.svelte`.
- **Windy internal-tools touches** (owner, 11 Dec; 1.2.16): "Things to look out for" lines start with a round tinted
  icon per layer (`src/ui/LayerIcon.svelte`, colours `LAYER_TINTS` in theme.ts), everywhere the list shows; the
  dashboard's section names are quiet grey with a coloured status at the right ("The boat" · green "live · 8 min ago",
  "Koen" · yellow "updated 13:00").
- **The chart in Windy's medium grey** (owner, 11 Dec; 1.2.19): theme.ts `CHART_TONE` = 'dark' (the compare-forecasts
  greys; 'light' and 'black' kept). It starts where the models start, so every line runs from the left edge (the boat's
  readings before that are kept in track.json, not drawn). Day names stay at the left while their day is in view. No
  chips under the chart: the model is picked in the "All models" menu above it (next to the days menu); a picked model
  gets its row of Windy's coloured wind cells (every 6 hours, arrow and number); the hover tag carries each model's wind
  and arrow. The measured line is solid sky blue, the models dashed in colour.
- **Koen's cause** (Koen's team, 28 Dec; test plugin first): race.json `athlete.mission` ("Kitesurf for Clean Water",
  after the tagline or on its own line, theme.ts `MISSION_STYLE`) and `athlete.donate` { label, url } ("Support clean
  water", a white button with a blue drop, `src/ui/Donate.svelte`): on the Follow page first, in the teaser before who
  to follow, and where theme.ts `DONATE_IN` says. Owner's pick B (29 Dec): the mission on its own line under the
  tagline and a small button in the top card ('top', 'follow'; 'find' puts a card at the end of Find's page).
- **Koen Darras draft** (owner, 1 Dec): `data/drafts/koen/` (race.json, empty track.json) for his Atlantic Kite
  Crossing (Tenerife → Martinique, target 3 Jan 2027). The live plugin still reads Milan's `data/race.json`; preview the
  draft in the sandbox with `?draft=koen`. Switching over: docs/data.md, "Following someone else".
- **The teaser** (owner, 2 Dec; 1.2.11): race.json `teaser` while the start isn't confirmed: one short article instead of
  the pages (eyebrow, `soonTitle`, lead, video, a route ring with the distance and `facts`, `sections`, the weather list
  without boxes, who to follow, a footer); no page buttons, no numbers in the top card; phones get one button
  (`actTeaser`). `athlete.tagline` ("Windy athlete") sits under the name. Koen's draft has it. Design for the live version
  (Dashboard B) is in the Koen canvas artifact, not built yet.
- **The live dashboard** (owner's Dashboard B, 2 Dec; 1.2.12): race.json `"layout": "dashboard"` once the race is on
  (Koen's has it). Find's page becomes tiles that open where they are: the route (ring, Sailed / To go / Halfway; opened:
  a timeline to drag him back through the days, the map follows), wind / gusts / waves (opened: ECMWF, GFS, ICON lines
  and their average, like Windy's comparison, 5 or 10 days), the last 7 days (circles, bigger the further he got), today
  and time on the kite (sun time where he is). Whole route lists every day. `src/ui/Dash.svelte`, `ModelChart.svelte`,
  `src/lib/days.ts`, `sun.ts`. Try it: `npm run start:koen-live` (Koen on day 12, made-up positions, kiting by day).
- **A start window** (race.json `start.confirmed: false`): no countdown; "Leaves around" the target day and the
  distance in the top bar, and a card titled `soonTitle` ("Soon over the Atlantic" for Koen) with `soonText`; it stays
  before the start, whatever the time or positions, until race.json says `confirmed` (with the real time).
- **Wording per athlete** (race.json `words`, copy.ts keys only): e.g. Koen's "The route" / "Whole route", "The crossing
  hasn't started yet", "Crossing time". The panel takes them straight from race.json; other parts via the words store.
- **Saharan dust** (`dustsm`) is one of the layers race.json `watch` can use.
- **Official tracker check** (race.json `official`, carto.routedurhum.com, `scripts/official.mjs`): holds back positions
  the organisers' map doesn't show yet. SWITCHED OFF on 1 Nov (commented out in `scripts/fetch-track.mjs`); the owner
  turns it back on from 2 Nov afternoon. The track starts at the start either way.

## Ground rules (from Sophia, the owner, a designer at Windy)

- **Phone behaviour is spotlog's**: a compact bar in Windy's pane, pages open in a panel that rises over the map.
  **The look is racetrack's own** and should feel native to Windy. Don't change the UI unless asked.
- **Words** live in `src/lib/copy.ts`; **colours, sizes and map marks** in `src/lib/theme.ts` (`--rt-*` variables).
  Names of people, races and places come from `data/race.json`, never from the code.
- **No symbols that need explaining**; casual, friendly, plain wording; numbers are never cut off on phones.
- **Units:** speeds are m/s inside (the files have knots), distances km inside; shown in the viewer's own Windy units
  (`@windy/metrics`, updated on `metricChanged`; owner's decision, 29 Oct: no units option in racetrack). Boat speeds in
  Beaufort show in knots.
- **Secrets:** `WINDY_API_KEY` and `TRACK_FEED_PASSWORD` live only in GitHub Actions secrets.
- **Publishing** (`publish-plugin` workflow or `scripts/publish.sh`): only when the owner asks for it.
- **Versions:** bump `version` in both `package.json` and `src/pluginConfig.ts` for every change you ship.

## Commands

| What | Command |
|---|---|
| Work on it live in Windy (sample race, rebuild on save, https://localhost:9999/plugin.js) | `npm start`, see [README.md](README.md) |
| Koen mid-crossing on the live dashboard (made-up day 12, with made-up readings from the boat) | `npm run start:koen-live` |
| The private test plugin: build · served to developer mode with the live data/test/ | `npm run build:test` · `npm run start:test` |
| Build `dist/plugin.js` + `.min.js` | `npm run build` |
| Everything (lint, types, version pair, unit checks, data and feed scenarios, data files, build) | `npm run check` |
| Data scenarios (loading the files, good and bad) · feed scenarios (the Action's tracker reader) | `npm run test:fetch` · `npm run test:feed` |
| Browser scenarios (the plugin in the sandbox: racing, quiet, offline, broken data, live updates, phones…) | server on :8765, then `npm run test:scenarios` |
| Check the data files | `npm run test:data` |
| Sandbox: fake Windy + the real plugin | `npm run sandbox`, then http://localhost:8765/harness/index.html (`?scenario=` racing, quiet, before, finished, retired, empty, messy, live, slow, broken, offline, cached, nophoto, real) |
| One-file sandbox (`harness/sandbox.html`) | `npm run build && python3 harness/assemble.py` |
| Screenshots of every screen, desktop and phones 320–430 px | server on :8765, then `npm run test:screens` |

## Where things are

```
src/plugin.svelte        the whole app: phone bar + panel, top card, the three buttons and pages, map, Windy's forecast, data refresh
src/ui/                  Stats (photo, name, flag + three numbers), Conditions (three numbers on Now), icons
src/lib/athlete.ts       the round photo (initials underneath) and the flag
src/ui/application.less  the panel's styles (--rt-* variables from theme.ts)
src/lib/source.ts        where the data lives (DATA_URL), fetching, the last copy kept in the browser
src/lib/data.ts          reading race.json and track.json (everything from outside is checked here)
src/lib/race.ts          phase, speed, course, distance to the finish, time at sea; the track list
src/lib/forecast.ts      Windy's forecast where the boat is (ECMWF wind, ECMWF/GFS waves)
src/lib/map/             the race on the map
data/                    race.json and track.json (the live data)
scripts/fetch-track.mjs  the tracker feed → track.json, never ahead of the official map (scripts/official.mjs)
scripts/fetch-videos.mjs YouTube playlist/channel → videos.json (both run by .github/workflows/update-track.yml)
scripts/check-data.mjs   checks the data files (Action, validate workflow, npm run test:data)
cloudflare/trigger/      Cloudflare Worker that starts update-track every 5 min (GitHub's own schedule is unreliable); not part of the plugin, see its README
harness/                 fake Windy (mock-windy.js), sandbox page, screenshots, browser scenarios (test-scenarios.py)
scripts/test-*.mjs       unit checks, data scenarios (test-fetch), feed scenarios (test-feed)
docs/                    plugin.md (the whole plugin, for reviewers), testing.md (every scenario), data.md (the files)
```

## Windy's point forecast and layers

No look-alike forecast tables (owner's decision). racetrack opens Windy's real point forecast (`rqstOpen 'detail'`)
at the boat, where Windy always shows it: below the map (desktop, on its own when racetrack opens and on Find Milan).
It opens it again at each new position (more than 500 m on). Owner's decision, 30 Oct: it used to be moved into the
Now page; it's below the map now (full width, Windy's own place, no unsupported tricks).

- **Wind tab:** whenever racetrack opens it, Windy's forecast shows its Wind tab (owner's rule: the wind arrows).
  Windy ignores `display` when opening and keeps the last tab picked, so racetrack clicks Windy's own Wind tab
  (`.switch__item` whose text is Windy's word `trans.t.WIND`, so any language) once the box is there (`windTab()`).
  Following the boat doesn't touch the tab the viewer picked. If Windy changes that row, the forecast just keeps its tab.
- **Elsewhere:** it stops following when Windy's forecast is opened somewhere else; the Now page then shows
  "Back to Milan" (and Find Milan brings it back too). Phones never open it on their own (Show, or tapping the boat).
- **Layers:** racetrack sets Windy's layer to Wind (`store.set('overlay', 'wind')`) when it opens. "Things to look out
  for" switches it (`showLayer`) and shows which one is on (`store.on('overlay')`); switching pages leaves it alone.
- The code is the "Windy's own point forecast" block in `src/plugin.svelte`, and `src/lib/layers.ts`.

## Unverified in real Windy

- Checked on windy.com (29–30 Oct): `rqstOpen detail` opens it, `pluginOpened 'detail'` fires, `plugins.detail.node`
  is the box, opening it pans the map; `display` is ignored and the last tab stays; clicking its Wind
  `.switch__item` works; `store.set('overlay', …)` works for wind, gust, waves, pressure, currents, currentsTide; Windy
  pads outside plugins' desktop panels 25 px (`#plugin-<name> .plugin__content`, racetrack overrides it).
  Not yet checked inside the plugin in developer mode: the whole flow, and following the boat.
- `fitBounds` with `paddingTopLeft` / `paddingBottomRight` (standard Leaflet; Windy's map is Leaflet).
- The dashed line (`dashArray`) on Windy's map.
