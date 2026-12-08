// Unit checks for reading the data and working out the race: node scripts/test-core.mjs
import assert from 'node:assert/strict';
import { loadLib } from './lib.mjs';
import { decode, samples, points, trueWind } from './actisense.mjs';

const L = await loadLib();
const start = Date.parse('2026-11-01T12:02:00Z');
const raceJson = { athlete: { name: 'Milan Koláček' }, start: { name: 'Saint-Malo', lat: 48.68, lon: -2.02, time: '2026-11-01T12:02:00Z' }, finish: { name: 'Pointe-à-Pitre', lat: 16.22, lon: -61.53 } };

// race.json
const race = L.readRace(raceJson);
assert.equal(race.athlete.short, 'Milan', 'short name from the first name');
assert.equal(race.start.time, start);
assert.equal(race.track, 'track.json');
assert.equal(race.status, 'racing');
assert.equal(L.readRace({ ...raceJson, finish: null }), null, 'no finish: unusable');
assert.equal(L.readRace({ ...raceJson, athlete: {} }), null, 'no name: unusable');
assert.equal(L.readRace({ ...raceJson, race: { url: 'javascript:alert(1)' } }).race.url, '', 'only https links');
assert.equal(L.readRace({ ...raceJson, track: 'javascript:x' }).track, 'track.json');
const withPhoto = L.readRace({ ...raceJson, athlete: { name: 'Milan Koláček', flag: 'cz', photo: 'milan.jpg' } });
assert.equal(withPhoto.athlete.flag, 'CZ');
assert.equal(withPhoto.athlete.photo, 'milan.jpg');
assert.equal(L.trackUrl('https://raw.githubusercontent.com/a/b/main/data/race.json', 'milan.jpg'), 'https://raw.githubusercontent.com/a/b/main/data/milan.jpg');
assert.equal(L.readRace({ ...raceJson, athlete: { name: 'X', photo: 'javascript:alert(1)' } }).athlete.photo, '', 'no script photos');
assert.equal(L.readRace({ ...raceJson, athlete: { name: 'X', photo: '"><img src=x onerror=alert(1)>.jpg' } }).athlete.photo, '', 'no HTML in photo names');
assert.equal(L.readRace({ ...raceJson, athlete: { name: 'X', flag: 'Czechia' } }).athlete.flag, '', 'flag is a two-letter code');
const linked = L.readRace({ ...raceJson, about: 'old place', athlete: { name: 'X', url: 'https://milan.example', links: ['https://www.instagram.com/x', { label: 'Blog', url: 'https://blog.example' }, { url: 'http://insecure.example' }, 'https://milan.example'] } });
assert.deepEqual(linked.athlete.links, [{ label: '', url: 'https://milan.example' }, { label: 'Instagram', url: 'https://www.instagram.com/x' }, { label: 'Blog', url: 'https://blog.example' }], 'website first, names from addresses, only https, no repeats');
assert.equal(linked.athlete.about, 'old place', 'about at the top of the file still shows');

// track.json: knots in, m/s inside; bad points out; sorted
const h = 3600e3;
const pts = [
    { t: new Date(start + 2 * h).toISOString(), lat: 48.5, lon: -3.5, sog: 10, cog: 270 },
    { t: new Date(start + 1 * h).toISOString(), lat: 48.7, lon: -2.3, sog: 9 },
    { t: new Date(start + 1 * h + 10e3).toISOString(), lat: 48.7, lon: -2.3 }, // the same position again
    { t: new Date(start + 3 * h).toISOString(), lat: 30, lon: -40 }, // a jump no boat makes
    { t: 'yesterday', lat: 1, lon: 1 },
    { t: new Date(start + 4 * h).toISOString(), lat: 95, lon: 1 },
    [start / 1000 + 3 * 3600, 48.4, -4.6, 11, null], // short form, seconds
];
const track = L.readTrack({ updated: '2026-11-01T16:00:00Z', points: pts }, start + 5 * h);
assert.equal(track.points.length, 3);
assert.ok(track.points.every((p, i, a) => !i || p.t > a[i - 1].t), 'time order');
assert.ok(Math.abs(track.points[0].sog - 9 / 1.943844) < 1e-9, 'knots to m/s');
assert.equal(L.readTrack({ points: [{ t: new Date(start + 48 * h).toISOString(), lat: 1, lon: 1 }] }, start).points.length, 0, 'no positions from the future');
assert.deepEqual(L.readTrack(null).points, []);

// the race
const before = L.raceState(race, { updated: null, points: [] }, start - 3 * 864e5);
assert.equal(before.phase, 'before');
assert.ok(Math.abs(L.toDist(before.toFinish, 'nm') - 3476) < 15, `Saint-Malo to Pointe-à-Pitre is about 3,476 nm (${L.toDist(before.toFinish, 'nm')})`);
const now = start + 3 * h + 20 * 60e3;
const st = L.raceState(race, track, now);
assert.equal(st.phase, 'racing');
assert.equal(st.last.lat, 48.4);
assert.ok(Math.abs(st.speed - 11 / 1.943844) < 1e-9, 'speed from the tracker');
assert.ok(st.course > 230 && st.course < 300, `course from the last two positions (${st.course})`);
assert.equal(st.age, 20 * 60e3);
assert.equal(st.quiet, false);
assert.equal(L.raceState(race, track, now + 4 * h).quiet, true, 'quiet after 3 hours');
assert.ok(st.sailed > 100 && st.sailed < 250, `sailed along the track (${st.sailed} km)`);
const done = L.raceState({ ...race, status: 'finished', endTime: start + 3 * h }, track, now + 864e5);
assert.equal(done.phase, 'finished');
assert.equal(done.speed, null);
assert.equal(done.elapsed, 3 * h);

// list, units, places
assert.deepEqual(L.thinned(track.points, 60).map(x => x.i), [2, 1, 0]);
assert.equal(L.fmtDist(1852 * 2.5, 'nm'), (2500).toLocaleString());
assert.equal(L.fmtDist(9, 'km'), '9.0');
assert.equal(L.fmtSpeed(5, 'bft'), (5 * 1.943844).toFixed(1), 'boat speed in Beaufort shows knots');
assert.equal(L.dirName(225), 'SW');
assert.equal(L.fmtPosition(48.65, -2.03), '48°39.0′ N  2°01.8′ W');
assert.equal(L.trackUrl('https://raw.githubusercontent.com/a/b/main/data/race.json', 'track.json'), 'https://raw.githubusercontent.com/a/b/main/data/track.json');
assert.deepEqual(L.readSettings({ wind: 'ms', dist: 'parsec' }), { wind: 'ms', dist: 'nm', height: 'm', temp: 'C' });
assert.deepEqual(L.fromWindy({ wind: { metric: 'km/h' }, distance: { metric: 'km' }, waves: { metric: 'ft' }, temp: { metric: '°F' } }), { wind: 'kmh', dist: 'km', height: 'ft', temp: 'F' });
assert.deepEqual(L.fromWindy({}), { wind: 'kt', dist: 'nm', height: 'm', temp: 'C' });
const gc = L.greatCircle(race.start, race.finish, 10);
assert.equal(gc.length, 11);
assert.ok(gc[5][0] > (48.68 + 16.22) / 2, 'the shortest way bends north');

// ActisenseCloud: one real block from the support boat's W2K-2 gateway (7 Dec 2026, off Cape Finisterre), the
// messages we read plus attitude (which we don't)
const ACTI = [{"pgn": 130312, "block_id": 4592932, "src": 35, "timestamp": 257156091, "unix_timestamp": 1796641668797, "payload": "pgAAM3H///8="}, {"pgn": 128259, "block_id": 4592932, "src": 35, "timestamp": 257156052, "unix_timestamp": 1796641668797, "payload": "v7YA//8A8P8="}, {"pgn": 127258, "block_id": 4592932, "src": 11, "timestamp": 257156132, "unix_timestamp": 1796641668797, "payload": "/////+T+//8="}, {"pgn": 127257, "block_id": 4592932, "src": 35, "timestamp": 257155914, "unix_timestamp": 1796641668797, "payload": "Gv//aP/g8P8="}, {"pgn": 127258, "block_id": 4592932, "src": 4, "timestamp": 257150095, "unix_timestamp": 1796641668797, "payload": "/////5f9//8="}, {"pgn": 130306, "block_id": 4592932, "src": 105, "timestamp": 257156690, "unix_timestamp": 1796641668797, "payload": "AMQBA9X6//8="}, {"pgn": 129026, "block_id": 4592932, "src": 11, "timestamp": 257156601, "unix_timestamp": 1796641668797, "payload": "//yFo78A//8="}, {"pgn": 129029, "block_id": 4592932, "src": 11, "timestamp": 257156305, "unix_timestamp": 1796641668797, "payload": "5TpRsvzZFwBGMixh2/AFAA4oHOD1ef6gkQIDAAAAABP8GDkA/388FAAAAA=="}, {"pgn": 129025, "block_id": 4592932, "src": 11, "timestamp": 257156603, "unix_timestamp": 1796641668797, "payload": "1QeEGeLKdPk="}, {"pgn": 127257, "block_id": 4592932, "src": 8, "timestamp": 257156613, "unix_timestamp": 1796641668797, "payload": "AP9/2v+rAP8="}, {"pgn": 127250, "block_id": 4592932, "src": 8, "timestamp": 257156660, "unix_timestamp": 1796641668797, "payload": "APiU/3//f/0="}, {"pgn": 130312, "block_id": 4592932, "src": 35, "timestamp": 257166092, "unix_timestamp": 1796641668797, "payload": "ugAAM3H///8="}, {"pgn": 128259, "block_id": 4592932, "src": 35, "timestamp": 257166050, "unix_timestamp": 1796641668797, "payload": "8YwA//8A8P8="}, {"pgn": 127258, "block_id": 4592932, "src": 11, "timestamp": 257166203, "unix_timestamp": 1796641668797, "payload": "/////+P+//8="}, {"pgn": 127257, "block_id": 4592932, "src": 35, "timestamp": 257165915, "unix_timestamp": 1796641668797, "payload": "fv//X/+b8P8="}, {"pgn": 129029, "block_id": 4592932, "src": 11, "timestamp": 257166375, "unix_timestamp": 1796641668797, "payload": "7zpRWIfbFwACqyZ02vAFAJwYOIj0ef7AMgoDAAAAABP8GDkA/388FAAAAA=="}, {"pgn": 127258, "block_id": 4592932, "src": 4, "timestamp": 257160145, "unix_timestamp": 1796641668797, "payload": "/////5f9//8="}, {"pgn": 130306, "block_id": 4592932, "src": 105, "timestamp": 257166789, "unix_timestamp": 1796641668797, "payload": "ANQBK9z6//8="}, {"pgn": 129026, "block_id": 4592932, "src": 11, "timestamp": 257166675, "unix_timestamp": 1796641668797, "payload": "//wtnqoA//8="}, {"pgn": 127257, "block_id": 4592932, "src": 8, "timestamp": 257166711, "unix_timestamp": 1796641668797, "payload": "AP9/c/1iAf8="}, {"pgn": 127250, "block_id": 4592932, "src": 8, "timestamp": 257166760, "unix_timestamp": 1796641668797, "payload": "AFCQ/3//f/0="}, {"pgn": 129025, "block_id": 4592932, "src": 11, "timestamp": 257166778, "unix_timestamp": 1796641668797, "payload": "wwOEGfjEdPk="}, {"pgn": 130312, "block_id": 4592932, "src": 35, "timestamp": 257176091, "unix_timestamp": 1796641668797, "payload": "zgAAM3H///8="}, {"pgn": 128259, "block_id": 4592932, "src": 35, "timestamp": 257176050, "unix_timestamp": 1796641668797, "payload": "JYcA//8A8P8="}, {"pgn": 129029, "block_id": 4592932, "src": 11, "timestamp": 257176445, "unix_timestamp": 1796641668797, "payload": "+TpRag/dFwDKmmOK2fAFAOz8DmDzef6gxg4DAAAAABP8GDkA/388FAAAAA=="}, {"pgn": 127258, "block_id": 4592932, "src": 11, "timestamp": 257176275, "unix_timestamp": 1796641668797, "payload": "/////+P+//8="}, {"pgn": 127257, "block_id": 4592932, "src": 35, "timestamp": 257175915, "unix_timestamp": 1796641668797, "payload": "4v//Rf/e7/8="}, {"pgn": 130306, "block_id": 4592932, "src": 105, "timestamp": 257176792, "unix_timestamp": 1796641668797, "payload": "AJsBfdv6//8="}, {"pgn": 127258, "block_id": 4592932, "src": 4, "timestamp": 257170143, "unix_timestamp": 1796641668797, "payload": "/////5f9//8="}, {"pgn": 129026, "block_id": 4592932, "src": 11, "timestamp": 257176745, "unix_timestamp": 1796641668797, "payload": "//x0mpsA//8="}, {"pgn": 129025, "block_id": 4592932, "src": 11, "timestamp": 257176747, "unix_timestamp": 1796641668797, "payload": "4P+DGRHAdPk="}, {"pgn": 127257, "block_id": 4592932, "src": 8, "timestamp": 257176712, "unix_timestamp": 1796641668797, "payload": "AP9/FQGEBP8="}, {"pgn": 127250, "block_id": 4592932, "src": 8, "timestamp": 257176760, "unix_timestamp": 1796641668797, "payload": "AESO/3//f/0="}, {"pgn": 130312, "block_id": 4592932, "src": 35, "timestamp": 257186091, "unix_timestamp": 1796641668797, "payload": "4gAAM3H///8="}, {"pgn": 128259, "block_id": 4592932, "src": 35, "timestamp": 257186050, "unix_timestamp": 1796641668797, "payload": "V4QA//8A8P8="}, {"pgn": 127258, "block_id": 4592932, "src": 4, "timestamp": 257180142, "unix_timestamp": 1796641668797, "payload": "/////5f9//8="}, {"pgn": 127258, "block_id": 4592932, "src": 11, "timestamp": 257186357, "unix_timestamp": 1796641668797, "payload": "/////+P+//8="}, {"pgn": 127257, "block_id": 4592932, "src": 35, "timestamp": 257185914, "unix_timestamp": 1796641668797, "payload": "SP//UP8O8P8="}, {"pgn": 130306, "block_id": 4592932, "src": 105, "timestamp": 257186889, "unix_timestamp": 1796641668797, "payload": "AHwBZtf6//8="}, {"pgn": 129029, "block_id": 4592932, "src": 11, "timestamp": 257186527, "unix_timestamp": 1796641668797, "payload": "BzpRQJzeFwDoTgWz2PAFANzybFnyef4AQA0DAAAAABP8GDkA/388FAAAAA=="}, {"pgn": 129026, "block_id": 4592932, "src": 11, "timestamp": 257186827, "unix_timestamp": 1796641668797, "payload": "//xGmY4A//8="}, {"pgn": 129025, "block_id": 4592932, "src": 11, "timestamp": 257186831, "unix_timestamp": 1796641668797, "payload": "UPyDGbO7dPk="}, {"pgn": 127257, "block_id": 4592932, "src": 8, "timestamp": 257186813, "unix_timestamp": 1796641668797, "payload": "AP9/iAEHBP8="}, {"pgn": 127250, "block_id": 4592932, "src": 8, "timestamp": 257186860, "unix_timestamp": 1796641668797, "payload": "AGOQ/3//f/0="}, {"pgn": 130312, "block_id": 4592932, "src": 35, "timestamp": 257196092, "unix_timestamp": 1796641668797, "payload": "9gAAM3H///8="}, {"pgn": 128259, "block_id": 4592932, "src": 35, "timestamp": 257196052, "unix_timestamp": 1796641668797, "payload": "iYQA//8A8P8="}, {"pgn": 127258, "block_id": 4592932, "src": 4, "timestamp": 257190142, "unix_timestamp": 1796641668797, "payload": "/////5f9//8="}, {"pgn": 129029, "block_id": 4592932, "src": 11, "timestamp": 257196606, "unix_timestamp": 1796641668797, "payload": "ETpRHCPgFwDa9l4B2PAFAABmLjnxef7g0xEDAAAAABP8GDkA/388FAAAAA=="}, {"pgn": 130306, "block_id": 4592932, "src": 105, "timestamp": 257196989, "unix_timestamp": 1796641668797, "payload": "AL8Bcsr6//8="}, {"pgn": 129026, "block_id": 4592932, "src": 11, "timestamp": 257196912, "unix_timestamp": 1796641668797, "payload": "//xrnIYA//8="}, {"pgn": 127258, "block_id": 4592932, "src": 11, "timestamp": 257196437, "unix_timestamp": 1796641668797, "payload": "/////+P+//8="}, {"pgn": 127257, "block_id": 4592932, "src": 35, "timestamp": 257196918, "unix_timestamp": 1796641668797, "payload": "tv//Vv9N8P8="}, {"pgn": 129025, "block_id": 4592932, "src": 11, "timestamp": 257196915, "unix_timestamp": 1796641668797, "payload": "V/mDGcy2dPk="}, {"pgn": 127257, "block_id": 4592932, "src": 8, "timestamp": 257196914, "unix_timestamp": 1796641668797, "payload": "AP9/CgB4Af8="}, {"pgn": 127250, "block_id": 4592932, "src": 8, "timestamp": 257196960, "unix_timestamp": 1796641668797, "payload": "AAic/3//f/0="}, {"pgn": 130312, "block_id": 4592932, "src": 35, "timestamp": 257206092, "unix_timestamp": 1796641668797, "payload": "DAAAM3H///8="}, {"pgn": 127257, "block_id": 4592932, "src": 35, "timestamp": 257206914, "unix_timestamp": 1796641668797, "payload": "HP//df8b8f8="}, {"pgn": 127258, "block_id": 4592932, "src": 11, "timestamp": 257206523, "unix_timestamp": 1796641668797, "payload": "/////+P+//8="}, {"pgn": 129029, "block_id": 4592932, "src": 11, "timestamp": 257206687, "unix_timestamp": 1796641668797, "payload": "GzpRzK3hFwCietGO1/AFAKwD757vef4AQA0DAAAAABP8Fz0A/388FAAAAA=="}, {"pgn": 127258, "block_id": 4592932, "src": 4, "timestamp": 257200144, "unix_timestamp": 1796641668797, "payload": "/////5f9//8="}, {"pgn": 130306, "block_id": 4592932, "src": 105, "timestamp": 257207089, "unix_timestamp": 1796641668797, "payload": "AN4BuMf6//8="}, {"pgn": 128259, "block_id": 4592932, "src": 35, "timestamp": 257207050, "unix_timestamp": 1796641668797, "payload": "wJcA//8A8P8="}, {"pgn": 129026, "block_id": 4592932, "src": 11, "timestamp": 257206991, "unix_timestamp": 1796641668797, "payload": "//yPpZAA//8="}, {"pgn": 129025, "block_id": 4592932, "src": 11, "timestamp": 257207092, "unix_timestamp": 1796641668797, "payload": "cPeDGdavdPk="}, {"pgn": 127257, "block_id": 4592932, "src": 8, "timestamp": 257207011, "unix_timestamp": 1796641668797, "payload": "AP9/yP2bAf8="}, {"pgn": 127250, "block_id": 4592932, "src": 8, "timestamp": 257207061, "unix_timestamp": 1796641668797, "payload": "AD2l/3//f/0="}];
const gps = decode(ACTI.find(m => m.pgn === 129029));
assert.equal(new Date(gps.t).toISOString(), '2026-12-07T11:06:56.197Z', '129029: GPS time');
assert.ok(Math.abs(gps.lat - 42.8083175) < 1e-6 && Math.abs(gps.lon + 10.9786373) < 1e-6, '129029: place');
const rapid = decode(ACTI.find(m => m.pgn === 129025));
assert.ok(Math.abs(rapid.lat - 42.8083157) < 1e-6 && Math.abs(rapid.lon + 10.9786398) < 1e-6, '129025: place');
const cs = decode(ACTI.find(m => m.pgn === 129026));
assert.ok(Math.abs(cs.sog - 3.71) < 0.01 && Math.abs(cs.cog - 239.8) < 0.1, `129026: ${cs.sog} kn, ${cs.cog}°`);
const aw = decode(ACTI.find(m => m.pgn === 130306));
assert.ok(Math.abs(aw.aws - 8.8) < 0.1 && Math.abs(aw.awa - 312) < 1, `130306 apparent: ${aw.aws} kn ${aw.awa}°`);
assert.equal(decode(ACTI.find(m => m.pgn === 127257)), null, 'attitude is skipped');
// true wind: a boat heading north at 5 kn in a 10 kn wind from the east feels it from 63° at 11.2 kn
const tw = trueWind(11.18, 63.43, 0, 0, 5);
assert.ok(Math.abs(tw.tws - 10) < 0.05 && Math.abs(tw.twd - 90) < 0.5, `true wind ${tw.tws} kn from ${tw.twd}°`);
const block = points(samples(ACTI), [], Date.parse('2026-12-07T00:00:00Z'));
assert.equal(block.length, 1, 'a minute of data is one point (one per 5 minutes)');
assert.deepEqual(block[0], { t: '2026-12-07T11:06:56.197Z', lat: 42.80832, lon: -10.97864, sog: 3.7, cog: 240, hdg: 219, stw: 2.8, tws: 7.7, twd: 149, gust: 8.7, sea: 16.6 }, JSON.stringify(block[0]));
const read = L.readTrack({ points: block }).points[0];
assert.ok(Math.abs(read.on.tws - 7.7 * 0.514444) < 0.01 && read.on.twd === 149 && read.on.sea === 16.6, 'track.json keeps what was measured on board');
assert.equal(L.readTrack({ points: [{ ...block[0], tws: 'x', sea: 99, hdg: null, stw: null, twd: null, gust: null }] }).points[0].on, undefined, 'nonsense measured values are dropped');
console.log('core checks pass');
