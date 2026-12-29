# The race data

racetrack reads two files from this public repository. Everyone who installs the plugin sees the same data, and
nobody can change it from the plugin. Only people with write access to the repository can.

```
data/race.json    who we follow, the race, start and finish   (changed by hand, once per race)
data/track.json   the positions                               (written by the GitHub Action, or by hand)
```

The plugin reads them from
`https://raw.githubusercontent.com/svqs/Race-Tracker-for-Windy.com/main/data/race.json` (`DATA_URL` in
`src/lib/source.ts`), every 5 minutes while it's open. GitHub caches these files for up to 5 minutes, and the Action
is scheduled every 15 minutes. GitHub only runs schedules on a best-effort basis: on 30 Oct–1 Nov its runs were 3–6
hours apart. So a position shows up anywhere from about 15 minutes to several hours after the boat sent it (see
"How often it runs" below).

## race.json

```json
{
    "athlete": {
        "name": "Milan Koláček", "short": "Milan", "boat": "Class40", "boatName": "", "country": "Czechia",
        "flag": "CZ", "photo": "milan.jpg", "background": "boat-bg.jpg",
        "about": "A few words about him (About tab).",
        "url": "https://his-website.example",
        "links": [{ "label": "Instagram", "url": "https://www.instagram.com/milan_kolacek/" },
                  { "label": "Facebook", "url": "https://www.facebook.com/milankolacekracing" }]
    },
    "race": {
        "name": "Route du Rhum – Destination Guadeloupe 2026", "short": "Route du Rhum 2026",
        "url": "https://www.routedurhum.com",
        "about": "A few words about the race (About tab).",
        "links": [{ "label": "Live tracker", "url": "https://…" }]
    },
    "start": { "name": "Saint-Malo", "lat": 48.68, "lon": -2.02, "time": "2026-11-01T12:02:00Z" },
    "finish": { "name": "Pointe-à-Pitre", "lat": 16.22, "lon": -61.53 },
    "follow": [{ "name": "Windy.com", "links": [{ "label": "Instagram", "url": "https://www.instagram.com/windy_forecast/" },
                                                { "label": "Facebook", "url": "https://www.facebook.com/windyforecast" }] }],
    "watch": [{ "layer": "currentsTide", "phase": "before",
                "text": "Saint-Malo has some of the biggest tides in Europe. At the start they push the whole fleet around." }],
    "status": "racing",
    "endTime": null,
    "source": "Milan’s boat tracker",
    "track": "track.json"
}
```

- Required: `athlete.name`, `start` (name, lat, lon, time) and `finish` (name, lat, lon). Everything else is optional.
- `start.time` is UTC (the `Z`). The Route du Rhum starts at 13:02 in Saint-Malo, which is 12:02 UTC.
- `short` is used on buttons ("Find Milan"). It defaults to the first word of the name.
- `flag` is the two-letter country code (`CZ`). The Czech, French and Slovak flags are drawn; others use the emoji flag.
- `photo` is the athlete's photo on the map and in the panel: a file next to `race.json` (`data/milan.jpg`, square,
  about 200 × 200 px, under 50 KB) or an `https://` address. Until it's there, the initials show. Use a photo the
  athlete or their team has said you may use.
- `background` is a photo of the boat behind the whole panel (`data/boat-bg.jpg`, upright, about 540 × 1200 px,
  under 100 KB). Leave it out for a plain grey panel. Two more are possible: `cover` (a landscape photo filling the top
  card, `data/boat.jpg`) and `boatPhoto` (behind "The boat" on the Now page). The same rules as `photo` for all three.
- The Follow page shows `athlete.links` (their social media), then each entry of `follow` ("Follow Windy.com"), then
  the race website (`race.url`, `race.links`). Nothing else from `about` is shown there at the moment.
- `watch` changes "Things to look out for" on the Now page (Windy layers, one line each, a tap switches the map).
  Without it racetrack shows its own four for the phase: Wind, Waves, Pressure and Tidal currents before the start, then
  Wind, Waves, Pressure and Ocean currents. Each entry replaces the line of its layer, or adds the layer at the top
  (at most four show). `layer` is one of Windy's: `wind`, `gust`, `waves`, `swell1`, `pressure`, `currents`,
  `currentsTide`, `rain`. `phase` (optional): `before` (only before the start) or `racing` (from the start on). `{short}`
  in a line becomes the athlete's short name. Lines up to 160 characters. Write a new one any time during the race,
  e.g. `{ "layer": "pressure", "phase": "racing", "text": "A big low crosses the fleet on Tuesday." }`.
- **Videos** show on Find Milan's page, under "Conditions right now", once there is one (none: no card). Two ways,
  both without publishing the plugin:
  - automatic: `"youtube": { "playlist": "PL…" }` (Milan: `PLKGh7_gk-WF8`, "Milan Koláček at Route du Rhum 2026" on Windy's channel) (or `{ "channel": "UC…" }` / `{ "channel": "@handle" }`). The
    update-track Action reads YouTube's public feed on every run (see "How often it runs") and writes new videos to `data/videos.json`
    (only videos from a week before the start on; `"since"` changes that). A playlist is best: only what you add to
    it shows. Shorts are found and play upright.
  - by hand: `"videos": [{ "url": "https://youtube.com/shorts/…", "title": "Reefing for the night", "date": "2026-11-03T18:00:00Z" }]`.
    Any YouTube link works (watch, youtu.be, shorts, live); `"vertical": true` for an upright video posted as a normal one.
  The newest plays; up to three earlier ones are listed under it. Phones show a link to the newest video on YouTube
  instead (YouTube's player refuses to play inside some phone setups).
- `official` is the organisers' tracker (`url`, and `boat`: its number there, Milan's is 59). The update-track Action
  reads it and never publishes a position the official map doesn't show yet (`scripts/official.mjs`); its log compares
  our track with theirs. If the official map is down for long, set the variable `OFFICIAL_CHECK` = `off`.
- When the race is over, set `"status": "finished"` (or `"retired"`) and `"endTime": "2026-11-14T03:20:00Z"`.
  The plugin then shows the race time instead of the live numbers.
- Links must start with `https://`. `url` is the main website (shown first, as "Website" or "Race website"); `links`
  adds more. Without a `label`, Instagram, Facebook, X, YouTube, LinkedIn, TikTok and Strava are named from the address.
- The start and finish coordinates are approximate (the start line is off Saint-Malo, the finish line is off
  Pointe-à-Pitre). Check them against the race's sailing instructions.

## track.json

```json
{
    "updated": "2026-11-03T08:15:00Z",
    "points": [
        {"t":"2026-11-01T12:30:00Z","lat":48.70,"lon":-2.15,"sog":9.8,"cog":285},
        {"t":"2026-11-01T12:45:00Z","lat":48.72,"lon":-2.31,"sog":10.4,"cog":280}
    ]
}
```

- `t` time (UTC), `lat`, `lon` are required. `sog` (speed in **knots**) and `cog` (course in degrees) are optional.
  Without them, racetrack works them out from the positions before.
- The order doesn't matter. Duplicates, positions in the future and jumps faster than 50 knots are dropped.
- One position per line keeps the file small and every update easy to read in the history.
- `"src": "official"` marks a position from the organisers' race tracker, added by the backup when the feed has a hole
  of over 90 minutes (see `scripts/fetch-track.mjs`). The plugin treats it like any other position.

## Updating the track automatically

`.github/workflows/update-track.yml` is scheduled every 15 minutes (see "How often it runs" below). It runs `scripts/fetch-track.mjs`, which reads the
tracker's feed, **adds** the new positions (it never removes any), checks both files with `scripts/check-data.mjs`,
and commits only when something changed. A file that fails the check is never committed.

Set the feed in the repository: **Settings → Secrets and variables → Actions**.

| Name | Kind | Value |
|---|---|---|
| `TRACK_FEED_TYPE` | variable | `yb` (YB / YellowBrick), `inreach` (Garmin MapShare KML feed) or `json` (a list of positions) |
| `TRACK_FEED_URL` | variable | YB: the tracker's public map page (Milan: `https://my.yb.tl/oceancall/`); inReach: `https://share.garmin.com/Feed/Share/<MapShare name>` |
| `TRACK_FEED_EVENT` | variable | YB only, optional: the event number; without it YB's default event is used (Milan: 17480) |
| `TRACK_FEED_SPEED` | variable | YB only: the speed unit in YB's answer, `kn` (default), `kmh` or `ms` |
| `TRACK_FEED_PASSWORD` | secret | only if the feed has a password |

Without `TRACK_FEED_TYPE` the Action does nothing, and the track is updated by hand.

### The boat's own gateway: ActisenseCloud (Koen, from 8 Dec 2026)

Koen's support boat has an Actisense W2K-2 gateway that uploads the boat's NMEA 2000 network to ActisenseCloud. In
race.json:

```json
"feed": { "type": "actisense", "device": "W2K-348447" }
```

This comes before the variables above (which still hold Milan's YB tracker). The token goes in the **secret**
`ACTISENSE_TOKEN` (ActisenseCloud console, https://app.acti-cloud.com/console → Settings → API Tokens; it starts with
`at_`). `scripts/actisense.mjs` reads every block that reached the cloud since the last run (the first run: the newest
50), takes the position (PGN 129029 with GPS time, or 129025) and the speed and course (129026), and keeps one position
per 5 minutes (one an hour until 6 hours before the start). The last block read is kept in `data/actisense.json`, so
the backlog the gateway uploads after a time offline comes in too. ActisenseCloud keeps raw data for 7 days.

Each position also carries what the boat's instruments measured in those 5 minutes (when they did): `tws` true wind
speed (knots, over the ground: worked out from the apparent wind, the heading and the course and speed), `twd` where it
comes from (°), `gust` the strongest of those minutes (knots), `hdg` heading (° true), `stw` speed through water
(knots), `sea` sea temperature (°C). The dashboard shows them (AGENTS.md, "Measured on the boat").

Koen's race.json has this feed with `"from": "oldest"` (owner, 29 Dec: one plugin, the live dashboard): the first runs
read everything ActisenseCloud still keeps, 3000 blocks (about two days) a run; the cursor is in data/actisense.json. The
private test plugin that read `data/test/` until 29 Dec is gone; its track and cursor moved to data/.

On the boat: upload every 60 seconds while moving (console → the device → Configuration), and a micro SD card in the
W2K-2 so it keeps days of data while offline (Actisense support, 8 Dec 2026). API: https://app.acti-cloud.com/swagger.

### How often it runs

The schedule is `7,22,37,52 * * * *`: every 15 minutes, at minutes 7, 22, 37 and 52. GitHub starts scheduled runs on a
best-effort basis and delays or drops them under high load, which GitHub says includes the start of every hour; round
minutes are where most people schedule. With the first schedule (`*/15`) the first nine runs, 30 Oct 19:37 to 1 Nov
07:52 (GMT+1), were 3 to 6 hours apart. Moving to quieter minutes may help, but nothing in GitHub guarantees it.

- **Check it** on the repository's Actions tab: the times of the runs are the real rhythm. A green run only means
  nothing crashed: open its "Copy new positions" step, which says `Added N positions`, `No new positions.` or
  `No feed set` (the variables above are missing).
- **Why it matters:** racetrack turns the boat grey when its newest position is older than 3 hours, so a long gap
  between runs looks like a quiet tracker.
- **Run it now:** Actions → update-track → Run workflow (it also starts on its own schedule).
- **A reliable timer** (deployed 1 Nov 2026): `cloudflare/trigger/` is a small Cloudflare Worker that asks GitHub's
  `workflow_dispatch` API for a run every 5 minutes, which doesn't depend on GitHub's schedule. It uses a GitHub token
  that can only run workflows, kept as a secret in Cloudflare. Steps and how to turn it off:
  [cloudflare/trigger/README.md](../cloudflare/trigger/README.md). GitHub's own schedule stays as a backup; the
  workflow's `concurrency` setting queues overlapping runs.

**Milan's boat has a YB (YellowBrick) tracker.** The `yb` reader asks YB's map service for the positions behind the
tracker's public page (the same ones its map shows: time, lat, lng, speed, course). Two things to check on the first
run, against the YB page itself, because YB doesn't document this publicly: that the speeds match (if they're off by
×1.85, set `TRACK_FEED_SPEED` to `kmh`), and that the times match. If Milan's team has a YB Pro account with API
access, that works too: send the details and a reader for it is a small change. Don't take positions from the
official race tracker without the organiser's permission.

## Updating the track by hand

1. Open `data/track.json` on github.com and click the pencil.
2. Add a line before the `]`: `{"t":"2026-11-03T14:00:00Z","lat":45.12,"lon":-9.87},` (mind the commas: every line
   except the last ends with one).
3. Commit. The `validate` workflow checks the file; a red ✗ means the file needs fixing.

## A start that isn't fixed yet

`"start": { …, "time": "2027-01-03T08:00:00Z", "confirmed": false }`: the time is the target. Until `confirmed` is
`true`, the plugin stays before the start whatever the clock or the positions say: no countdown, "Leaves around" the
target day, and a card with `soonTitle` / `soonText` (change them in `words`). Once the athlete has really left, set the
real `time` and `"confirmed": true` (or remove `confirmed`).

## A teaser before the start (1.2.11)

While the start isn't confirmed, an optional `"teaser"` turns the panel into one short article instead of the usual
pages (no Track or Follow page, no numbers in the top card; phones get one button, `actTeaser`):

```json
"teaser": {
    "eyebrow": "Coming in January",
    "lead": "Koen Darras wants to be the first person to cross the Atlantic on a kite. …",
    "facts": [{ "label": "Leaves", "value": "Second half of January" }, { "label": "Support boat", "value": "Windfall" }],
    "sections": [{ "title": "Why the Atlantic", "text": "…" }, { "title": "A day on the board", "text": "…" }],
    "footer": "Keep Race Tracker in your plugins: the day {short} leaves, his live track shows up right here."
}
```

The page: the eyebrow, `soonTitle`, the lead, the newest video (if there is one), a ring with the distance start to
finish and the `facts` next to it, the `sections`, "Things to look out for" (`watchTitle` in `words` renames it), then
the athlete's links and `follow`'s, and the footer. It disappears by itself once `start.confirmed` is true.
`athlete.tagline` ("Windy athlete") is one short line under the name, on every page.

## Wording for one athlete

`"words": { "actWhole": "Whole route", "soonTitle": "Soon over the Atlantic", … }` changes any phrase in
`src/lib/copy.ts` by its key, for this race only. `{short}`, `{place}`, `{day}` are filled in where copy.ts fills them.
Unknown keys are ignored.

## Drafts

`data/drafts/<name>/` holds a race that isn't live yet (its own race.json and track.json). The plugin never reads it;
the sandbox shows it with `?draft=<name>` (e.g. http://localhost:8765/harness/index.html?draft=koen).

## Following someone else

1. Copy the draft over: `data/drafts/<name>/race.json` → `data/race.json` (athlete, race, start, finish, status
   `racing`), with any photos next to it.
2. Empty `data/track.json` (`"points": []`), and delete `data/ranking.json` and `data/videos.json` (the old race's).
   Without `official` in race.json there's no ranking and no race tracker backup; without `youtube`, no videos.
3. Set the new feed in the repository's Actions variables. Until there is one, `"feed": "off"` in race.json stops
   the Action from reading the old race's feed into the new track; remove it once the new feed is set.
   (Done for Koen on 2 Dec 2026: Milan's race is in `data/archive/milan-rdr-2026/`, `"feed": "off"` until Koen's
   tracker is known; Milan's feed was YB, `TRACK_FEED_TYPE` `yb`, still set in the variables. Koen's feed is the
   boat's Actisense gateway, set in race.json itself: see "The boat's own gateway" above.)
4. Change the plugin's `title` and `description` in `src/pluginConfig.ts`, bump the version and publish.
   Only the title in Windy's plugin list needs a new version; the plugin reads everything else from `race.json`.
   (A plugin that knows `start.confirmed` and `words`, 1.2.10 or later, must be published before a race that uses them;
   `teaser` and `athlete.tagline` need 1.2.11.)
