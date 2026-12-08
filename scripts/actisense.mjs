// The boat's own instruments through ActisenseCloud (owner, 8 Dec 2026: Koen's support boat has an Actisense W2K-2
// gateway). Used by scripts/fetch-track.mjs when race.json has "feed": { "type": "actisense", "device": "W2K-…" }.
//
// The API (https://app.acti-cloud.com/swagger, checked 8 Dec 2026; token in the secret ACTISENSE_TOKEN, sent as
// "Authorization: Bearer at_…"):
//   GET  /devices/{id}/rawData/blocks?afterBlockId=&count=   block IDs in the order they reached the cloud (≤ 500)
//   GET  /devices/{id}/rawData/latestBlocks?count=           the newest blocks (≤ 50), used the very first time
//   POST /devices/{id}/rawData/byBlocks { blockIds }         the NMEA 2000 messages in those blocks
// Each message has its PGN and its bytes as Base64. The server doesn't decode or filter them, so we read three:
//   129029 GNSS position (with its own GPS time), 129025 position (rapid; time = when it reached the gateway),
//   129026 course and speed over ground.
// Raw data is kept for 7 days. The last block read is kept in data/actisense.json, so every run carries on from there
// and nothing is read twice, including what the gateway uploads after a time offline (newest first, then the rest).

const KN = 1.943844;
const NO32 = 0x7fffffff;

/** the bytes of a message: Base64 from the API, or already bytes */
const bytes = p => (typeof p === 'string' ? Buffer.from(p, 'base64') : Buffer.from(p || []));

/** one message → { kind: 'pos', t, lat, lon, ts } | { kind: 'cogsog', cog, sog, ts } | null (ts: the gateway's clock) */
export function decode(m) {
    const b = bytes(m.payload);
    const ts = Number(m.timestamp);
    const arrived = Number(m.unix_timestamp);
    if (m.pgn === 129029 && b.length >= 32) {
        // SID, days since 1970 (uint16), seconds since midnight × 10000 (uint32), lat, lon (int64 × 1e-16), altitude,
        // then GNSS type (low 4 bits) and method (high 4 bits): method 0 is "no fix"
        const days = b.readUInt16LE(1);
        const secs = b.readUInt32LE(3);
        const lat = b.readBigInt64LE(7);
        const lon = b.readBigInt64LE(15);
        if (days === 0xffff || secs === 0xffffffff || lat === 0x7fffffffffffffffn || lon === 0x7fffffffffffffffn) return null;
        if ((b[31] >> 4) === 0) return null;
        return { kind: 'pos', t: days * 86400e3 + secs / 10, lat: Number(lat) * 1e-16, lon: Number(lon) * 1e-16, ts };
    }
    if (m.pgn === 129025 && b.length >= 8) {
        const lat = b.readInt32LE(0);
        const lon = b.readInt32LE(4);
        if (lat === NO32 || lon === NO32 || !isFinite(arrived)) return null;
        return { kind: 'pos', t: arrived, lat: lat * 1e-7, lon: lon * 1e-7, ts, rapid: true };
    }
    if (m.pgn === 129026 && b.length >= 6) {
        // SID, reference (0 true, 1 magnetic), course (uint16, 1e-4 rad), speed (uint16, 0.01 m/s)
        const cog = b.readUInt16LE(2);
        const sog = b.readUInt16LE(4);
        return { kind: 'cogsog', cog: cog === 0xffff ? null : (cog * 1e-4 * 180) / Math.PI, sog: sog === 0xffff ? null : sog * 0.01 * KN, true: (b[1] & 3) === 0, ts };
    }
    return null;
}

/**
 * The messages of some blocks → positions { t, lat, lon, sog, cog }, oldest first. GNSS positions (129029) come first;
 * rapid positions (129025) only where a block has no 129029. Speed and course: the 129026 nearest in the gateway's time.
 */
export function positions(messages) {
    const byBlock = new Map();
    for (const m of messages || []) {
        const d = decode(m);
        if (!d) continue;
        const k = m.block_id ?? 0;
        if (!byBlock.has(k)) byBlock.set(k, { gnss: [], rapid: [], cs: [] });
        const g = byBlock.get(k);
        if (d.kind === 'cogsog') g.cs.push(d);
        else (d.rapid ? g.rapid : g.gnss).push(d);
    }
    const out = [];
    for (const g of byBlock.values()) {
        for (const p of g.gnss.length ? g.gnss : g.rapid) {
            if (!isFinite(p.t) || !(p.lat >= -90 && p.lat <= 90 && p.lon >= -180 && p.lon <= 180) || (p.lat === 0 && p.lon === 0)) continue;
            let best = null;
            for (const c of g.cs) if (!best || Math.abs(c.ts - p.ts) < Math.abs(best.ts - p.ts)) best = c;
            out.push({ t: p.t, lat: +p.lat.toFixed(5), lon: +p.lon.toFixed(5),
                sog: best?.sog === null || best?.sog === undefined ? null : +best.sog.toFixed(1),
                cog: best?.cog === null || best?.cog === undefined ? null : Math.round(best.cog) % 360 });
        }
    }
    return out.sort((a, b) => a.t - b.t);
}

/**
 * Keeps one position per time slot (5 minutes from 6 hours before the start, an hour before that), and none in a slot
 * the track already has: the boat sends one every 10 seconds, the plugin needs far fewer.
 */
export function thin(list, have, start) {
    const slot = t => (t >= start - 6 * 3600e3 ? `m${Math.floor(t / 300e3)}` : `h${Math.floor(t / 3600e3)}`);
    const taken = new Set(have.map(p => slot(Date.parse(p.t))).filter(Boolean));
    const out = [];
    for (const p of list) {
        const s = slot(p.t);
        if (taken.has(s)) continue;
        taken.add(s);
        out.push({ ...p, t: new Date(p.t).toISOString() });
    }
    return out;
}

/** reads new blocks since the cursor; returns { points (raw, oldest first), cursor, blocks } */
export async function readActisense({ device, token, cursor, base = 'https://app.acti-cloud.com/api/v2', maxBlocks = 3000 }) {
    if (!device) throw new Error('race.json "feed" needs the gateway\'s "device", e.g. "W2K-348447"');
    if (!token) throw new Error('the secret ACTISENSE_TOKEN is missing (ActisenseCloud console → Settings → API Tokens)');
    const dev = `${base.replace(/\/$/, '')}/devices/${encodeURIComponent(device)}/rawData`;
    const headers = { authorization: `Bearer ${token}`, accept: 'application/json', 'user-agent': 'racetrack-windy-plugin (github action)' };
    async function call(url, body) {
        const r = await fetch(url, { method: body ? 'POST' : 'GET', headers: body ? { ...headers, 'content-type': 'application/json' } : headers,
            body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(60e3) });
        if (!r.ok) throw new Error(`ActisenseCloud answered ${r.status} ${r.statusText} (${url.replace(base, '')})`);
        return r.json();
    }
    const ids = v => (Array.isArray(v) ? v.flat(3).map(Number).filter(Number.isFinite) : []);
    let list = [];
    let next = cursor;
    if (cursor === null || cursor === undefined) {
        // the very first run: the newest blocks only (where the boat is now), and carry on from the newest of them
        list = ids(await call(`${dev}/latestBlocks?count=50`));
        next = list.length ? Math.max(...list) : null;
    } else {
        // every block that arrived since last time, in pages, up to maxBlocks a run (the rest next run)
        for (;;) {
            const page = ids(await call(`${dev}/blocks?afterBlockId=${next}&count=500`));
            list.push(...page);
            if (page.length) next = page[page.length - 1];
            if (page.length < 500 || list.length >= maxBlocks) break;
        }
    }
    const messages = [];
    // 50 blocks a call: a block is about a minute of the boat's network (a few hundred messages)
    for (let i = 0; i < list.length; i += 50) messages.push(...(await call(`${dev}/byBlocks`, { blockIds: list.slice(i, i + 50), process: true })));
    return { points: positions(messages), cursor: next, blocks: list.length };
}
