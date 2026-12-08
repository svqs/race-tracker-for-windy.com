<!--
    The live dashboard's forecast chart (owner, 2 Dec), drawn like Windy's own forecast comparison: a light card, a row of
    days, a row of hours, the nights lavender, one dashed line per model and a solid line for their average with a soft
    fill. Hovering (or a tap on phones) shows a tag with every model's value then; the card above shows the average at
    that time (cur). It scrolls sideways: about 150 px a day.
-->
<div class="mc">
    <div class="side">
        <span class="lt">{ W.dashTime }</span>
        <span class="lv">{ label }<br />{ unit }</span>
    </div>
    <div class="scroll">
        <div class="plot" style="width: { cw }px">
            {#each nights as n, i (i)}<span class="night" style="left: { n.x }px; width: { n.w }px"></span>{/each}
            {#each heads as h, i (i)}<span class="dayh" class:first={ i === 0 } style="left: { h.x }px; width: { h.w }px">{ h.text }</span>{/each}
            {#if pastW > 0}<span class="nowl" style="left: { nowX }px">{ W.dashNow }</span>{/if}
            {#each hourTicks as h, i (i)}<span class="hour" class:mid={ h.mid } style="left: { h.x - 8 }px">{ h.text }</span>{/each}
            <svg width={ cw } height={ CH } viewBox="0 0 { cw } { CH }" role="img" aria-label={ label }>
                <defs>
                    <linearGradient id="rt-mc-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bcd6f2" stop-opacity="0.9" /><stop offset="1" stop-color="#f2f8ff" stop-opacity="0.15" /></linearGradient>
                </defs>
                {#if avgPath}<path d={ areaPath } fill="url(#rt-mc-fill)" />{/if}
                {#each lines as l (l.name)}<path d={ l.d } stroke={ l.color } stroke-width="1.3" stroke-dasharray="4 3" fill="none" />{/each}
                {#if avgPath}<path d={ avgPath } stroke="#3d4a8a" stroke-width="2.2" fill="none" stroke-linejoin="round" />{/if}
                {#if pastW > 0}<line x1={ nowX } x2={ nowX } y1={ -22 } y2={ CH } stroke="#8a8a8a" stroke-width="1" stroke-dasharray="3 3" />{/if}
                {#if mPath}<path d={ mPath } stroke="var(--rt-onBoard, #e4473d)" stroke-width="2.4" fill="none" stroke-linejoin="round" stroke-linecap="round" />{/if}
                {#if mLast}<circle cx={ mLast[0] } cy={ mLast[1] } r="3.5" fill="var(--rt-onBoard, #e4473d)" stroke="#fff" stroke-width="1.5" />{/if}
                {#if hovering && cur !== null}
                    <line x1={ xs[cur] } x2={ xs[cur] } y1="0" y2={ CH } stroke="#9a9a9a" stroke-width="1" />
                    {#if avg[cur] !== null}<circle cx={ xs[cur] } cy={ y(avg[cur] ?? 0) } r="4.5" fill="#3d4a8a" stroke="#fff" stroke-width="2" />{/if}
                {/if}
                {#if hovering && past !== null}
                    <line x1={ xOf(measured[past].t) } x2={ xOf(measured[past].t) } y1="0" y2={ CH } stroke="#9a9a9a" stroke-width="1" />
                    <circle cx={ xOf(measured[past].t) } cy={ y(measured[past].v) } r="4.5" fill="var(--rt-onBoard, #e4473d)" stroke="#fff" stroke-width="2" />
                {/if}
            </svg>
            <!-- svelte-ignore a11y-no-static-element-interactions a11y-click-events-have-key-events -->
            <div class="hit" on:mousemove={ hover } on:mouseleave={ leave } on:click={ hover }></div>
            {#if hovering && past !== null}
                <div class="tip" style="left: { pastTipX }px; top: 56px">
                    <b>{ when(measured[past].t) }</b>
                    <span class="row"><i style="border-top: 2.4px solid var(--rt-onBoard, #e4473d)"></i>{ measuredLabel }<b>{ fmt(measured[past].v) }</b></span>
                </div>
            {/if}
            {#if hovering && cur !== null}
                <div class="tip" style="left: { tipX }px; top: { tipY }px">
                    <b>{ when(ts[cur]) }</b>
                    <span class="row"><i style="border-top: 2.4px solid #3d4a8a"></i>{ W.dashAvgLine }<b>{ fmt(avg[cur]) }</b></span>
                    {#each lines as l (l.name)}<span class="row"><i style="border-top: 1.6px dashed { l.color }"></i>{ l.name }<b>{ fmt(l.values[cur]) }</b></span>{/each}
                </div>
            {/if}
        </div>
    </div>
</div>
<div class="legend">
    {#if mPath}<span><i style="border-top: 2.4px solid var(--rt-onBoard, #e4473d)"></i>{ measuredLabel }</span>{/if}
    <span><i style="border-top: 2.4px solid var(--rt-uText, #f8f8f8)"></i>{ W.dashAvgLine }</span>
    {#each lines as l (l.name)}<span><i style="border-top: 1.6px dashed { l.color }"></i>{ l.name }</span>{/each}
</div>

<script lang="ts">
    import { createEventDispatcher } from 'svelte';
    import { sunTimes } from '../lib/sun';
    import { dayName, whenName } from '../lib/days';
    import type { ModelLine } from '../lib/forecast';

    export let W: Record<string, string>;
    /** the rows' times (ms) */
    export let ts: number[] = [];
    /** one line per model, already in the shown unit */
    export let models: ModelLine[] = [];
    export let label = '';
    export let unit = '';
    /** decimals for the shown values (waves: 1) */
    export let digits = 0;
    /** where the athlete is: the nights */
    export let lat = 0;
    export let lon = 0;
    /** the hovered row (null: now) */
    export let cur: number | null = null;
    /** measured on the boat (already in the shown unit), oldest first: drawn red before now, up to a day back */
    export let measured: { t: number; v: number }[] = [];
    export let measuredLabel = '';

    const dispatch = createEventDispatcher<{ cursor: number | null; past: { t: number; v: number } | null }>();
    const COLORS = ['#5b7fd6', '#b569c9', '#4fae5a', '#d1873a'];
    const PX_H = 150 / 24;
    const CH = 150;
    let hovering = false;

    // the chart starts with what was measured on the boat (up to a day before the forecast), then the forecast
    $: f0 = ts[0] ?? Date.now();
    $: shown = measured.filter(m => m.t >= f0 - 24 * 3600e3 && m.t <= f0 + 3600e3);
    $: t0 = shown.length ? Math.min(f0, shown[0].t) : f0;
    $: hoursSpan = ts.length ? (ts[ts.length - 1] - t0) / 3600e3 : 0;
    $: cw = Math.max(200, Math.round(hoursSpan * PX_H) + 8);
    const xOf = (t: number): number => 4 + ((t - t0) / 3600e3) * PX_H;
    $: xs = ts.map(xOf);
    $: avg = ts.map((_, i) => {
        const v = models.map(m => m.values[i]).filter((x): x is number => x !== null);
        return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
    });
    $: top = niceTop(Math.max(1, ...models.flatMap(m => m.values.filter((x): x is number => x !== null)), ...shown.map(m => m.v)));
    $: nowX = xOf(f0);
    $: pastW = nowX - xOf(t0);
    function niceTop(v: number): number {
        const step = v > 20 ? 10 : v > 8 ? 5 : v > 3 ? 1 : 0.5;
        return Math.ceil((v * 1.12) / step) * step;
    }
    $: y = (v: number): number => CH - 6 - (v / top) * (CH - 18);
    /** a smooth line through the values (gaps where a model has nothing) */
    function path(values: (number | null)[]): string {
        let d = '';
        let prev: [number, number] | null = null;
        let prev2: [number, number] | null = null;
        values.forEach((v, i) => {
            if (v === null) { prev = null; prev2 = null; return; }
            const p: [number, number] = [xs[i], y(v)];
            if (!prev) {d += `M${p[0].toFixed(1)} ${p[1].toFixed(1)}`;}
            else {
                const next = values[i + 1];
                const p3: [number, number] = next !== null && next !== undefined ? [xs[i + 1], y(next)] : p;
                const p0 = prev2 ?? prev;
                const c1 = [prev[0] + (p[0] - p0[0]) / 6, prev[1] + (p[1] - p0[1]) / 6];
                const c2 = [p[0] - (p3[0] - prev[0]) / 6, p[1] - (p3[1] - prev[1]) / 6];
                d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
            }
            prev2 = prev;
            prev = p;
        });
        return d;
    }
    // the measured line: by time, broken where readings are more than two hours apart
    $: mPath = (() => {
        let d = '';
        shown.forEach((m, i) => {
            const gap = i === 0 || m.t - shown[i - 1].t > 2 * 3600e3;
            d += `${gap ? 'M' : ' L'}${xOf(m.t).toFixed(1)} ${y(m.v).toFixed(1)}`;
        });
        return d;
    })();
    $: mLast = shown.length ? [xOf(shown[shown.length - 1].t), y(shown[shown.length - 1].v)] : null;
    $: lines = models.map((m, i) => ({ name: m.name, values: m.values, color: COLORS[i % COLORS.length], d: path(m.values) }));
    $: avgPath = avg.some(v => v !== null) ? path(avg) : '';
    $: firstX = xs[avg.findIndex(v => v !== null)] ?? 4;
    $: lastX = xs[avg.length - 1 - [...avg].reverse().findIndex(v => v !== null)] ?? cw;
    $: areaPath = avgPath ? `${avgPath} L${lastX.toFixed(1)} ${CH} L${firstX.toFixed(1)} ${CH} Z` : '';

    // days (where he is: sun time) and hours every 3 hours; nights from sunset to sunrise
    const H = 3600e3;
    const sun = (t: number): number => t + (lon / 15) * H;
    $: dayStarts = (() => {
        const out: number[] = [];
        if (!ts.length) {return out;}
        let d = Math.floor(sun(t0) / 864e5) * 864e5 - (lon / 15) * H;
        while (d < ts[ts.length - 1]) { d += 864e5; out.push(d); }
        return out;
    })();
    $: heads = [t0, ...dayStarts.filter(d => d < ts[ts.length - 1])].map((d, i, list) => {
        const x = i === 0 ? 0 : xOf(d);
        const x1 = i + 1 < list.length ? xOf(list[i + 1]) : cw;
        return { x, w: Math.max(0, x1 - x), text: x1 - x > 70 ? dayName(sun(d) + (i === 0 ? 0 : 1), true) : '' };
    });
    $: hourTicks = (() => {
        const out: { x: number; text: string; mid: boolean }[] = [];
        if (!ts.length) {return out;}
        let t = Math.ceil(sun(t0) / (3 * H)) * 3 * H - (lon / 15) * H;
        for (; t <= ts[ts.length - 1]; t += 3 * H) {
            const h = new Date(sun(t)).getUTCHours();
            out.push({ x: xOf(t), text: String(h), mid: h === 0 });
        }
        return out;
    })();
    $: nights = (() => {
        const out: { x: number; w: number }[] = [];
        if (!ts.length) {return out;}
        for (let d = t0 - 864e5; d < ts[ts.length - 1]; d += 864e5) {
            const a = sunTimes(lat, lon, d);
            const b = sunTimes(lat, lon, d + 864e5);
            if (!a || !b) {continue;}
            const x0 = Math.max(0, xOf(a.set));
            const x1 = Math.min(cw, xOf(b.rise));
            if (x1 > x0) {out.push({ x: x0, w: x1 - x0 });}
        }
        return out;
    })();

    const fmt = (v: number | null): string => (v === null ? '–' : `${v.toFixed(digits)} ${unit}`);
    const when = (t: number): string => whenName(sun(t));
    $: tipX = cur === null ? 0 : xs[cur] + 160 > cw ? xs[cur] - 150 : xs[cur] + 12;
    $: tipY = cur === null ? 0 : Math.max(46, Math.min(y(avg[cur] ?? 0) + 44 - 40, 96));

    let past: number | null = null;
    $: pastTipX = past === null ? 0 : Math.max(0, Math.min(cw - 150, xOf(measured[past].t) + 12));
    function hover(e: MouseEvent) {
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * cw;
        // before now: what was measured on the boat
        if (pastW > 0 && x < nowX - 2 && shown.length) {
            let bi = 0;
            const tAt = t0 + ((x - 4) / PX_H) * 3600e3;
            measured.forEach((m, i) => { if (Math.abs(m.t - tAt) < Math.abs(measured[bi].t - tAt)) {bi = i;} });
            hovering = true;
            past = bi;
            if (cur !== null) { cur = null; dispatch('cursor', null); }
            dispatch('past', measured[bi]);
            return;
        }
        if (past !== null) { past = null; dispatch('past', null); }
        let best = 0;
        xs.forEach((v, i) => { if (Math.abs(v - x) < Math.abs(xs[best] - x)) {best = i;} });
        hovering = true;
        if (best !== cur) {
            cur = best;
            dispatch('cursor', best);
        }
    }
    function leave() {
        hovering = false;
        cur = null;
        if (past !== null) { past = null; dispatch('past', null); }
        dispatch('cursor', null);
    }
</script>

<style>
    .mc { display: flex; background: #f7f7f7; border-radius: 8px; overflow: hidden; color: #444; }
    .side { position: relative; width: 52px; flex: none; background: #eeeeee; height: 196px; }
    .lt { position: absolute; left: 7px; top: 25px; font-size: 10.5px; color: #555; }
    .lv { position: absolute; left: 7px; top: 96px; font-size: 10.5px; color: #555; line-height: 1.3; }
    .scroll { flex: 1; min-width: 0; overflow-x: auto; overflow-y: hidden; scrollbar-width: thin; scrollbar-color: #cfcfcf transparent; }
    .plot { position: relative; height: 196px; }
    .night { position: absolute; top: 22px; height: 174px; background: #e9e8f3; }
    .dayh { position: absolute; top: 0; height: 22px; line-height: 22px; overflow: hidden; box-sizing: border-box; padding-left: 8px; font-size: 12px; color: #444; white-space: nowrap; border-left: 1px solid #d9d9d9; }
    .dayh.first { border-left: 0; }
    .hour { position: absolute; top: 24px; width: 16px; text-align: center; font-size: 10.5px; color: #555; }
    .hour.mid { color: #222; }
    .nowl { position: absolute; top: 24px; transform: translateX(-50%); padding: 0 4px; border-radius: 3px; background: #f7f7f7; font-size: 10.5px; font-weight: 600; color: #222; z-index: 1; }
    svg { position: absolute; left: 0; top: 44px; overflow: visible; }
    .hit { position: absolute; left: 0; top: 22px; right: 0; height: 174px; cursor: crosshair; }
    .tip { position: absolute; width: 140px; padding: 7px 9px; border-radius: 6px; background: #fff; box-shadow: 0 2px 10px rgba(0, 0, 0, .18); display: flex; flex-direction: column; gap: 3px; box-sizing: border-box; pointer-events: none; z-index: 2; font-size: 11px; color: #333; }
    .tip > b { font-weight: 600; padding-bottom: 3px; }
    .row { display: flex; align-items: center; gap: 6px; }
    .row i { width: 16px; height: 0; flex: none; }
    .row b { margin-left: auto; font-weight: 600; }
    .legend { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 11px; color: var(--rt-uSub, #b0b0b0); margin-top: 8px; }
    .legend span { display: flex; align-items: center; gap: 6px; }
    .legend i { width: 16px; height: 0; }
</style>
