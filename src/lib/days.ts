/**
 * The crossing day by day, worked out from the track (the live dashboard, race.json "layout": "dashboard"; owner, 2 Dec).
 * A day is a calendar day where the athlete is (sun time: UTC moved by the longitude), so a day of kiting is never cut
 * in two. "On the kite" is the time between positions that move faster than a walk; a gap of more than 45 minutes
 * (the night, a tracker that's quiet) never counts.
 */
import { distanceKm } from './geo';
import type { TrackPoint } from './types';

const H = 3600e3;
const DAY = 24 * H;
/** faster than this between two positions (m/s, about 3 knots): on the kite */
const MOVING = 1.5;
/** a gap between two positions longer than this never counts as moving */
const GAP = 45 * 60e3;
/** two moving stretches closer than this are one */
const JOIN = 25 * 60e3;

export interface Stretch { from: number; to: number }
export interface Day {
    /** 1 = the start's day */
    n: number;
    /** the day's first and last position (ms) */
    first: number; last: number;
    /** along the track that day, km */
    km: number;
    /** time on the kite, ms */
    moving: number;
    /** the moving stretches (first one: when he started) */
    stretches: Stretch[];
    /** the fastest speed between two positions, m/s */
    top: number | null;
    /** where the day ended (its last position) */
    end: TrackPoint;
    /** km in each hour of sun time, 0–23 */
    hours: number[];
}

/** sun time at a longitude: UTC moved by 4 minutes a degree */
export const sunTime = (t: number, lon: number): number => t + (lon / 15) * H;
const dayIndex = (t: number, lon: number): number => Math.floor(sunTime(t, lon) / DAY);

/** a day in the panel, weekday first and the same in every language: "Thu 3", "Wednesday 2" (t already in sun time) */
export function dayName(t: number, long = false): string {
    const d = new Date(t);
    return `${d.toLocaleDateString(undefined, { weekday: long ? 'long' : 'short', timeZone: 'UTC' })} ${d.getUTCDate()}`;
}
/** "Thu 3, 14:10" (or 2:10 PM where the viewer's clock says so; t already in sun time) */
export const whenName = (t: number): string =>
    `${dayName(t)}, ${new Date(t).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })}`;

/** every day from the start to now; a day without a position (he isn't out yet, a quiet tracker) is there with 0 */
export function crossingDays(points: TrackPoint[], start: number, now?: number): Day[] {
    const pts = points.filter(p => p.t >= start);
    if (!pts.length) {return [];}
    const first = dayIndex(start, pts[0].lon);
    const days = new Map<number, Day>();
    const get = (p: TrackPoint): Day => {
        const n = Math.max(1, dayIndex(p.t, p.lon) - first + 1);
        let d = days.get(n);
        if (!d) {
            d = { n, first: p.t, last: p.t, km: 0, moving: 0, stretches: [], top: null, end: p, hours: new Array(24).fill(0) };
            days.set(n, d);
        }
        return d;
    };
    get(pts[0]);
    for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        const d = get(b);
        d.last = b.t;
        d.end = b;
        const km = distanceKm(a, b);
        const dt = b.t - a.t;
        d.km += km;
        const hour = new Date(sunTime(b.t, b.lon)).getUTCHours();
        d.hours[hour] += km;
        const speed = dt > 0 ? (km * 1000) / (dt / 1000) : 0;
        if (dt > 0 && dt <= GAP && speed > MOVING) {
            d.moving += dt;
            if (speed < 25) {d.top = Math.max(d.top ?? 0, speed);}
            const s = d.stretches[d.stretches.length - 1];
            if (s && a.t - s.to <= JOIN) {s.to = b.t;}
            else {d.stretches.push({ from: a.t, to: b.t });}
        }
    }
    const lastP = pts[pts.length - 1];
    const upTo = Math.max(...days.keys(), now !== undefined && now > lastP.t ? dayIndex(now, lastP.lon) - first + 1 : 0);
    const out: Day[] = [];
    for (let n = 1; n <= upTo; n++) {
        const prev = out[out.length - 1];
        const noon = (first + n - 1) * DAY + 12 * H - (lastP.lon / 15) * H;
        out.push(days.get(n) ?? { n, first: noon, last: noon, km: 0, moving: 0, stretches: [], top: null, end: prev?.end ?? pts[0], hours: new Array(24).fill(0) });
    }
    return out;
}

/** the average day so far: the days before today (today isn't over), else today */
export function averageDayKm(days: Day[]): number | null {
    const done = days.slice(0, -1).filter(d => d.km > 0);
    const list = done.length ? done : days;
    return list.length ? list.reduce((a, d) => a + d.km, 0) / list.length : null;
}
