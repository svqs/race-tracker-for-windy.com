// The boat's own instruments through ActisenseCloud (owner, 8 Dec 2026: Koen's support boat has an Actisense W2K-2
// gateway). Used by scripts/fetch-track.mjs when race.json has "feed": { "type": "actisense", "device": "W2K-…" }.
//
// The API (https://app.acti-cloud.com/swagger, checked 8 Dec 2026; token in the secret ACTISENSE_TOKEN, sent as
// "Authorization: Bearer at_…"):
//   GET  /devices/{id}/rawData/blocks?afterBlockId=&count=   block IDs in the order they reached the cloud (≤ 500)
//   GET  /devices/{id}/rawData/latestBlocks?count=           the newest blocks (≤ 50)
//   POST /devices/{id}/rawData/byBlocks { blockIds }         the NMEA 2000 messages in those blocks
// Each message has its PGN and its bytes as Base64; the server doesn't decode or filter them. What the boat sends
// (checked on a block from 7 Dec 2026) and what we read:
//   129029 GNSS position, with its own GPS time       → the position, and the clock for everything else in the block
//   129025 position (rapid)                            → the position when a block has no 129029
//   129026 course and speed over ground               → sog, cog
//   127250 heading (magnetic on this boat) + 127258 magnetic variation → hdg (true)
//   128259 speed through water                         → stw
//   130306 wind, apparent (reference 2)               → with heading and course/speed: the true wind (tws, twd, gust)
//   130312 / 130316 / 130311 temperature, source 0 (sea) → sea
// Not used: depth (no bottom offshore), pressure, air temperature and humidity (no sensor), attitude (two sensors that
// disagree: 22° and 2–6° of heel), rudder, autopilot, the log, set and drift.
// Raw data is kept for 7 days. The last block read is kept in data/…/actisense.json, so every run carries on from there
// and nothing is read twice, including what the gateway uploads after a time offline (newest first, then the rest).

const KN = 1.943844;
const DEG = 180 / Math.PI;

/** the bytes of a message: Base64 from the API, or already bytes */
const bytes = p => (typeof p === 'string' ? Buffer.from(p, 'base64') : Buffer.from(p || []));
const u16 = (b, o) => (b.length >= o + 2 ? b.readUInt16LE(o) : 0xffff);
const angle = (b, o) => { const v = u16(b, o); return v === 0xffff ? null : v * 1e-4 * DEG; };
const speed = (b, o) => { const v = u16(b, o); return v === 0xffff ? null : v * 0.01 * KN; };
const kelvin = v => (v === null ? null : v - 273.15);

/**
 * One message → a sample { kind, ts (the gateway's clock, ms), … } or null.
 * kinds: pos { t, lat, lon, rapid? } · cs { cog, sog } · hdg { hdg, magnetic, varn? } · varn { varn } · stw { stw }
 *        · wind { aws, awa } · sea { sea }
 */
export function decode(m) {
    const b = bytes(m.payload);
    const ts = Number(m.timestamp);
    switch (m.pgn) {
    case 129029: {
        // SID, days since 1970 (uint16), seconds since midnight × 10000 (uint32), lat, lon (int64 × 1e-16), altitude,
        // then GNSS type (low 4 bits) and method (high 4 bits): method 0 is "no fix"
        if (b.length < 32) return null;
        const days = b.readUInt16LE(1);
        const secs = b.readUInt32LE(3);
        const lat = b.readBigInt64LE(7);
        const lon = b.readBigInt64LE(15);
        if (days === 0xffff || secs === 0xffffffff || lat === 0x7fffffffffffffffn || lon === 0x7fffffffffffffffn) return null;
        if ((b[31] >> 4) === 0) return null;
        return { kind: 'pos', t: days * 86400e3 + secs / 10, lat: Number(lat) * 1e-16, lon: Number(lon) * 1e-16, ts };
    }
    case 129025: {
        if (b.length < 8) return null;
        const lat = b.readInt32LE(0);
        const lon = b.readInt32LE(4);
        if (lat === 0x7fffffff || lon === 0x7fffffff) return null;
        return { kind: 'pos', t: null, lat: lat * 1e-7, lon: lon * 1e-7, ts, rapid: true };
    }
    case 129026: // SID, reference (0 true, 1 magnetic), course (1e-4 rad), speed (0.01 m/s)
        return b.length >= 6 ? { kind: 'cs', cog: angle(b, 2), sog: speed(b, 4), ts } : null;
    case 127250: { // SID, heading (1e-4 rad), deviation, variation (int16, 1e-4 rad), reference (0 true, 1 magnetic)
        if (b.length < 8) return null;
        const hdg = angle(b, 1);
        const v = b.readInt16LE(5);
        return hdg === null ? null : { kind: 'hdg', hdg, magnetic: (b[7] & 3) === 1, varn: v === 0x7fff ? null : v * 1e-4 * DEG, ts };
    }
    case 127258: { // SID, source, age of service (days), variation (int16, 1e-4 rad)
        if (b.length < 6) return null;
        const v = b.readInt16LE(4);
        return v === 0x7fff ? null : { kind: 'varn', varn: v * 1e-4 * DEG, ts };
    }
    case 128259: { // SID, speed through water (0.01 m/s)
        const stw = speed(b, 1);
        return stw === null ? null : { kind: 'stw', stw, ts };
    }
    case 130306: { // SID, speed (0.01 m/s), angle (1e-4 rad), reference: 2 = apparent (the only one this boat sends)
        if (b.length < 6 || (b[5] & 7) !== 2) return null;
        const aws = speed(b, 1);
        const awa = angle(b, 3);
        return aws === null || awa === null ? null : { kind: 'wind', aws, awa, ts };
    }
    case 130312: // SID, instance, source (0 = sea), temperature (0.01 K)
        return b.length >= 5 && b[2] === 0 && u16(b, 3) !== 0xffff ? { kind: 'sea', sea: kelvin(u16(b, 3) * 0.01), ts } : null;
    case 130316: { // SID, instance, source, temperature (uint24, 0.001 K)
        if (b.length < 6 || b[2] !== 0) return null;
        const v = b[3] | (b[4] << 8) | (b[5] << 16);
        return v === 0xffffff ? null : { kind: 'sea', sea: kelvin(v * 0.001), ts };
    }
    case 130311: // SID, temperature source (low 6 bits; 0 = sea), temperature (0.01 K)
        return b.length >= 4 && (b[1] & 0x3f) === 0 && u16(b, 2) !== 0xffff ? { kind: 'sea', sea: kelvin(u16(b, 2) * 0.01), ts } : null;
    default:
        return null;
    }
}

/** the true wind over the ground, from the apparent wind, the heading (true) and the course and speed over ground */
export function trueWind(aws, awa, hdg, cog, sog) {
    // the air's movement relative to the boat (blowing towards from + 180°), in east/north components, plus the
    // boat's movement over the ground, is the air's movement over the ground
    const from = (hdg + awa) / DEG;
    let e = -aws * Math.sin(from);
    let n = -aws * Math.cos(from);
    if (sog && cog !== null) { e += sog * Math.sin(cog / DEG); n += sog * Math.cos(cog / DEG); }
    const tws = Math.hypot(e, n);
    return { tws, twd: ((Math.atan2(-e, -n) * DEG) + 360) % 360 };
}

/**
 * Messages → samples on one clock, oldest first. Each block's GNSS positions give the offset from the gateway's clock
 * (ms since it started) to real time, so every message in the block gets a real time.
 */
export function samples(messages) {
    const byBlock = new Map();
    for (const m of messages || []) {
        const d = decode(m);
        if (!d) continue;
        const k = m.block_id ?? 0;
        if (!byBlock.has(k)) byBlock.set(k, { list: [], arrived: Number(m.unix_timestamp) });
        byBlock.get(k).list.push(d);
    }
    const out = [];
    for (const { list, arrived } of byBlock.values()) {
        const fixes = list.filter(d => d.kind === 'pos' && d.t !== null && isFinite(d.ts));
        // the offset from the gateway's clock to real time; without a GPS time, the block's arrival (rapid positions)
        const offset = fixes.length ? fixes.map(d => d.t - d.ts).sort((a, b) => a - b)[Math.floor(fixes.length / 2)] : null;
        const hasGnss = fixes.length > 0;
        for (const d of list) {
            if (d.kind === 'pos' && d.rapid && hasGnss) continue;
            const t = d.t ?? (offset !== null && isFinite(d.ts) ? d.ts + offset : isFinite(arrived) ? arrived : null);
            if (t === null || !isFinite(t)) continue;
            out.push({ ...d, t });
        }
    }
    return out.sort((a, b) => a.t - b.t);
}

/** the sample of a kind nearest a time, within ms */
function nearest(list, t, ms) {
    let best = null;
    for (const s of list) if (Math.abs(s.t - t) <= ms && (!best || Math.abs(s.t - t) < Math.abs(best.t - t))) best = s;
    return best;
}
const circMean = ds => {
    if (!ds.length) return null;
    const e = ds.reduce((a, d) => a + Math.sin(d / DEG), 0);
    const n = ds.reduce((a, d) => a + Math.cos(d / DEG), 0);
    return ((Math.atan2(e, n) * DEG) + 360) % 360;
};
const mean = xs => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const r1 = v => (v === null || v === undefined || !isFinite(v) ? null : Math.round(v * 10) / 10);
const r0 = v => (v === null || v === undefined || !isFinite(v) ? null : Math.round(v) % 360);

/**
 * The wind samples worth keeping: the anemometer sometimes sends a burst of nonsense (11 Dec: 87 kt wind and 104 kt
 * gusts in a 9 kt breeze), and one such sample became the slot's gust. Over 70 kt is never kept; then anything far above
 * the slot's middle value (more than twice it plus 10 kt) is a glitch, not a gust.
 */
export function steady(winds) {
    const sane = winds.filter(w => w.tws >= 0 && w.tws <= 70);
    if (sane.length < 3) return sane;
    const sorted = sane.map(w => w.tws).sort((a, b) => a - b);
    const mid = sorted[Math.floor(sorted.length / 2)];
    return sane.filter(w => w.tws <= mid * 2 + 10);
}

/**
 * Samples → track points, one per slot (5 minutes from 6 hours before the start, an hour before that), none in a slot
 * the track already has. A point is the slot's first position with the speed and course nearest it, and the slot's
 * averages: true wind (speed, direction) and its strongest sample (gust), heading, speed through water, sea temperature.
 */
export function points(list, have = [], start = 0) {
    const slot = t => (t >= start - 6 * 3600e3 ? `m${Math.floor(t / 300e3)}` : `h${Math.floor(t / 3600e3)}`);
    const taken = new Set(have.map(p => slot(Date.parse(p.t))));
    const kind = k => list.filter(s => s.kind === k);
    const cs = kind('cs');
    const hd = kind('hdg');
    const vr = [...kind('varn'), ...hd.filter(h => h.varn !== null).map(h => ({ t: h.t, varn: h.varn }))];
    // the heading in degrees true: magnetic plus the variation nearest in time (it changes slowly: within a day)
    const trueHdg = h => {
        if (!h.magnetic) return h.hdg;
        const v = nearest(vr, h.t, 24 * 3600e3);
        return v ? (h.hdg + v.varn + 360) % 360 : null;
    };
    const groups = new Map();
    for (const s of list) {
        const k = slot(s.t);
        if (taken.has(k)) continue;
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(s);
    }
    const out = [];
    for (const g of groups.values()) {
        const pos = g.find(s => s.kind === 'pos' && s.lat >= -90 && s.lat <= 90 && s.lon >= -180 && s.lon <= 180 && !(s.lat === 0 && s.lon === 0));
        if (!pos) continue;
        const c = nearest(cs, pos.t, 30e3);
        const winds = [];
        for (const w of g.filter(s => s.kind === 'wind')) {
            const h = nearest(hd, w.t, 15e3);
            const hdg = h ? trueHdg(h) : null;
            const m = nearest(cs, w.t, 15e3);
            // no heading: the course is close enough while the boat is moving; stopped, the wind can't be worked out
            const head = hdg ?? (m?.sog > 1 ? m.cog : null);
            if (head === null) continue;
            winds.push(trueWind(w.aws, w.awa, head, m?.cog ?? null, m?.sog ?? 0));
        }
        const p = { t: new Date(pos.t).toISOString(), lat: +pos.lat.toFixed(5), lon: +pos.lon.toFixed(5), sog: r1(c?.sog), cog: r0(c?.cog) };
        const hdgs = g.filter(s => s.kind === 'hdg').map(trueHdg).filter(v => v !== null);
        if (hdgs.length) p.hdg = r0(circMean(hdgs));
        const stw = mean(g.filter(s => s.kind === 'stw').map(s => s.stw));
        if (stw !== null) p.stw = r1(stw);
        const ok = steady(winds);
        if (ok.length) {
            p.tws = r1(mean(ok.map(w => w.tws)));
            p.twd = r0(circMean(ok.map(w => w.twd)));
            p.gust = r1(Math.max(...ok.map(w => w.tws)));
        }
        const sea = mean(g.filter(s => s.kind === 'sea' && s.sea > -3 && s.sea < 40).map(s => s.sea));
        if (sea !== null) p.sea = r1(sea);
        out.push(p);
    }
    return out.sort((a, b) => Date.parse(a.t) - Date.parse(b.t));
}

/**
 * Reads new blocks since the cursor and turns them into samples; returns { samples, cursor, blocks }.
 * cursor null: the first run. from "oldest": everything ActisenseCloud still keeps (7 days); otherwise the newest 50.
 * At most maxBlocks a run (the rest next run): a block is about a minute of the boat's network, ~100 kB; 3000 is about
 * two days, so a slow schedule never falls behind the 7 days ActisenseCloud keeps (600 read only ~10 hours; 14 Dec).
 */
export async function readActisense({ device, token, cursor, from, base = 'https://app.acti-cloud.com/api/v2', maxBlocks = 3000 }) {
    if (!device) throw new Error('race.json "feed" needs the gateway\'s "device", e.g. "W2K-348447"');
    if (!token) throw new Error('the secret ACTISENSE_TOKEN is missing (ActisenseCloud console → Settings → API Tokens)');
    const dev = `${base.replace(/\/$/, '')}/devices/${encodeURIComponent(device)}/rawData`;
    const headers = { authorization: `Bearer ${token}`, accept: 'application/json', 'user-agent': 'racetrack-windy-plugin (github action)' };
    async function call(url, body) {
        const r = await fetch(url, { method: body ? 'POST' : 'GET', headers: body ? { ...headers, 'content-type': 'application/json' } : headers,
            body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(90e3) });
        if (!r.ok) throw new Error(`ActisenseCloud answered ${r.status} ${r.statusText} (${url.replace(base, '')})`);
        return r.json();
    }
    const ids = v => (Array.isArray(v) ? v.flat(3).map(Number).filter(Number.isFinite) : []);
    let list = [];
    let next = cursor;
    if ((cursor === null || cursor === undefined) && from !== 'oldest') {
        // the very first run: the newest blocks only (where the boat is now), and carry on from the newest of them
        list = ids(await call(`${dev}/latestBlocks?count=50`));
        next = list.length ? Math.max(...list) : null;
    } else {
        // every block that arrived since last time (or since the oldest kept), in pages, up to maxBlocks a run
        for (;;) {
            const after = next === null || next === undefined ? '' : `afterBlockId=${next}&`;
            const page = ids(await call(`${dev}/blocks?${after}count=500`));
            const room = maxBlocks - list.length;
            list.push(...page.slice(0, room));
            if (page.length) next = list[list.length - 1];
            if (page.length < 500 || list.length >= maxBlocks) break;
        }
    }
    const out = [];
    // 50 blocks a call, decoded straight away so the raw messages don't pile up
    for (let i = 0; i < list.length; i += 50) out.push(...samples(await call(`${dev}/byBlocks`, { blockIds: list.slice(i, i + 50), process: true })));
    return { samples: out.sort((a, b) => a.t - b.t), cursor: next, blocks: list.length };
}
