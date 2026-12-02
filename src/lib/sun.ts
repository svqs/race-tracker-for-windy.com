/** Sunrise and sunset at a place on a day (the sunrise equation; a minute or two off, plenty for "sunset in 3 h 40") */
import { sunTime } from './days';

const RAD = Math.PI / 180;
const J2000 = Date.UTC(2000, 0, 1, 12);

/** sunrise and sunset (ms) of the day `t` falls on where the athlete is; null near the poles (midnight sun, polar night) */
export function sunTimes(lat: number, lon: number, t: number): { rise: number; set: number } | null {
    const n = Math.floor(sunTime(t, lon) / 864e5) - Math.floor(J2000 / 864e5);
    const j = n - lon / 360;
    const m = (357.5291 + 0.98560028 * j) % 360;
    const c = 1.9148 * Math.sin(m * RAD) + 0.02 * Math.sin(2 * m * RAD) + 0.0003 * Math.sin(3 * m * RAD);
    const l = (m + c + 180 + 102.9372) % 360;
    const transit = j + 0.0053 * Math.sin(m * RAD) - 0.0069 * Math.sin(2 * l * RAD);
    const dec = Math.asin(Math.sin(l * RAD) * Math.sin(23.44 * RAD));
    const cosW = (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * Math.sin(dec)) / (Math.cos(lat * RAD) * Math.cos(dec));
    if (cosW < -1 || cosW > 1) {return null;}
    const w = Math.acos(cosW) / RAD / 360;
    return { rise: J2000 + (transit - w) * 864e5, set: J2000 + (transit + w) * 864e5 };
}
