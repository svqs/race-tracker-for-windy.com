<!--
    The live dashboard's chart, drawn like Windy's own forecast comparison (owner, 2 Dec; 8 Dec): a light card, a row of
    days, a row of hours, the nights lavender. The main line is what the boat measured (solid, Windy red), up to now; the
    models' forecasts are dashed, from the day before to days ahead. Below, a row of arrows (where the wind goes): the
    measured wind, and the forecast after now; tap a model's chip and the row (and its line) is that model's. Hovering (a
    tap on phones) shows a tag: on board first, then each model, each with its arrow. It scrolls sideways: 150 px a day.
-->
<div class="mc">
    <div class="side" class:arrows>
        <span class="lt">{ W.dashTime }</span>
        <span class="lv">{ label }<br />{ unit }</span>
        {#if arrows}<span class="la">{ W.dashDir }</span>{/if}
    </div>
    <div class="scroll" bind:this={ scroller }>
        <div class="plot" class:arrows style="width: { cw }px">
            {#each nights as n, i (i)}<span class="night" style="left: { n.x }px; width: { n.w }px"></span>{/each}
            {#each heads as h, i (i)}<span class="dayh" class:first={ i === 0 } style="left: { h.x }px; width: { h.w }px">{ h.text }</span>{/each}
            {#each hourTicks as h, i (i)}<span class="hour" class:mid={ h.mid } style="left: { h.x - 8 }px">{ h.text }</span>{/each}
            {#if nowX > 8}<span class="nowl" style="left: { nowX }px">{ W.dashNow }</span>{/if}
            <svg width={ cw } height={ CH } viewBox="0 0 { cw } { CH }" role="img" aria-label={ label }>
                <defs>
                    <linearGradient id="rt-mc-ob" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9d0300" stop-opacity="0.22" /><stop offset="1" stop-color="#9d0300" stop-opacity="0.02" /></linearGradient>
                </defs>
                {#if nowX > 8}<line x1={ nowX } x2={ nowX } y1={ -22 } y2={ CH } stroke="#8a8a8a" stroke-width="1" stroke-dasharray="3 3" />{/if}
                {#each lines as l (l.name)}
                    <path d={ l.d } stroke={ l.color } stroke-width={ focus === l.name ? 2.2 : 1.3 } stroke-dasharray="4 3" fill="none" opacity={ focus && focus !== l.name ? 0.3 : 1 } />
                {/each}
                {#if mArea}<path d={ mArea } fill="url(#rt-mc-ob)" opacity={ focus ? 0.4 : 1 } />{/if}
                {#if mPath}<path d={ mPath } stroke="var(--rt-onBoard, #9d0300)" stroke-width="2.6" fill="none" stroke-linejoin="round" stroke-linecap="round" opacity={ focus ? 0.45 : 1 } />{/if}
                {#if mLast}<circle cx={ mLast[0] } cy={ mLast[1] } r="3.5" fill="var(--rt-onBoard, #9d0300)" stroke="#fff" stroke-width="1.5" />{/if}
                {#if hovering && hx !== null}
                    <line x1={ hx } x2={ hx } y1="0" y2={ CH } stroke="#9a9a9a" stroke-width="1" />
                    {#if hm}<circle cx={ xOf(hm.t) } cy={ y(hm.v) } r="4.5" fill="var(--rt-onBoard, #9d0300)" stroke="#fff" stroke-width="2" />{/if}
                    {#if hi !== null}
                        {#each lines as l (l.name)}{#if l.values[hi] !== null && (!focus || focus === l.name)}<circle cx={ xs[hi] } cy={ y(l.values[hi] ?? 0) } r="3" fill={ l.color } stroke="#fff" stroke-width="1.5" />{/if}{/each}
                    {/if}
                {/if}
            </svg>
            {#if arrows}
                <div class="arow">
                    {#each arrowRow as a, i (i)}
                        <span class="ar" style="left: { a.x - 8 }px; color: { a.color }; transform: rotate({ a.d + 180 }deg)"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3M4.5 6.5 8 3l3.5 3.5" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round" /></svg></span>
                    {/each}
                </div>
            {/if}
            <!-- svelte-ignore a11y-no-static-element-interactions a11y-click-events-have-key-events -->
            <div class="hit" on:mousemove={ hover } on:mouseleave={ leave } on:click={ hover }></div>
            {#if hovering && hx !== null && (hm || hi !== null)}
                <div class="tip" style="left: { tipX }px">
                    <b>{ when(hm ? hm.t : hi !== null ? ts[hi] : 0) }</b>
                    {#if hm}<span class="row ob"><i style="border-top: 2.6px solid var(--rt-onBoard, #9d0300)"></i><span>{ measuredLabel }</span><em>{#if hm.d !== null}<u style="transform: rotate({ hm.d + 180 }deg)">↑</u>{/if}</em><b>{ fmt(hm.v) }</b></span>{/if}
                    {#if hi !== null}
                        {#each lines as l (l.name)}{#if l.values[hi] !== null}<span class="row" class:dim={ focus && focus !== l.name }><i style="border-top: 1.6px dashed { l.color }"></i><span>{ l.name }</span><em>{#if l.dirs[hi] !== null && l.dirs[hi] !== undefined}<u style="transform: rotate({ (l.dirs[hi] ?? 0) + 180 }deg)">↑</u>{/if}</em><b>{ fmt(l.values[hi]) }</b></span>{/if}{/each}
                    {/if}
                </div>
            {/if}
        </div>
    </div>
</div>
<div class="legend">
    {#if mPath}<button class="chip" class:on={ !focus } on:click={ () => setFocus(null) }><i style="border-top: 2.6px solid var(--rt-onBoard, #9d0300)"></i>{ measuredLabel }</button>{/if}
    {#each lines as l (l.name)}<button class="chip" class:on={ focus === l.name } on:click={ () => setFocus(focus === l.name ? null : l.name) }><i style="border-top: 1.6px dashed { l.color }"></i>{ l.name }</button>{/each}
</div>

<script context="module" lang="ts">
    /** the models' colours, in their order (the dashboard's header uses them too) */
    export const MODEL_COLORS = ['#5b7fd6', '#b569c9', '#4fae5a', '#d1873a'];
</script>

<script lang="ts">
    import { createEventDispatcher, onMount, tick } from 'svelte';
    import { sunTimes } from '../lib/sun';
    import { dayName, whenName } from '../lib/days';

    interface Line { model: string; name: string; values: (number | null)[]; dirs: (number | null)[] }
    export let W: Record<string, string>;
    /** the rows' times (ms): from the day before to days ahead */
    export let ts: number[] = [];
    /** one line per model, already in the shown unit */
    export let models: Line[] = [];
    export let label = '';
    export let unit = '';
    /** decimals for the shown values (waves: 1) */
    export let digits = 0;
    /** where the athlete is: the nights */
    export let lat = 0;
    export let lon = 0;
    export let now = Date.now();
    /** measured on the boat (in the shown unit), oldest first, with where the wind came from (°) */
    export let measured: { t: number; v: number; d: number | null }[] = [];
    export let measuredLabel = '';
    /** the row of arrows under the chart (wind and gusts) */
    export let arrows = true;
    /** the model picked by its chip (null: what the boat measured) */
    export let focus: string | null = null;

    const dispatch = createEventDispatcher<{ cursor: { i: number | null; m: { t: number; v: number; d: number | null } | null } | null; focus: string | null }>();
    const COLORS = MODEL_COLORS;
    const PX_H = 150 / 24;
    const CH = 150;
    const H = 3600e3;
    let hovering = false;
    let scroller: HTMLDivElement;

    function setFocus(f: string | null) {
        focus = f;
        dispatch('focus', f);
    }

    // the chart starts at the first row or the first reading (up to a day back), whichever is earlier
    $: shown = measured.filter(m => m.t >= now - 26 * H && m.t <= now + H);
    $: t0 = Math.min(ts[0] ?? now, shown[0]?.t ?? now);
    $: tEnd = ts[ts.length - 1] ?? now;
    $: cw = Math.max(200, Math.round(((tEnd - t0) / H) * PX_H) + 8);
    const xOfAt = (t: number, from: number): number => 4 + ((t - from) / H) * PX_H;
    $: xOf = (t: number): number => xOfAt(t, t0);
    $: xs = ts.map(xOf);
    $: nowX = xOf(now);
    $: top = niceTop(Math.max(1, ...models.flatMap(m => m.values.filter((x): x is number => x !== null)), ...shown.map(m => m.v)));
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
    $: lines = models.map((m, i) => ({ ...m, color: COLORS[i % COLORS.length], d: (void xs, void top, path(m.values)) }));
    // the measured line: by time, broken where readings are more than two hours apart, with a soft fill below
    $: mPath = (() => {
        let d = '';
        shown.forEach((m, i) => {
            const gap = i === 0 || m.t - shown[i - 1].t > 2 * H;
            d += `${gap ? 'M' : ' L'}${xOf(m.t).toFixed(1)} ${y(m.v).toFixed(1)}`;
        });
        return d;
    })();
    $: mArea = shown.length > 1 ? `M${xOf(shown[0].t).toFixed(1)} ${CH} ${shown.map(m => `L${xOf(m.t).toFixed(1)} ${y(m.v).toFixed(1)}`).join(' ')} L${xOf(shown[shown.length - 1].t).toFixed(1)} ${CH} Z` : '';
    $: mLast = shown.length ? [xOf(shown[shown.length - 1].t), y(shown[shown.length - 1].v)] : null;

    // the arrows: every 3 hours; before now what the boat measured, after now the first model (or the picked model all along)
    $: arrowRow = (() => {
        const out: { x: number; d: number; color: string }[] = [];
        const picked = focus ? lines.find(l => l.name === focus) : null;
        if (picked) {
            ts.forEach((t, i) => { const d = picked.dirs[i]; if (d !== null && d !== undefined) {out.push({ x: xOf(t), d, color: picked.color });} });
            return out;
        }
        for (let t = Math.ceil(t0 / (3 * H)) * 3 * H; t <= now; t += 3 * H) {
            const near = shown.filter(m => Math.abs(m.t - t) <= 45 * 60e3 && m.d !== null);
            if (near.length) {out.push({ x: xOf(t), d: circMean(near.map(m => m.d ?? 0)), color: 'var(--rt-onBoard, #9d0300)' });}
        }
        const first = lines[0];
        if (first) {ts.forEach((t, i) => { const d = first.dirs[i]; if (t > now + 30 * 60e3 && d !== null && d !== undefined) {out.push({ x: xOf(t), d, color: '#6b6b6b' });} });}
        return out;
    })();
    function circMean(ds: number[]): number {
        const e = ds.reduce((a, d) => a + Math.sin((d * Math.PI) / 180), 0);
        const n = ds.reduce((a, d) => a + Math.cos((d * Math.PI) / 180), 0);
        return ((Math.atan2(e, n) * 180) / Math.PI + 360) % 360;
    }

    // days (where he is: sun time) and hours every 3 hours; nights from sunset to sunrise
    const sun = (t: number): number => t + (lon / 15) * H;
    $: dayStarts = (() => {
        const out: number[] = [];
        let d = Math.floor(sun(t0) / 864e5) * 864e5 - (lon / 15) * H;
        while (d < tEnd) { d += 864e5; out.push(d); }
        return out;
    })();
    $: heads = [t0, ...dayStarts.filter(d => d < tEnd)].map((d, i, list) => {
        const x = i === 0 ? 0 : xOf(d);
        const x1 = i + 1 < list.length ? xOf(list[i + 1]) : cw;
        return { x, w: Math.max(0, x1 - x), text: x1 - x > 70 ? dayName(sun(d) + (i === 0 ? 0 : 1), true) : '' };
    });
    $: hourTicks = (() => {
        const out: { x: number; text: string; mid: boolean }[] = [];
        for (let t = Math.ceil(sun(t0) / (3 * H)) * 3 * H - (lon / 15) * H; t <= tEnd; t += 3 * H) {
            if (Math.abs(xOf(t) - nowX) < 14) {continue;}
            const h = new Date(sun(t)).getUTCHours();
            out.push({ x: xOf(t), text: String(h), mid: h === 0 });
        }
        return out;
    })();
    $: nights = (() => {
        const out: { x: number; w: number }[] = [];
        for (let d = t0 - 864e5; d < tEnd; d += 864e5) {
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

    // hovering: the time under the pointer; the reading nearest it (within 45 min) and the row nearest it (within 1.5 h)
    let hx: number | null = null;
    let hm: { t: number; v: number; d: number | null } | null = null;
    let hi: number | null = null;
    let tipX = 0;
    // the tag beside the pointer, on whichever side has room in what's visible of the scrolling chart
    $: if (hx !== null) {
        const right = scroller ? scroller.scrollLeft + scroller.clientWidth : cw;
        tipX = hx + 172 > right ? Math.max(scroller ? scroller.scrollLeft : 0, hx - 172) : hx + 12;
    }
    function hover(e: MouseEvent) {
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * cw;
        const t = t0 + ((x - 4) / PX_H) * H;
        let m: typeof hm = null;
        for (const s of shown) { if (Math.abs(s.t - t) <= 45 * 60e3 && (!m || Math.abs(s.t - t) < Math.abs(m.t - t))) {m = s;} }
        let i: number | null = null;
        ts.forEach((v, k) => { if (Math.abs(v - t) <= 1.5 * H && (i === null || Math.abs(v - t) < Math.abs(ts[i] - t))) {i = k;} });
        if (i !== null && !lines.some(l => l.values[i ?? 0] !== null)) {i = null;}
        hovering = true;
        hx = m && (i === null || Math.abs(m.t - t) < Math.abs(ts[i] - t)) ? xOf(m.t) : i !== null ? xs[i] : x;
        hm = m;
        hi = i;
        dispatch('cursor', { i, m });
    }
    function leave() {
        hovering = false;
        hx = null; hm = null; hi = null;
        dispatch('cursor', null);
    }
    // open where it matters: a little before now
    onMount(async () => {
        await tick();
        if (scroller && nowX > 140) {scroller.scrollLeft = nowX - 140;}
    });
</script>

<style>
    .mc { display: flex; background: #f7f7f7; border-radius: 8px; overflow: hidden; color: #444; }
    .side { position: relative; width: 52px; flex: none; background: #eeeeee; height: 196px; }
    .side.arrows { height: 226px; }
    .lt { position: absolute; left: 7px; top: 25px; font-size: 10.5px; color: #555; }
    .lv { position: absolute; left: 7px; top: 96px; font-size: 10.5px; color: #555; line-height: 1.3; }
    .la { position: absolute; left: 7px; top: 204px; font-size: 10.5px; color: #555; }
    .scroll { flex: 1; min-width: 0; overflow-x: auto; overflow-y: hidden; scrollbar-width: thin; scrollbar-color: #cfcfcf transparent; }
    .plot { position: relative; height: 196px; }
    .plot.arrows { height: 226px; }
    .night { position: absolute; top: 22px; height: 174px; background: #e9e8f3; }
    .plot.arrows .night { height: 204px; }
    .dayh { position: absolute; top: 0; height: 22px; line-height: 22px; overflow: hidden; box-sizing: border-box; padding-left: 8px; font-size: 12px; color: #444; white-space: nowrap; border-left: 1px solid #d9d9d9; }
    .dayh.first { border-left: 0; }
    .hour { position: absolute; top: 24px; width: 16px; text-align: center; font-size: 10.5px; color: #555; }
    .hour.mid { color: #222; }
    .nowl { position: absolute; top: 24px; transform: translateX(-50%); padding: 0 4px; border-radius: 3px; background: #f7f7f7; font-size: 10.5px; font-weight: 600; color: #222; z-index: 1; }
    svg { position: absolute; left: 0; top: 44px; overflow: visible; }
    .arow { position: absolute; left: 0; right: 0; top: 200px; height: 22px; border-top: 1px solid #e2e2e2; }
    .ar { position: absolute; top: 4px; width: 16px; height: 16px; display: block; }
    .ar svg { position: static; display: block; }
    .hit { position: absolute; left: 0; top: 22px; right: 0; bottom: 0; cursor: crosshair; }
    .tip { position: absolute; top: 50px; width: 160px; padding: 7px 9px; border-radius: 6px; background: #fff; box-shadow: 0 2px 10px rgba(0, 0, 0, .18); display: flex; flex-direction: column; gap: 3px; box-sizing: border-box; pointer-events: none; z-index: 2; font-size: 11px; color: #333; }
    .tip > b { font-weight: 600; padding-bottom: 3px; }
    .row { display: flex; align-items: center; gap: 6px; }
    .row.ob { font-weight: 600; color: #9d0300; padding-bottom: 2px; }
    .row.dim { opacity: .45; }
    .row i { width: 16px; height: 0; flex: none; }
    .row > span { flex: 1; min-width: 0; }
    .row em { font-style: normal; width: 12px; flex: none; text-align: center; }
    .row u { display: inline-block; text-decoration: none; font-size: 12px; line-height: 1; }
    .row b { font-weight: 600; min-width: 40px; text-align: right; }
    .legend { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .chip { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px; border-radius: 13px; border: 1px solid var(--rt-uLine, #4d4d4d); background: transparent; color: var(--rt-uSub, #b0b0b0); font: inherit; font-size: 11.5px; cursor: pointer; }
    .chip.on { border-color: var(--rt-uText, #f8f8f8); color: var(--rt-uText, #f8f8f8); }
    .chip i { width: 16px; height: 0; }
</style>
