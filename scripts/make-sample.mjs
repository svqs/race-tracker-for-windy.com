// Writes a made-up race to data/sample/ (day 4 of Milan's Route du Rhum, last position 11 minutes ago), so the plugin has a
// boat and a track to show while you work on it (npm start runs this). data/sample/ is never published or committed.
//   node scripts/make-sample.mjs            day 4, racing
//   node scripts/make-sample.mjs quiet      no position for 5 hours
//   node scripts/make-sample.mjs finished   across the line
//   node scripts/make-sample.mjs draft:koen a draft as it is (data/drafts/koen), e.g. Koen's teaser (npm run start:koen)
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const scenario = process.argv[2] || 'racing';
if (scenario === 'koen-live') {
    // Koen mid-crossing (the live dashboard, race.json "layout": "dashboard"): day 12, made-up kiting days in daylight
    // (two stretches a day with a short break), the last position 8 minutes ago
    const draft = JSON.parse(readFileSync(new URL('../data/drafts/koen/race.json', import.meta.url), 'utf8'));
    const out = new URL('../data/sample/', import.meta.url);
    mkdirSync(out, { recursive: true });
    const now = Date.now();
    const H = 3600e3;
    const NM = [64, 71, 58, 80, 77, 92, 85, 40, 88, 95, 90, 86];
    const R = [[28.4636, -16.2518], [24.6, -19.6], [20.4, -22.6], [17.9, -25.6], [16.9, -28.4], [16.0, -36], [15.0, -50], [14.6037, -61.0742]];
    const rad = d => (d * Math.PI) / 180;
    const km2 = (a, b) => 2 * 6371 * Math.asin(Math.sqrt(Math.sin(rad(b[0] - a[0]) / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2));
    const legs = R.slice(1).map((p, i) => km2(R[i], p));
    const along = k => {
        let i = 0;
        while (i < legs.length - 1 && k > legs[i]) { k -= legs[i]; i++; }
        const f = Math.min(1, k / legs[i]);
        return [R[i][0] + (R[i + 1][0] - R[i][0]) * f, R[i][1] + (R[i + 1][1] - R[i][1]) * f];
    };
    // kiting by day in sun time where he is (morning and afternoon, a short break; a calm day is shorter), the support
    // boat's tracker still sends a position every hour at night; today stops 8 minutes ago, wherever the day is
    const lastT = now - 8 * 60e3;
    const DAY = 24 * H;
    const before = NM.map((_, d) => NM.slice(0, d).reduce((x, y) => x + y, 0) * 1.852);
    const lonOf = d => along(before[d])[1];
    const today = Math.floor((now + (lonOf(11) / 15) * H) / DAY);
    const at = (d, h) => (today - (11 - d)) * DAY + h * H - (lonOf(d) / 15) * H;
    const points = [];
    let km = 0;
    let startTime = 0;
    const push = (t, step) => {
        if (t > lastT) {return;}
        km += step;
        const [lat, lon] = along(km);
        const zig = step ? Math.sin(t / 2.2e6) * 0.05 : 0;
        const kn = step ? (step / 1.852) / 0.25 : 0;
        // the boat's own instruments (made up: trade winds from the east-north-east, warmer water further west)
        const tws = 15 + 4 * Math.sin(t / 9e6) + 2 * Math.sin(t / 2.1e6);
        points.push({ t: new Date(t).toISOString(), lat: +(lat + zig).toFixed(4), lon: +(lon - zig).toFixed(4), sog: +kn.toFixed(1), cog: null,
            hdg: 255, stw: +(kn * 0.95).toFixed(1), tws: +tws.toFixed(1), twd: Math.round(65 + 15 * Math.sin(t / 2e7)), gust: +(tws * 1.25).toFixed(1), sea: +(21 + km / 1500).toFixed(1) });
    };
    NM.forEach((nm, d) => {
        const dayKm = nm * 1.852;
        const calm = nm < 50;
        const morning = calm ? [at(d, 9.5), at(d, 11.3)] : [at(d, 8.67), at(d, 12.17)];
        const afternoon = calm ? [at(d, 12), at(d, 13.7)] : [at(d, 12.58), at(d, 16.5)];
        if (d === 0) {startTime = morning[0] - 20 * 60e3;}
        else {for (let t = at(d - 1, 17.5); t < morning[0]; t += H) {push(t, 0);}}
        const moving = (morning[1] - morning[0]) + (afternoon[1] - afternoon[0]);
        for (const [a, b] of [morning, afternoon]) {
            for (let t = a; t <= b + 1; t += 15 * 60e3) {
                push(t, t === a ? 0 : (dayKm * 15 * 60e3) / moving * (0.85 + 0.3 * Math.abs(Math.sin(t / 5e6))));
            }
        }
    });
    for (let t = at(11, 17.5); t <= lastT; t += H) {push(t, 0);}
    if (new Date(points[points.length - 1].t).getTime() < lastT - 5 * 60e3) {push(lastT, 0);}
    const race = { ...draft, start: { ...draft.start, time: new Date(startTime).toISOString(), confirmed: true }, status: 'racing', layout: 'dashboard', source: 'made-up positions (data/sample, only on this computer)' };
    for (const k of ['photo', 'background', 'cover', 'boatPhoto']) { if (race.athlete?.[k]) {race.athlete[k] = `../drafts/koen/${race.athlete[k]}`;} }
    writeFileSync(new URL('race.json', out), JSON.stringify(race, null, 4) + '\n');
    writeFileSync(new URL('track.json', out), `{\n    "updated": "${new Date(now).toISOString()}",\n    "points": [\n${points.map(p => '        ' + JSON.stringify(p)).join(',\n')}\n    ]\n}\n`);
    for (const f of ['videos.json', 'ranking.json']) {rmSync(new URL(f, out), { force: true });}
    console.log(`Koen mid-crossing (day 12, ${points.length} made-up positions) in data/sample/: open it in Windy's developer mode`);
    process.exit(0);
}
if (scenario.startsWith('draft:')) {
    // a draft race exactly as it is: its race.json and track.json, no made-up positions, no videos or rank of the old race
    const name = scenario.slice(6);
    const dir = new URL(`../data/drafts/${name}/`, import.meta.url);
    const out = new URL('../data/sample/', import.meta.url);
    if (!existsSync(new URL('race.json', dir))) { console.error(`No draft called ${name} (data/drafts/${name}/race.json)`); process.exit(1); }
    mkdirSync(out, { recursive: true });
    const draft = JSON.parse(readFileSync(new URL('race.json', dir), 'utf8'));
    for (const k of ['photo', 'background', 'cover', 'boatPhoto']) { if (draft.athlete?.[k]) {draft.athlete[k] = `../drafts/${name}/${draft.athlete[k]}`;} }
    writeFileSync(new URL('race.json', out), JSON.stringify(draft, null, 4) + '\n');
    copyFileSync(new URL('track.json', dir), new URL('track.json', out));
    for (const f of ['videos.json', 'ranking.json']) {rmSync(new URL(f, out), { force: true });}
    console.log(`Draft ${name} in data/sample/: open it in Windy's developer mode`);
    process.exit(0);
}
// Milan's Route du Rhum (data/archive/milan-rdr-2026): the made-up positions follow its route
const MILAN = '../data/archive/milan-rdr-2026/';
const real = JSON.parse(readFileSync(new URL(`${MILAN}race.json`, import.meta.url), 'utf8'));
const now = Date.now();
const start = scenario === 'finished' ? now - 15.5 * 864e5 : now - 4.3 * 864e5;
const ROUTE = [[48.68, -2.02], [48.78, -2.6], [48.55, -5.4], [46.2, -8.2], [43.4, -10.4], [39.6, -11.8], [34.2, -17.4], [28.6, -21.6], [23.5, -31], [19.6, -43], [17.4, -53], [16.7, -60.4], [16.22, -61.53]];
const rad = d => (d * Math.PI) / 180;
const dist = (a, b) => 2 * 6371 * Math.asin(Math.sqrt(Math.sin(rad(b[0] - a[0]) / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2));
const legs = ROUTE.slice(1).map((p, i) => dist(ROUTE[i], p));
const total = legs.reduce((a, b) => a + b, 0);
const along = km => {
    let i = 0;
    while (i < legs.length - 1 && km > legs[i]) { km -= legs[i]; i++; }
    const f = Math.min(1, km / legs[i]);
    return [ROUTE[i][0] + (ROUTE[i + 1][0] - ROUTE[i][0]) * f, ROUTE[i][1] + (ROUTE[i + 1][1] - ROUTE[i][1]) * f];
};
const iso = t => new Date(t).toISOString();
const until = scenario === 'finished' ? start + 14.2 * 864e5 : now - (scenario === 'quiet' ? 5.2 * 3600e3 : 11 * 60e3);
const points = [];
let km = 0;
for (let t = start + 15 * 60e3; t <= until && km < total; t += 15 * 60e3) {
    const h = (t - start) / 3600e3;
    const kn = 9.5 + 2.6 * Math.sin(h / 9) + 1.2 * Math.sin(h / 2.3) + (h > 60 ? 1.5 : 0);
    km += kn * 1.852 * 0.25;
    const [lat, lon] = along(km);
    const side = Math.sin(h / 5.5) * 0.18;
    points.push({ t: iso(t), lat: +(lat + side * 0.6).toFixed(4), lon: +(lon + side).toFixed(4), sog: +kn.toFixed(1), cog: null });
}
const race = {
    ...real,
    start: { ...real.start, time: iso(start) },
    status: scenario === 'finished' ? 'finished' : 'racing',
    endTime: scenario === 'finished' ? points[points.length - 1].t : null,
    source: 'made-up positions (data/sample, only on this computer)',
};
const pic = f => (f ? `../archive/milan-rdr-2026/${f}` : '');
race.athlete = { ...real.athlete, photo: pic(real.athlete.photo), background: pic(real.athlete.background), cover: pic(real.athlete.cover), boatPhoto: pic(real.athlete.boatPhoto) };
mkdirSync(new URL('../data/sample/', import.meta.url), { recursive: true });
writeFileSync(new URL('../data/sample/race.json', import.meta.url), JSON.stringify(race, null, 4) + '\n');
writeFileSync(new URL('../data/sample/track.json', import.meta.url), `{\n    "updated": "${iso(now)}",\n    "points": [\n${points.map(p => '        ' + JSON.stringify(p)).join(',\n')}\n    ]\n}\n`);
// the real videos (data/videos.json, from Milan's playlist) in the made-up race too, so the video card shows
if (existsSync(new URL(`${MILAN}videos.json`, import.meta.url))) {copyFileSync(new URL(`${MILAN}videos.json`, import.meta.url), new URL('../data/sample/videos.json', import.meta.url));}
// and the real rank (data/ranking.json, from the organisers' tracker), so the rank shows while working on it
if (existsSync(new URL(`${MILAN}ranking.json`, import.meta.url))) {copyFileSync(new URL(`${MILAN}ranking.json`, import.meta.url), new URL('../data/sample/ranking.json', import.meta.url));}
console.log(`Sample race (${scenario}) in data/sample/: ${points.length} positions, start ${iso(start)}`);
