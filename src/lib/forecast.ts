/** Windy's forecast where the boat is: wind (ECMWF) and waves, hour by hour */
import { pointForecast } from './adapters/windy';
import { celsiusFromKelvin } from './units';
import type { PointForecast, PointForecastData } from './adapters/windy';
import type { Hour } from './types';

export const WIND_MODEL = 'ecmwf';
const WAVE_MODELS = ['ecmwfWaves', 'gfsWaves'];
const LIFE = 20 * 60e3;
const cache = new Map<string, { at: number; p: Promise<PointForecast | null> }>();

/** The forecast for the boat's own position (to about 100 m), like Windy's point forecast there */
function getFull(model: string, lat: number, lon: number): Promise<PointForecast | null> {
    const la = Math.round(lat * 1000) / 1000;
    const lo = Math.round(lon * 1000) / 1000;
    const key = `${model}|${la}|${lo}`;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < LIFE) {return hit.p;}
    const p = pointForecast(model, la, lo).catch(e => {
        console.info(`[racetrack] ${model} not available here`, e);
        cache.delete(key);
        return null;
    });
    cache.set(key, { at: Date.now(), p });
    while (cache.size > 64) {cache.delete(cache.keys().next().value as string);}
    return p;
}
const get = async (model: string, lat: number, lon: number): Promise<PointForecastData | null> => (await getFull(model, lat, lon))?.data ?? null;

const val = (d: PointForecastData | null, col: string, i: number): number | null => {
    const v = d?.[col]?.[i];
    return typeof v === 'number' && isFinite(v) ? v : null;
};
const nearest = (ts: number[], t: number): number => {
    let best = 0;
    for (let i = 1; i < ts.length; i++) {if (Math.abs(ts[i] - t) < Math.abs(ts[best] - t)) {best = i;}}
    return best;
};

/** The forecast at a place from `from` for `hours` hours, one row per `step` hours */
export async function hoursAt(lat: number, lon: number, from = Date.now(), hours = 24, step = 3): Promise<Hour[]> {
    const d = await get(WIND_MODEL, lat, lon);
    if (!d?.ts?.length) {return [];}
    let w: PointForecastData | null = null;
    for (const m of WAVE_MODELS) {
        w = await get(m, lat, lon);
        if (w?.ts?.length && Array.isArray(w.waves) && w.waves.some(x => x !== null)) {break;}
        w = null;
    }
    const out: Hour[] = [];
    const first = Math.floor(from / 3600e3) * 3600e3;
    for (let t = first; t <= first + hours * 3600e3; t += step * 3600e3) {
        const i = nearest(d.ts, t);
        if (Math.abs(d.ts[i] - t) > 3 * 3600e3) {continue;}
        const j = w ? nearest(w.ts, t) : -1;
        const wv = w && Math.abs(w.ts[j] - t) <= 3 * 3600e3 ? w : null;
        out.push({
            ts: d.ts[i],
            wind: val(d, 'wind', i), gust: val(d, 'windGust', i), dir: val(d, 'windDir', i),
            temp: celsiusFromKelvin(val(d, 'temperature', i)), rain: val(d, 'precipAmount', i),
            waves: val(wv, 'waves', j), wavesDir: val(wv, 'wavesDir', j), wavesPeriod: val(wv, 'wavesPeriod', j),
        });
    }
    // the same hour twice (a model with 3-hour steps later on): keep one
    return out.filter((h, k) => k === 0 || h.ts !== out[k - 1].ts);
}

/** Right now at a place */
export async function nowAt(lat: number, lon: number): Promise<Hour | null> {
    return (await hoursAt(lat, lon, Date.now(), 0, 1))[0] ?? null;
}

/** one model's line in the dashboard's forecast chart (m/s for wind and gusts, m for waves; null: the model has nothing then) */
/** one model's line: values in SI (m/s, m), dirs where it comes from (°) at the same times (wind; waves: their own) */
export interface ModelLine { model: string; name: string; values: (number | null)[]; dirs: (number | null)[] }
export interface Models { ts: number[]; wind: ModelLine[]; gust: ModelLine[]; waves: ModelLine[] }

const WIND_MODELS: [string, string][] = [['ecmwf', 'ECMWF'], ['gfs', 'GFS'], ['icon', 'ICON']];
const WAVE_LINES: [string, string][] = [['ecmwfWaves', 'ECMWF WAM'], ['gfsWaves', 'GFS Wave']];

/**
 * Several models side by side at one place (the live dashboard's chart, like Windy's forecast comparison; owner, 2 Dec):
 * wind and gusts from ECMWF, GFS and ICON, waves from ECMWF WAM and GFS Wave, one row every `step` hours from `from`.
 * A model that doesn't cover the place is left out; null when none does.
 */
export async function modelsAt(lat: number, lon: number, from = Date.now(), hours = 120, step = 3): Promise<Models | null> {
    const all = await Promise.all([...WIND_MODELS, ...WAVE_LINES].map(async ([m, name]) => ({ m, name, d: await get(m, lat, lon) })));
    const first = Math.ceil(from / 3600e3) * 3600e3;
    const ts: number[] = [];
    for (let t = first; t <= first + hours * 3600e3; t += step * 3600e3) {ts.push(t);}
    const line = (m: string, name: string, d: PointForecastData | null, col: string, dirCol: string): ModelLine | null => {
        if (!d?.ts?.length || !Array.isArray(d[col])) {return null;}
        // a time the model doesn't cover (before its run, after its last hour) stays empty
        const at = ts.map(t => {
            const i = nearest(d.ts, t);
            return Math.abs(d.ts[i] - t) <= 3 * 3600e3 ? i : -1;
        });
        const values = at.map(i => (i < 0 ? null : val(d, col, i)));
        const dirs = at.map(i => (i < 0 || !Array.isArray(d[dirCol]) ? null : val(d, dirCol, i)));
        return values.some(v => v !== null) ? { model: m, name, values, dirs } : null;
    };
    const pick = (list: [string, string][], col: string, dirCol: string) => list
        .map(([m, name]) => line(m, name, all.find(a => a.m === m)?.d ?? null, col, dirCol))
        .filter((x): x is ModelLine => !!x);
    const out = { ts, wind: pick(WIND_MODELS, 'wind', 'windDir'), gust: pick(WIND_MODELS, 'windGust', 'windDir'), waves: pick(WAVE_LINES, 'waves', 'wavesDir') };
    return out.wind.length || out.waves.length ? out : null;
}
