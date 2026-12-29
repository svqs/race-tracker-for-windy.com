<!--
    The live dashboard (race.json "layout": "dashboard"; Koen, owner's design "Dashboard B", 2 Dec): one card split by thin
    lines. The route (a ring: how far along), wind / gusts / waves, the last 7 days (a circle a day, bigger the further),
    today and time on the kite. A tap opens a tile right where it is, the rest move down; ˄ closes it.
-->
{#if hasBoat}<span class="sect"><span>{ W.dashBoatSection }</span>{#if board}<em class="ok"><i></i>{ fill(W.dashLiveAgo, { ago: boardAgo }) }</em>{/if}</span>{/if}
<div class="dash">
    <!-- the route: ring, sailed, to go, halfway (owner, 8 Dec: no "from to" title) -->
    <!-- before the start (owner, 29 Dec: the dashboard is public from now on): the whole distance to go, "Soon" for the rest -->
    <button class="route" on:click={ () => { if (!soon) {toggle('route');} } } aria-expanded={ open === 'route' } class:soon disabled={ soon }>
        <span class="ring">
            <svg width="112" height="112" viewBox="0 0 112 112" aria-hidden="true">
                <circle cx="56" cy="56" r="50" fill="none" stroke="var(--rt-uLine, #4d4d4d)" stroke-width="5" />
                {#if progress > 0}<path d={ arc(progress) } fill="none" stroke="var(--rt-highlight, #d49500)" stroke-width="5" stroke-linecap="round" />{/if}
            </svg>
            <span class="ring-in"><b class="num">{ fmtDist(soon ? st.toFinish : st.sailed, S.dist) }</b><small>{ soon ? fill(W.dashUnitToGo, { unit: distLabel(S.dist) }) : distLabel(S.dist) }</small></span>
        </span>
        <span class="facts">
            {#if !soon}<span class="fh"><Chev on={ open === 'route' } /></span>{/if}
            <span class="fact"><span>{ W.dashSailed }</span>{#if soon}<b class="sn">{ W.dashSoon }</b>{:else}<b>{ fmtDist(st.sailed, S.dist) } { distLabel(S.dist) }</b>{/if}</span>
            <span class="fact"><span>{ W.dashToGo }</span><b>{ fmtDist(st.toFinish, S.dist) } { distLabel(S.dist) }</b></span>
            <span class="fact"><span>{ W.dashHalfway }</span>{#if soon}<b class="sn">{ W.dashSoon }</b>{:else}<b>{ halfway }</b>{/if}</span>
        </span>
    </button>
    {#if open === 'route'}
        <div class="more">
            <!-- a minimal timeline: what's done and what's left; drag him back through the days (the map follows) -->
            <div class="tl">
                <span class="tl-a">{ race.start.name }</span>
                <span class="tl-b">{ race.finish.name }</span>
                <span class="tl-base"></span>
                <span class="tl-done" style="width: { progress * 100 }%"></span>
                {#if scrub < days.length}<span class="tl-dim" style="left: { dayPos(scrub) * 100 }%; width: { (progress - dayPos(scrub)) * 100 }%"></span>{/if}
                <button class="tl-now" class:past={ scrub < days.length } style="left: { progress * 100 }%" on:click={ () => setScrub(days.length) }>{ W.dashNow }</button>
                <span class="tl-handle" style="left: { dayPos(scrub) * 100 }%"></span>
                {#if days.length > 1}
                    <input type="range" min="1" max={ days.length } step="1" value={ scrub } on:input={ e => setScrub(Number(e.currentTarget.value)) }
                        aria-label={ W.dashDrag } style="width: calc({ progress * 100 }% + 16px)" />
                {/if}
            </div>
            <div class="sd" class:past={ scrub < days.length }>
                <span class="sd-h">
                    <b>{ scrub < days.length ? fill(W.dashDayNW, { n: scrub, weekday: weekday(sel?.last ?? 0, sel?.end.lon ?? 0) }) : fill(W.dashTodayN, { n: scrub }) }</b>
                    {#if scrub < days.length}<button class="pill" on:click={ () => setScrub(days.length) }>{ W.dashBack }</button>{/if}
                </span>
                <span class="three">
                    <span><small>{ W.dashKited }</small><b>{ fmtDist(sel?.km ?? 0, S.dist) } <small>{ distLabel(S.dist) }</small></b></span>
                    <span><small>{ W.dashKite }</small><b>{ dur(sel?.moving ?? 0) }</b></span>
                    <span><small>{ W.dashAvgSpeed }</small><b>{ sel && sel.moving ? fmtSpeed((sel.km * 1000) / (sel.moving / 1000), S.wind) : '–' } <small>{ windLabel(speedUnit(S.wind)) }</small></b></span>
                </span>
                {#if sel}<small class="sub">{ fmtPosition(sel.end.lat, sel.end.lon) } · { fill(W.dashSailed, {}) } { fmtDist(cum[scrub - 1] ?? 0, S.dist) } { distLabel(S.dist) }</small>{/if}
            </div>
            <div class="rows">
                <span><span>{ W.dashAtSea }</span><b>{ fill(W.dashDaysN, { n: days.length }) }</b></span>
                <span><span>{ W.dashAverage }</span><b>{ avgKm ? fill(W.dashPerDay, { n: fmtDist(avgKm, S.dist), unit: distLabel(S.dist) }) : '–' }</b></span>
                <span><span>{ W.dashArrival }</span><b>{ arrival }</b></span>
            </div>
        </div>
    {/if}

    <!-- wind, gusts, waves: three tiles; one opens to the models' forecast (Windy's comparison) -->
    {#if open === 'wind' || open === 'gust' || open === 'waves'}
        <div class="more cond">
            <span class="ch">
                <span class="tabs">
                    {#each CONDS as c (c)}<button class="tab" class:on={ open === c } on:click={ () => { open = c; cur = null; focus = null; } }>{ condLabel(c) }</button>{/each}
                </span>
                <button class="x" on:click={ () => (open = null) } aria-label={ W.dashClose }><Chev on /></button>
            </span>
            <span class="big">
                <span class="bv"><b>{ head.value }</b><small>{ condUnit(open) }</small>{#if head.dir !== null}<span class="arrow hd" class:model={ head.kind !== 'board' } style="transform: rotate({ head.dir + 180 }deg)" aria-hidden="true">↑</span>{/if}<span class="avgtag" class:ob={ head.kind === 'board' }>{#if head.kind === 'board'}<Station />{:else}<i style={ head.color ? `border-top: 2px dashed ${head.color}` : '' }></i>{/if}{ head.tag }</span></span>
                <span class="bt"><b class:past={ cur !== null }>{ head.when }</b>{#if spread && head.kind !== 'board'}<small>{ fill(W.dashWithin, { v: spread }) }</small>{/if}</span>
            </span>
            <!-- which model (owner, 11 Dec: picked here, no chips under the chart) and how many days -->
            <span class="pick">
                <span class="mw">
                    <button class="sel" on:click={ () => (menu = menu === 'models' ? null : 'models') } aria-expanded={ menu === 'models' }>
                        {#if focus}<i class="sw" style="border-top-color: { MODEL_COLORS[chartLines.findIndex(l => l.name === focus) % MODEL_COLORS.length] }"></i>{ focus }{:else}{ fill(W.dashModels, { n: chartLines.length }) }{/if}<Chev down />
                    </button>
                    {#if menu === 'models'}
                        <span class="menu">
                            <button class:on={ !focus } on:click={ () => { focus = null; menu = null; } }>{ fill(W.dashModels, { n: chartLines.length }) }</button>
                            {#each chartLines as l, i (l.name)}
                                <button class:on={ focus === l.name } on:click={ () => { focus = l.name; menu = null; } }><i class="sw" style="border-top-color: { MODEL_COLORS[i % MODEL_COLORS.length] }"></i>{ l.name }</button>
                            {/each}
                        </span>
                    {/if}
                </span>
                <span class="mw">
                    <button class="sel" on:click={ () => (menu = menu === 'days' ? null : 'days') } aria-expanded={ menu === 'days' }>{ fill(W.dashDaysPick, { n: span }) }<Chev down /></button>
                    {#if menu === 'days'}
                        <span class="menu">
                            {#each SPANS as d (d)}<button class:on={ span === d } on:click={ () => { span = d; menu = null; } }>{ fill(W.dashDaysPick, { n: d }) }</button>{/each}
                        </span>
                    {/if}
                </span>
            </span>
            {#if chart && chartLines.length}
                <ModelChart { W } ts={ chart.ts } models={ chartLines } label={ condLabel(open) } unit={ condUnit(open) } digits={ open === 'waves' ? 1 : 0 }
                    lat={ here.lat } lon={ here.lon } { now } arrows={ open !== 'waves' } { focus }
                    on:cursor={ e => (cur = e.detail) } measured={ measuredLine } measuredLabel={ W.dashMeasured }
                    tone={ CHART_TONE } cellColor={ v => windColor(v / toWind(1, speedUnit(S.wind))) } />
            {:else}
                <small class="sub">{ chartLoading ? '…' : W.dashForecastNone }</small>
            {/if}
        </div>
    {:else}
        <div class="grid3">
            {#each CONDS as c (c)}
                <button class="tile" on:click={ () => toggle(c) }>
                    <span class="tl1">{ condLabel(c) }<Chev /></span>
                    <span class="tv"><b>{ condNow(c) }</b><small>{ condUnit(c) }</small></span>
                    {#if board}<small class="src" class:ob={ measuredNow(c) !== null }>{#if measuredNow(c) !== null}<Station />{ W.dashOnBoard }{:else}{ W.dashForecast }{/if}</small>{/if}
                </button>
            {/each}
        </div>
    {/if}

    <!-- on the boat: what its own instruments measured (the test plugin's data; owner, 8 Dec). Opened (owner's pick A,
         14 Dec): the last 24 hours averaged over an hour, so a single puff never spikes it, the gusts as a thin dotted line;
         drag (or hover) along it and the big number, arrow and time follow; let go and it's back to now -->
    {#if board && open === 'board'}
        <div class="more">
            <span class="ch"><small class="obh"><Station /><i class="pulse"></i><b class="livew">{ W.dashLive }</b> · { boardAgo }</small><button class="x" on:click={ () => { open = null; pick = null; } } aria-label={ W.dashClose }><Chev on /></button></span>
            <span class="big">
                <span class="bv"><b>{ shownWind !== null ? Math.round(toWind(shownWind, speedUnit(S.wind))) : '–' }</b><small>{ windLabel(speedUnit(S.wind)) }</small>{#if shownDir !== null}<span class="arrow" style="transform: rotate({ shownDir + 180 }deg)" aria-hidden="true">↑</span><small>{ dirName(shownDir) }</small>{/if}</span>
                <span class="when"><strong>{ pick ? hhmm(pick.t, here.lon) : W.dashNow }</strong><small>{ pick ? W.dashAround : fill(W.dashLastAt, { time: hhmm(board.t, here.lon) }) }</small></span>
            </span>
            {#if shownGust !== null}<small class="gl">{ W.dashGustsUpTo } <b>{ Math.round(toWind(shownGust, speedUnit(S.wind))) } { windLabel(speedUnit(S.wind)) }</b></small>{/if}
            {#if bw}
                <!-- svelte-ignore a11y-no-static-element-interactions -->
                <span class="bwc" bind:this={ bwEl } on:pointerdown={ bwDown } on:pointermove={ bwMove } on:pointerleave={ () => (pick = null) } on:pointerup={ e => { if (e.pointerType !== 'mouse') {pick = null;} } } role="img" aria-label={ W.dashBoatWind }>
                    <svg viewBox="0 0 300 96" preserveAspectRatio="none">
                        {#each bw.grid as g}<line x1="0" x2="300" y1={ g } y2={ g } stroke="var(--rt-uLine, #4d4d4d)" stroke-width="1" vector-effect="non-scaling-stroke" />{/each}
                        {#each bw.areas as a}<path d={ a } fill="var(--rt-onBoardSoft, rgba(98, 182, 240, 0.18))" />{/each}
                        {#each bw.gusts as g}<path d={ g } stroke="var(--rt-onBoard, #62b6f0)" stroke-opacity="0.6" stroke-width="1.2" stroke-dasharray="1.5 3" fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke" />{/each}
                        {#each bw.lines as l}<path d={ l } stroke="var(--rt-onBoard, #62b6f0)" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" />{/each}
                    </svg>
                    <small class="bwtop" style="top: { (bw.topY / 96) * 100 }%">{ bw.top - 5 } { windLabel(speedUnit(S.wind)) }</small>
                    {#if pick}
                        <i class="bwcur" style="left: { bw.x(pick.t) / 3 }%"></i>
                        <i class="bwdot" style="left: { bw.x(pick.t) / 3 }%; top: { (bw.y(pick.tws) / 96) * 100 }%"></i>
                    {/if}
                </span>
                <span class="bwx">{#each bw.ticks as k}<small style="left: { k.at }%">{ hhmm(k.t, here.lon) }</small>{/each}<small class="nw">{ W.dashNow }</small></span>
            {/if}
            <span class="rows">
                {#if board.on?.stw !== null && board.on?.stw !== undefined}<span><span>{ W.dashStw }</span><b>{ fmtSpeed(board.on.stw, S.wind) } { windLabel(speedUnit(S.wind)) }</b></span>{/if}
                {#if board.sog !== null}<span><span>{ W.dashSog }</span><b>{ fmtSpeed(board.sog, S.wind) } { windLabel(speedUnit(S.wind)) }</b></span>{/if}
                {#if board.on?.hdg !== null && board.on?.hdg !== undefined}<span><span>{ W.dashHeading }</span><b>{ dirName(board.on.hdg) } { Math.round(board.on.hdg) }°</b></span>{/if}
                {#if board.on?.sea !== null && board.on?.sea !== undefined}<span><span>{ W.dashSea }</span><b>{ fmtTemp(board.on.sea, S.temp) }</b></span>{/if}
            </span>
        </div>
    {:else if board}
        <button class="obc" on:click={ () => toggle('board') }>
            <span class="tl1"><Station /><i class="pulse"></i><b class="livew">{ W.dashLive }</b><Chev /></span>
            <span class="three">
                <span><small>{ W.dashWindFrom }</small><b>{#if board.on?.twd !== null && board.on?.twd !== undefined}<span class="arrow sm" style="transform: rotate({ board.on.twd + 180 }deg)" aria-hidden="true">↑</span>{ dirName(board.on.twd) }{:else}–{/if}</b></span>
                <span><small>{ W.dashSea }</small><b>{ board.on?.sea !== null && board.on?.sea !== undefined ? fmtTemp(board.on.sea, S.temp) : '–' }</b></span>
                <span><small>{ W.dashBoatSpeed }</small><b>{ board.sog !== null ? fmtSpeed(board.sog, S.wind) : '–' } <small>{ windLabel(speedUnit(S.wind)) }</small></b></span>
            </span>
        </button>
    {/if}

</div>

<!-- the athlete's own days (owner, 8 Dec: the boat first, then Koen's data, a little apart; his own device will sync once
     he's back on the boat, at the end of the day): the last 7 days, today, time on the kite -->
<span class="sect"><span>{ race.athlete.short }</span>{#if today && today.km > 0}<em class="upd">{ fill(W.dashUpdated, { time: hhmm(today.last, today.end.lon) }) }</em>{/if}</span>
<div class="dash">
    {#if soon}
        <!-- before the start: the athlete's own tiles, "Soon" until his first day -->
        <span class="weekc soon"><span class="tl1">{ W.dashWeek }</span><b class="sn">{ W.dashSoon }</b></span>
        <div class="grid2">
            <span class="tile soon"><span class="tl1">{ W.dashToday }</span><b class="sn">{ W.dashSoon }</b></span>
            <span class="tile soon"><span class="tl1">{ W.dashKite }</span><b class="sn">{ W.dashSoon }</b></span>
        </div>
    {/if}
    <!-- the last 7 days: a circle a day, bigger the further he got; the best day orange, today white -->
    {#if soon}
        <!-- (nothing more before the start) -->
    {:else if open === 'week'}
        <div class="more">
            <span class="ch"><small>{ W.dashWeek }</small><button class="x" on:click={ () => (open = null) } aria-label={ W.dashClose }><Chev on /></button></span>
            <span class="week big7">
                {#each week as d (d.n)}
                    <span class="wd"><small class:today={ d.today }>{ fmtDist(d.km, S.dist) }</small><span class="slot" style="height: 30px"><i style="width: { d.big }px; height: { d.big }px; background: { d.color }"></i></span><small class:today={ d.today }>{ d.label }</small><small class="h">{ dur(d.moving) }</small></span>
                {/each}
            </span>
            <span class="three line">
                <span><small>{ W.dashAverage }</small><b>{ avgKm ? fmtDist(avgKm, S.dist) : '–' } <small>{ distLabel(S.dist) }</small></b></span>
                <span><small>{ W.dashBest }</small><b>{ best ? fmtDist(best.km, S.dist) : '–' } <small>{ best ? weekday(best.last, best.end.lon) : '' }</small></b></span>
                <span><small>{ W.dashCalmest }</small><b>{ calm ? fmtDist(calm.km, S.dist) : '–' } <small>{ calm ? weekday(calm.last, calm.end.lon) : '' }</small></b></span>
            </span>
        </div>
    {:else}
        <button class="weekc" on:click={ () => toggle('week') }>
            <span class="tl1">{ W.dashWeek }<Chev /></span>
            <span class="week">
                {#each week as d (d.n)}
                    <span class="wd"><small class:today={ d.today }>{ fmtDist(d.km, S.dist) }</small><span class="slot" style="height: 18px"><i style="width: { d.small }px; height: { d.small }px; background: { d.color }"></i></span><small class:today={ d.today }>{ d.label }</small></span>
                {/each}
            </span>
        </button>
    {/if}

    <!-- today and time on the kite -->
    {#if open === 'today' && today}
        <div class="more">
            <span class="ch"><small>{ fill(W.dashTodayN, { n: today.n }) }</small><button class="x" on:click={ () => (open = null) } aria-label={ W.dashClose }><Chev on /></button></span>
            <span class="big"><span class="bv"><b>{ fmtDist(today.km, S.dist) }</b><small>{ distLabel(S.dist) }</small></span>{#if vsAvg}<span class="good" class:low={ below }>{ vsAvg }</span>{/if}</span>
            <small class="lbl">{ W.dashHours }</small>
            <span class="hours">
                {#each todayHours as h (h.h)}<span class="hb"><small>{ fmtDist(h.km, S.dist) }</small><i style="height: { h.px }px" class:last={ h.last }></i><small>{ String(h.h).padStart(2, '0') }</small></span>{/each}
            </span>
            <span class="rows">
                {#if today.stretches[0]}<span><span>{ W.dashStarted }</span><b>{ hhmm(today.stretches[0].from, today.end.lon) }</b></span>{/if}
                <span><span>{ W.dashTop }</span><b>{ fmtSpeed(today.top, S.wind) } { windLabel(speedUnit(S.wind)) }</b></span>
                <span><span>{ W.dashAvgSpeed }</span><b>{ today.moving ? fmtSpeed((today.km * 1000) / (today.moving / 1000), S.wind) : '–' } { windLabel(speedUnit(S.wind)) }</b></span>
                {#if st.course !== null}<span><span>{ W.dashCourse }</span><b>{ dirName(st.course) } { Math.round(st.course) }°</b></span>{/if}
            </span>
        </div>
    {:else if open === 'kite' && today}
        <div class="more">
            <span class="ch"><small>{ W.dashKite }</small><button class="x" on:click={ () => (open = null) } aria-label={ W.dashClose }><Chev on /></button></span>
            <span class="big"><span class="bv"><b>{ dur(today.moving) }</b></span><span class="warm">{ sunsetText }</span></span>
            <small class="lbl">{ W.dashDaylight }</small>
            {#if light}
                <span class="dl">
                    <span class="dl-base"></span>
                    {#each light.parts as p, i (i)}<span class="dl-on" style="left: { p.x }%; width: { p.w }%"></span>{/each}
                    {#if light.now !== null}<span class="dl-now" style="left: { light.now }%"></span><small class="dl-nowl" style="left: { light.now }%">{ W.dashNow }</small>{/if}
                    <small class="dl-a">{ fill(W.dashSunrise, { time: hhmm(light.rise, today.end.lon) }) }</small>
                    <small class="dl-b">{ fill(W.dashSunsetAt, { time: hhmm(light.set, today.end.lon) }) }</small>
                </span>
            {/if}
            <span class="rows">
                {#each today.stretches as s, i (s.from)}
                    {#if i > 0}<span><span>{ W.dashBreak }</span><b>{ dur(s.from - today.stretches[i - 1].to) }</b></span>{/if}
                    <span><span>{ W.dashStretch }</span><b>{ hhmm(s.from, today.end.lon) } – { s.to >= today.last && st.age !== null && st.age < 30 * 60e3 ? W.dashNow : hhmm(s.to, today.end.lon) }</b></span>
                {/each}
            </span>
        </div>
    {/if}
    {#if today && !soon}
        <div class="grid2" class:one={ open === 'today' || open === 'kite' }>
            {#if open !== 'today'}
                <button class="tile" on:click={ () => toggle('today') }>
                    <span class="tl1">{ W.dashToday }<Chev /></span>
                    <span class="tv"><b>{ fmtDist(today.km, S.dist) }</b><small>{ distLabel(S.dist) }</small></span>
                    {#if vsAvg}<small class="good-t" class:low={ below }>{ vsAvg }</small>{/if}
                </button>
            {/if}
            {#if open !== 'kite'}
                <button class="tile" on:click={ () => toggle('kite') }>
                    <span class="tl1">{ W.dashKite }<Chev /></span>
                    <span class="tv"><b>{ dur(today.moving) }</b></span>
                    <small class="warm-t">{ sunsetText }</small>
                </button>
            {/if}
        </div>
    {/if}
</div>

<script lang="ts">
    import { createEventDispatcher } from 'svelte';
    import { fill } from '../lib/copy';
    import { crossingDays, averageDayKm, sunTime, whenName } from '../lib/days';
    import { sunTimes } from '../lib/sun';
    import { modelsAt } from '../lib/forecast';
    import { dirName, fmtPosition } from '../lib/geo';
    import { fmtDist, distLabel, fmtSpeed, fmtTemp, windLabel, speedUnit, toWind } from '../lib/units';
    import ModelChart, { MODEL_COLORS } from './ModelChart.svelte';
    import Station from './Station.svelte';
    import { CHART_TONE, windColor } from '../lib/theme';
    import Chev from './Chev.svelte';
    import type { RaceInfo, TrackPoint, Hour, Settings } from '../lib/types';
    import type { RaceState } from '../lib/race';
    import type { Models, ModelLine } from '../lib/forecast';

    export let race: RaceInfo;
    export let st: RaceState;
    /** the race's positions (from the start) */
    export let points: TrackPoint[] = [];
    export let S: Settings;
    export let W: Record<string, string>;
    export let windNow: Hour | null = null;
    export let here: { lat: number; lon: number };
    export let now = Date.now();
    // before the start: the boat's own data where there is some, "Soon" for what only the crossing brings
    $: soon = st.phase === 'before';

    type Open = null | 'route' | 'wind' | 'gust' | 'waves' | 'week' | 'today' | 'kite' | 'board';
    const CONDS: ('wind' | 'gust' | 'waves')[] = ['wind', 'gust', 'waves'];
    const dispatch = createEventDispatcher<{ pick: { p: TrackPoint; label: string } | null }>();
    let open: Open = null;
    function toggle(k: Exclude<Open, null>) {
        open = open === k ? null : k;
        cur = null;
        if (open !== 'route' && scrub < days.length) {setScrub(days.length);}
    }

    /* ---------- days ---------- */
    $: days = crossingDays(points, race.start.time, now);
    $: today = days[days.length - 1] ?? null;
    $: avgKm = averageDayKm(days);
    $: cum = days.reduce<number[]>((a, d) => [...a, (a[a.length - 1] ?? 0) + d.km], []);
    $: total = st.sailed + (st.toFinish ?? 0);
    $: progress = total > 0 ? Math.min(1, st.sailed / total) : 0;
    const dayPos = (n: number): number => (total > 0 ? Math.min(progress, (cum[n - 1] ?? 0) / total) : 0);
    $: halfway = (() => {
        const left = total / 2 - st.sailed;
        if (left <= 0) {return W.dashPassed;}
        return avgKm ? fill(W.dashInDays, { n: Math.max(1, Math.ceil(left / avgKm)) }) : '–';
    })();
    $: arrival = avgKm && st.toFinish ? fill(W.dashInDays, { n: Math.max(1, Math.ceil(st.toFinish / avgKm)) }) : '–';
    $: below = !!today && !!avgKm && today.km < avgKm;
    $: vsAvg = today && avgKm && days.length > 1 ? (() => {
        const d = today.km - avgKm;
        return fill(W.dashVsAvg, { sign: d >= 0 ? '+' : '−', n: fmtDist(Math.abs(d), S.dist), unit: distLabel(S.dist) });
    })() : '';

    // the timeline: which day is picked (the last = today); the map shows where that day ended
    let scrub = 0;
    $: if (scrub === 0 || scrub > days.length) {scrub = days.length;}
    $: sel = days[scrub - 1] ?? null;
    function setScrub(n: number) {
        scrub = Math.max(1, Math.min(days.length, n));
        const d = days[scrub - 1];
        dispatch('pick', d && scrub < days.length ? { p: d.end, label: fill(W.dashDayN, { n: d.n }) } : null);
    }

    // the last 7 days: circles sized from the calmest to the best day
    $: last7 = days.slice(-7);
    $: kms = last7.map(d => d.km);
    // best and calmest: whole days only (today isn't over), days with no positions left out
    $: past7 = last7.slice(0, -1).filter(d => d.km > 0);
    $: best = past7.length ? past7.reduce((a, d) => (d.km > a.km ? d : a)) : null;
    $: calm = past7.length > 1 ? past7.reduce((a, d) => (d.km < a.km ? d : a)) : null;
    $: week = last7.map((d, i) => {
        const lo = Math.min(...kms);
        const hi = Math.max(...kms);
        const f = hi > lo ? (d.km - lo) / (hi - lo) : 0.8;
        const isToday = i === last7.length - 1;
        return {
            n: d.n, km: d.km, moving: d.moving, today: isToday,
            label: isToday ? W.dashToday : weekday(d.last, d.end.lon),
            small: Math.round(6 + f * 12), big: Math.round(10 + f * 20),
            color: d === best && !isToday ? 'var(--rt-highlight, #d49500)' : isToday ? 'var(--rt-uText, #f8f8f8)' : 'var(--rt-uOutline, #5a5a5a)',
        };
    });

    // today hour by hour (sun time where he is), from the first hour he moved to the last
    $: todayHours = (() => {
        if (!today) {return [];}
        const hs = today.hours.map((km, h) => ({ h, km })).filter(x => x.km > 0.05);
        if (!hs.length) {return [];}
        const a = hs[0].h;
        const b = hs[hs.length - 1].h;
        const max = Math.max(...hs.map(x => x.km));
        return today.hours.slice(a, b + 1).map((km, i) => ({ h: a + i, km, px: Math.max(2, Math.round((km / max) * 46)), last: a + i === b }));
    })();

    // daylight today and the stretches on the kite, as parts of sunrise → sunset
    $: light = today ? (() => {
        const s = sunTimes(today.end.lat, today.end.lon, today.last);
        if (!s) {return null;}
        const dayLen = s.set - s.rise;
        const pct = (t: number) => Math.max(0, Math.min(100, ((t - s.rise) / dayLen) * 100));
        return {
            rise: s.rise, set: s.set,
            parts: today.stretches.map(x => ({ x: pct(x.from), w: Math.max(0.5, pct(x.to) - pct(x.from)) })),
            now: now >= s.rise && now <= s.set ? pct(now) : null,
        };
    })() : null;
    $: sunsetText = (() => {
        const s = sunTimes(here.lat, here.lon, now);
        if (!s) {return '';}
        return now < s.set ? fill(W.dashSunset, { time: dur(s.set - now) }) : W.dashDark;
    })();

    /* ---------- conditions and the models' forecast ---------- */
    const condLabel = (c: string): string => (c === 'wind' ? W.dashWind : c === 'gust' ? W.dashGusts : W.dashWaves);
    const condUnit = (c: string | null): string => (c === 'waves' ? (S.height === 'ft' ? 'ft' : 'm') : windLabel(speedUnit(S.wind)));
    const height = (m: number): number => (S.height === 'ft' ? m * 3.28084 : m);
    // reactive, so the tiles follow new readings, the forecast and the units
    $: condNow = (c: string): string => {
        void S; void windNow;
        const v = measuredNow(c) ?? (c === 'wind' ? windNow?.wind : c === 'gust' ? windNow?.gust : windNow?.waves);
        if (v === null || v === undefined) {return '–';}
        return c === 'waves' ? height(v).toFixed(1) : String(Math.round(toWind(v, speedUnit(S.wind))));
    };
    let span: 5 | 10 = 5;
    /** the chart's pointer: the row (i) and the reading (m) under it; null: now */
    let cur: { i: number | null; m: { t: number; v: number; d: number | null } | null } | null = null;
    /** the model picked by its chip in the chart (null: what the boat measured) */
    let focus: string | null = null;
    /** the open menu over the chart */
    let menu: null | 'models' | 'days' = null;
    const SPANS: (5 | 10)[] = [5, 10];
    let models: Models | null = null;
    let chartLoading = false;
    let modelsKey = '';
    $: if ((open === 'wind' || open === 'gust' || open === 'waves') && here) {loadModels(here.lat, here.lon, span);}
    async function loadModels(lat: number, lon: number, d: number) {
        const key = `${lat.toFixed(2)},${lon.toFixed(2)},${d},${Math.floor(Date.now() / 1200e3)}`;
        if (key === modelsKey) {return;}
        modelsKey = key;
        chartLoading = true;
        // from the day before (what the models said while the boat measured), to d days ahead
        const m = await modelsAt(lat, lon, Date.now() - 24 * 3600e3, (d + 1) * 24, 3);
        if (modelsKey !== key) {return;}
        models = m;
        chartLoading = false;
    }
    $: chart = models;
    $: chartLines = !chart || !open ? [] : (open === 'waves' ? chart.waves : open === 'gust' ? chart.gust : chart.wind).map((l: ModelLine) => ({
        ...l, values: l.values.map(v => (v === null ? null : open === 'waves' ? height(v) : toWind(v, speedUnit(S.wind)))),
    }));
    $: avgAt = (i: number): number | null => {
        const v = chartLines.map(l => l.values[i]).filter((x): x is number => x !== null);
        return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
    };
    /** the chart's row nearest now */
    $: nowRow = chart ? chart.ts.reduce((b, t, i) => (Math.abs(t - now) < Math.abs(chart.ts[b] - now) ? i : b), 0) : 0;
    $: row = cur ? cur.i : nowRow;
    /**
     * The big number over the chart: what the boat measured (now, or under the pointer), else the picked model,
     * else the models' average; with its arrow where there is one.
     */
    $: head = (() => {
        const fmtV = (x: number | null): string => (x === null ? '–' : open === 'waves' ? x.toFixed(1) : String(Math.round(x)));
        const reading = cur ? cur.m : open !== 'waves' && !focus ? measuredLine[measuredLine.length - 1] ?? null : null;
        if (reading && !focus && (cur || (board && now - reading.t < 90 * 60e3))) {
            return { kind: 'board', value: fmtV(reading.v), dir: reading.d, tag: W.dashMeasured, when: cur ? when(reading.t) : W.dashNow, color: '' };
        }
        const pickedLine = focus ? chartLines.find(l => l.name === focus) : null;
        const i = row ?? nowRow;
        const at = cur && cur.m ? when(cur.m.t) : cur && cur.i !== null && chart ? when(chart.ts[cur.i]) : W.dashNow;
        if (pickedLine) {return { kind: 'model', value: fmtV(pickedLine.values[i] ?? null), dir: open === 'waves' ? null : pickedLine.dirs[i] ?? null, tag: pickedLine.name, when: at, color: MODEL_COLORS[chartLines.indexOf(pickedLine) % MODEL_COLORS.length] };}
        const v = chart ? avgAt(i) : null;
        return { kind: 'avg', value: v === null ? condNow(open ?? 'wind') : fmtV(v), dir: null, tag: W.dashAvgLine, when: at, color: '' };
    })();
    $: spread = (() => {
        const v = chartLines.map(l => l.values[row ?? nowRow]).filter((x): x is number => x !== null);
        if (v.length < 2) {return '';}
        const d = Math.max(...v) - Math.min(...v);
        return open === 'waves' ? `${d.toFixed(1)} ${condUnit(open)}` : `${Math.max(1, Math.round(d))} ${condUnit(open)}`;
    })();

    /* ---------- measured on the boat ---------- */
    // the newest position with readings from the boat's instruments, while it's fresh (under 90 minutes old)
    $: hasBoat = points.some(p => !!p.on);
    $: board = (() => {
        for (let i = points.length - 1; i >= 0; i--) {
            const p = points[i];
            if (p.on && (p.on.tws !== null || p.on.sea !== null)) {return now - p.t < 90 * 60e3 ? p : null;}
            if (now - p.t > 90 * 60e3) {return null;}
        }
        return null;
    })();
    $: boardAgo = board ? (now - board.t < 2 * 60e3 ? W.dashJustNow : fill(W.dashAgo, { time: dur(now - board.t) })) : '';
    /** the strongest gust in the last hour before the newest reading */
    $: gustHour = board ? (() => {
        const g = points.filter(p => p.t > board.t - 3600e3 && p.t <= board.t).map(p => p.on?.gust ?? p.on?.tws ?? null).filter((x): x is number => x !== null);
        return g.length ? Math.max(...g) : null;
    })() : null;
    /** wind and gusts measured now (m/s), or null: then the tile shows the forecast */
    $: measuredNow = (c: string): number | null => {
        if (!board?.on) {return null;}
        return c === 'wind' ? board.on.tws : c === 'gust' ? gustHour : null;
    };
    // the measured wind, half-hour averages (gusts: the strongest) for the last day, in the shown unit: red in the chart
    $: measuredLine = (() => {
        if (!board || (open !== 'wind' && open !== 'gust')) {return [];}
        const out: { t: number; v: number; d: number | null }[] = [];
        const from = now - 26 * 3600e3;
        const buckets = new Map<number, { v: number[]; d: number[] }>();
        for (const p of points) {
            if (p.t < from || !p.on) {continue;}
            const v = open === 'gust' ? p.on.gust ?? p.on.tws : p.on.tws;
            if (v === null) {continue;}
            const k = Math.floor(p.t / 1800e3);
            if (!buckets.has(k)) {buckets.set(k, { v: [], d: [] });}
            buckets.get(k)?.v.push(v);
            if (p.on.twd !== null) {buckets.get(k)?.d.push(p.on.twd);}
        }
        for (const [k, b] of [...buckets.entries()].sort((a, c) => a[0] - c[0])) {
            const v = open === 'gust' ? Math.max(...b.v) : b.v.reduce((a, c) => a + c, 0) / b.v.length;
            out.push({ t: k * 1800e3 + 900e3, v: toWind(v, speedUnit(S.wind)), d: b.d.length ? circMean(b.d) : null });
        }
        return out;
    })();
    function circMean(ds: number[]): number {
        const e = ds.reduce((a, d) => a + Math.sin((d * Math.PI) / 180), 0);
        const n = ds.reduce((a, d) => a + Math.cos((d * Math.PI) / 180), 0);
        return ((Math.atan2(e, n) * 180) / Math.PI + 360) % 360;
    }
    // the boat's wind, opened (owner's pick A, 14 Dec): the last 24 hours, every half hour the average of the hour around
    // it (a single puff never spikes it) and that hour's strongest gust; broken where the boat sent nothing for 90 minutes
    type BwRow = { t: number; tws: number; gust: number; twd: number | null };
    let pick: BwRow | null = null;
    let bwEl: HTMLElement | undefined;
    $: if (open !== 'board') {pick = null;}
    $: bw = board && open === 'board' ? (() => {
        const to = board.t;
        const from = to - 24 * 3600e3;
        const pts = points.filter(p => p.t > from - 1800e3 && p.t <= to && p.on && p.on.tws !== null);
        if (pts.length < 3) {return null;}
        const rows: BwRow[] = [];
        const stamps: number[] = [];
        // on whole and half hours of the boat's own (sun) time, so a picked time reads 16:00 or 16:30
        const off = sunTime(to, board.lon) - to;
        for (let t = Math.ceil((from + off) / 1800e3) * 1800e3 - off; t < to - 5 * 60e3; t += 1800e3) {stamps.push(t);}
        stamps.push(to);
        for (const t of stamps) {
            const near = pts.filter(p => Math.abs(p.t - t) <= 1800e3);
            if (!near.length) {continue;}
            const tws = near.reduce((a, p) => a + (p.on?.tws ?? 0), 0) / near.length;
            const gust = Math.max(tws, ...near.map(p => p.on?.gust ?? p.on?.tws ?? 0));
            const dirs = near.map(p => p.on?.twd ?? null).filter((v): v is number => v !== null);
            rows.push({ t, tws, gust, twd: dirs.length ? circMean(dirs) : null });
        }
        if (rows.length < 2) {return null;}
        const u = (v: number) => toWind(v, speedUnit(S.wind));
        const top = Math.max(10, Math.ceil(Math.max(...rows.map(r => u(r.gust))) / 5) * 5 + 5);
        const x = (t: number) => ((t - from) / (to - from)) * 300;
        const y = (v: number) => 92 - (u(v) / top) * 86;
        // pieces without a gap of over 90 minutes
        const parts: BwRow[][] = [];
        rows.forEach((r, i) => { if (!i || r.t - rows[i - 1].t > 90 * 60e3) {parts.push([]);} parts[parts.length - 1].push(r); });
        const ok = parts.filter(p => p.length > 1);
        const lines = ok.map(p => smooth(p.map(r => [x(r.t), y(r.tws)])));
        const gusts = ok.map(p => smooth(p.map(r => [x(r.t), y(r.gust)])));
        const areas = ok.map((p, i) => `${lines[i]} L${x(p[p.length - 1].t).toFixed(1)} 96 L${x(p[0].t).toFixed(1)} 96 Z`);
        const step = top > 30 ? 10 : 5;
        const grid: number[] = [];
        for (let v = step; v < top; v += step) {grid.push(92 - (v / top) * 86);}
        // time labels every 6 hours of the boat's time (00, 06, 12, 18), none too close to "now"
        const ticks: { t: number; at: number }[] = [];
        for (let t = Math.ceil((from + off) / (6 * 3600e3)) * 6 * 3600e3 - off; t < to - 2.5 * 3600e3; t += 6 * 3600e3) {ticks.push({ t, at: ((t - from) / (to - from)) * 100 });}
        return { rows, from, to, top, x, y, lines, gusts, areas, grid, ticks, topY: 92 - ((top - 5) / top) * 86 };
    })() : null;
    $: shownWind = pick ? pick.tws : board?.on?.tws ?? null;
    $: shownDir = pick ? pick.twd : board?.on?.twd ?? null;
    $: shownGust = pick ? pick.gust : gustHour;
    function bwAt(e: PointerEvent): void {
        if (!bw || !bwEl) {return;}
        const r = bwEl.getBoundingClientRect();
        const t = bw.from + Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (bw.to - bw.from);
        pick = bw.rows.reduce((b, r2) => (Math.abs(r2.t - t) < Math.abs(b.t - t) ? r2 : b), bw.rows[0]);
    }
    function bwDown(e: PointerEvent): void { bwEl?.setPointerCapture?.(e.pointerId); bwAt(e); }
    function bwMove(e: PointerEvent): void { if (e.pointerType === 'mouse' || e.buttons) {bwAt(e);} }
    /** a soft curve through the points (Catmull-Rom as Béziers) */
    function smooth(p: [number, number][]): string {
        let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
        for (let i = 0; i < p.length - 1; i++) {
            const a = p[i - 1] ?? p[i];
            const b = p[i];
            const c = p[i + 1];
            const e = p[i + 2] ?? c;
            d += ` C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`;
        }
        return d;
    }

    /* ---------- little helpers ---------- */
    function arc(f: number): string {
        const a = 2 * Math.PI * Math.min(0.999, f);
        const x = 56 + 50 * Math.sin(a);
        const y = 56 - 50 * Math.cos(a);
        return `M 56 6 A 50 50 0 ${f > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
    }
    function dur(ms: number): string {
        const m = Math.round(ms / 60e3);
        return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
    }
    /** a time where he is (sun time), e.g. 07:40 */
    const hhmm = (t: number, lon: number): string => new Date(sunTime(t, lon)).toISOString().slice(11, 16);
    const weekday = (t: number, lon: number): string => new Date(sunTime(t, lon)).toLocaleDateString(undefined, { weekday: 'short', timeZone: 'UTC' });
    const when = (t: number): string => whenName(sunTime(t, here.lon));
</script>

<style>
    /* quiet section names with a coloured status at the right (owner, 11 Dec, after Windy's internal tools) */
    /* before the start: "Soon" in the labels' grey where a number will be */
    .sn { font-size: 15px; font-weight: 500; color: var(--rt-uSub, #b0b0b0); }
    .tile .sn { display: block; margin-top: 6px; }
    .fact .sn { font-size: inherit; font-weight: 500; }
    .weekc.soon { align-items: flex-start; text-align: left; cursor: default; border-top: 0; gap: 6px; }
    .weekc.soon .sn { margin: 0; }
    .tile.soon, .route.soon { cursor: default; }
    .sect { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 4px 2px -2px; font-size: 11.5px; font-weight: 500;
        letter-spacing: .06em; color: var(--rt-uSub, #b0b0b0); }
    .sect em { font-style: normal; font-size: 11.5px; letter-spacing: 0; font-weight: 500; display: inline-flex; align-items: center; gap: 6px; }
    .sect em.ok { color: var(--rt-liveBg, #50b450); }
    .sect em.ok i { width: 6px; height: 6px; border-radius: 50%; background: currentColor; box-shadow: 0 0 0 3px rgba(80, 180, 80, .2); }
    .sect em.upd { color: var(--rt-highlightLight, #ffe3a1); }
    .dash + .sect { margin-top: 14px; }
    .dash > :first-child { border-top: 0; }
    .dash { border-radius: 14px; border: 1px solid var(--rt-uLine, #4d4d4d); background: linear-gradient(180deg, #444444, #363636); overflow: hidden; display: flex; flex-direction: column; }
    button { background: transparent; border: 0; margin: 0; color: inherit; font: inherit; text-align: left; cursor: pointer; padding: 0; }
    .route { display: flex; align-items: center; gap: 16px; padding: 14px; }
    .ring { position: relative; width: 112px; height: 112px; flex: none; }
    .ring svg { position: absolute; inset: 0; }
    .ring-in { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; }
    .ring-in b { font-size: 26px; font-weight: 300; line-height: 1.1; }
    .ring-in small { font-size: 11.5px; color: var(--rt-uSub, #b0b0b0); }
    .facts { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 9px; }
    .fh { display: flex; align-items: center; justify-content: flex-end; margin-bottom: -6px; gap: 6px; font-size: 14px; font-weight: 500; }
    .fact { display: flex; justify-content: space-between; gap: 8px; font-size: 12.5px; }
    .fact > span, .rows > span > span { color: var(--rt-uSub, #b0b0b0); }
    .fact b { font-weight: 500; text-align: right; }
    .more { border-top: 1px solid var(--rt-uLine, #4d4d4d); padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 10px; }
    .route + .more { border-top: 0; padding-top: 0; }
    .ch { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .ch > small, .lbl { font-size: 12px; color: var(--rt-uSub, #b0b0b0); }
    .lbl { font-size: 12.5px; font-weight: 500; color: var(--rt-uText, #f8f8f8); }
    .x { width: 26px; height: 26px; border-radius: 8px; background: var(--rt-uLine, #4d4d4d); display: flex; align-items: center; justify-content: center; flex: none; }
    .big { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; }
    .bv { display: flex; align-items: baseline; gap: 6px; }
    .bv b { font-size: 52px; font-weight: 300; letter-spacing: -0.03em; line-height: 1; }
    .bv small { font-size: 14px; color: var(--rt-uSub, #b0b0b0); }
    .avgtag { align-self: center; display: inline-flex; align-items: center; gap: 5px; height: 20px; padding: 0 7px; border-radius: 10px; border: 1px solid var(--rt-uOutline, #5a5a5a); font-size: 10.5px; font-weight: 500; }
    .avgtag i { width: 12px; border-top: 2.4px solid var(--rt-uText, #f8f8f8); }
    .bt { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; padding-bottom: 4px; font-size: 12.5px; }
    .bt b { font-weight: 600; white-space: nowrap; }
    .bt b.past { color: var(--rt-highlightLight, #ffe3a1); }
    .bt small, .sub { font-size: 12px; color: var(--rt-uSub, #b0b0b0); }
    .good { padding: 4px 9px; border-radius: 8px; background: rgba(80, 180, 80, .16); color: #b9f0b9; font-size: 12px; font-weight: 500; margin-bottom: 6px; }
    .warm { padding: 4px 9px; border-radius: 8px; background: rgba(255, 227, 161, .14); color: var(--rt-highlightLight, #ffe3a1); font-size: 12px; font-weight: 500; margin-bottom: 6px; }
    .good-t { font-size: 11px; font-weight: 500; color: #50b450; }
    .good.low { background: rgba(255, 255, 255, .08); color: var(--rt-uSub, #b0b0b0); }
    .good-t.low { color: var(--rt-uSub, #b0b0b0); }
    .warm-t { font-size: 11px; font-weight: 500; color: var(--rt-highlightLight, #ffe3a1); }
    .tabs { display: flex; gap: 6px; }
    .tab { height: 26px; padding: 0 11px; border-radius: 13px; border: 1px solid var(--rt-uOutline, #5a5a5a); font-size: 12px; font-weight: 500; }
    .tab.on { border-color: var(--rt-highlight, #d49500); background: var(--rt-highlight, #d49500); color: #fff; }
    .pick { display: flex; gap: 8px; }
    .mw { position: relative; }
    .sw { display: inline-block; width: 14px; height: 0; border-top: 2px dashed; margin-right: 2px; }
    .menu { position: absolute; left: 0; top: 32px; z-index: 5; min-width: 140px; padding: 4px; border-radius: 8px; background: var(--rt-uGround, #2e2e2e);
        box-shadow: 0 6px 18px rgba(0, 0, 0, .4); display: flex; flex-direction: column; }
    .menu button { display: flex; align-items: center; gap: 8px; height: 30px; padding: 0 10px; border-radius: 6px; font-size: 12px; text-align: left; color: var(--rt-uSub, #b0b0b0); }
    .menu button:hover { background: rgba(255, 255, 255, .06); }
    .menu button.on { color: var(--rt-uText, #f8f8f8); background: rgba(255, 255, 255, .08); }
    .sel { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; border-radius: 8px; background: var(--rt-uGround, #2e2e2e); font-size: 12px; }
    .grid3, .grid2 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border-top: 1px solid var(--rt-uLine, #4d4d4d); }
    .grid2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .grid2.one { grid-template-columns: 1fr; }
    .tile { padding: 12px 12px 12px 14px; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
    .tile + .tile { border-left: 1px solid var(--rt-uLine, #4d4d4d); }
    .tl1 { display: flex; align-items: center; gap: 4px; font-size: 12px; color: var(--rt-uSub, #b0b0b0); }
    .src { display: inline-flex; align-items: center; gap: 5px; font-size: 10.5px; color: var(--rt-uSub, #b0b0b0); }
    .src.ob { color: var(--rt-onBoardText, #62b6f0); }
    .obc { border-top: 1px solid var(--rt-uLine, #4d4d4d); padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
    .obc .tl1 small { font-size: 12px; }
    .obc .three b { font-size: 18px; display: inline-flex; align-items: baseline; gap: 4px; white-space: nowrap; }
    .obh { display: inline-flex; align-items: center; gap: 4px; }
    .arrow { display: inline-block; align-self: center; font-size: 22px; line-height: 1; color: var(--rt-onBoardIcon, #62b6f0); margin-left: 8px; }
    .arrow.hd { font-size: 26px; margin: 0 2px 0 4px; }
    .arrow.model { color: var(--rt-uText, #f8f8f8); }
    .arrow.sm { font-size: 15px; margin: 0 2px 0 0; }
    .avgtag.ob { border-color: var(--rt-onBoardButton, #2b8fd6); background: var(--rt-onBoardButton, #2b8fd6); color: #fff; }
    .avgtag.ob :global(.rt-station) { color: #fff; }
    .avgtag.ob i { border-top-color: var(--rt-onBoardLight, #62b6f0); }
    /* the boat's wind, opened (owner's pick A, 14 Dec) */
    .when { display: flex; flex-direction: column; align-items: flex-end; text-align: right; line-height: 1.3; padding-bottom: 4px; }
    .when strong { font-size: 13px; font-weight: 500; }
    .when small { font-size: 11.5px; color: var(--rt-uSub, #b0b0b0); }
    .gl { display: block; font-size: 12.5px; color: var(--rt-uSub, #b0b0b0); margin: 4px 0 8px; }
    .gl b { color: var(--rt-uText, #f8f8f8); font-weight: 500; }
    .bwc { position: relative; display: block; height: 96px; touch-action: pan-y; cursor: ew-resize; user-select: none; }
    .bwc svg { width: 100%; height: 100%; display: block; }
    .bwtop { position: absolute; left: 4px; transform: translateY(-110%); font-size: 10px; color: var(--rt-uSub, #b0b0b0); pointer-events: none; }
    .bwcur { position: absolute; top: 0; bottom: 0; width: 1px; margin-left: -0.5px; background: rgba(229, 229, 229, .6); pointer-events: none; }
    .bwdot { position: absolute; width: 8px; height: 8px; margin: -6px 0 0 -6px; border-radius: 50%; background: var(--rt-onBoard, #62b6f0); border: 2px solid var(--rt-uCard, #3c3c3c); pointer-events: none; }
    .bwx { position: relative; display: block; height: 15px; margin-top: 3px; }
    .bwx small { position: absolute; top: 0; transform: translateX(-50%); font-size: 10.5px; color: var(--rt-uSub, #b0b0b0); white-space: nowrap; }
    .bwx small.nw { left: auto; right: 0; transform: none; }
    /* "Live" in green with a soft pulse (owner, 14 Dec: so it looks alive) */
    .livew { color: var(--rt-liveBg, #50b450); font-weight: 600; }
    .pulse { position: relative; display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: var(--rt-liveBg, #50b450); margin: 0 2px 0 3px; flex: none; }
    .pulse::after { content: ''; position: absolute; inset: 0; border-radius: 50%; background: rgba(80, 180, 80, .45); animation: rt-pulse 2s ease-out infinite; }
    @keyframes rt-pulse { from { transform: scale(1); opacity: 1; } to { transform: scale(3); opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .pulse::after { animation: none; } }
    .tv { display: flex; align-items: baseline; gap: 4px; }
    .tv b { font-size: 28px; font-weight: 300; letter-spacing: -0.02em; line-height: 1.15; }
    .tv small { font-size: 12px; color: var(--rt-uSub, #b0b0b0); }
    .weekc { border-top: 1px solid var(--rt-uLine, #4d4d4d); padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
    .week { display: flex; align-items: flex-end; gap: 8px; width: 100%; }
    .wd { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 0; }
    .wd small { font-size: 10.5px; color: var(--rt-uSub, #b0b0b0); white-space: nowrap; }
    .wd small.today { color: var(--rt-uText, #f8f8f8); font-weight: 500; }
    .wd small.h { font-size: 10px; }
    .slot { display: flex; align-items: center; justify-content: center; width: 100%; }
    .slot i { display: block; border-radius: 50%; flex: none; }
    .three { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
    .three.line { padding-top: 10px; border-top: 1px solid var(--rt-uLine, #4d4d4d); }
    .three > span { display: flex; flex-direction: column; gap: 2px; }
    .three small { font-size: 11.5px; color: var(--rt-uSub, #b0b0b0); }
    .three b { font-size: 20px; font-weight: 300; }
    .three b small { font-size: 11px; }
    .rows { display: flex; flex-direction: column; }
    .rows > span { display: flex; justify-content: space-between; gap: 8px; padding: 8px 0; border-top: 1px solid var(--rt-uLine, #4d4d4d); font-size: 13px; }
    .rows b { font-weight: 500; text-align: right; }
    .hours { display: flex; align-items: flex-end; gap: 5px; height: 76px; }
    .hb { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px; min-width: 0; }
    .hb small { font-size: 10px; color: var(--rt-uSub, #b0b0b0); white-space: nowrap; }
    .hb i { display: block; width: 100%; border-radius: 3px; background: var(--rt-uOutline, #5a5a5a); }
    .hb i.last { background: var(--rt-uText, #f8f8f8); }
    .dl { position: relative; height: 40px; }
    .dl-base { position: absolute; left: 0; right: 0; top: 8px; height: 12px; border-radius: 6px; background: var(--rt-uLine, #4d4d4d); }
    .dl-on { position: absolute; top: 8px; height: 12px; border-radius: 6px; background: var(--rt-highlight, #d49500); }
    .dl-now { position: absolute; top: 2px; width: 2px; height: 24px; margin-left: -1px; background: var(--rt-uText, #f8f8f8); }
    .dl-nowl { position: absolute; top: 26px; transform: translateX(-50%); font-size: 10.5px; font-weight: 600; }
    .dl-a, .dl-b { position: absolute; top: 26px; font-size: 10.5px; color: var(--rt-uSub, #b0b0b0); }
    .dl-a { left: 0; }
    .dl-b { right: 0; }
    .tl { position: relative; height: 68px; }
    .tl-a, .tl-b { position: absolute; top: 0; font-size: 11px; color: var(--rt-uSub, #b0b0b0); }
    .tl-a { left: 0; }
    .tl-b { right: 0; }
    .tl-base, .tl-done, .tl-dim { position: absolute; top: 29px; height: 3px; border-radius: 2px; }
    .tl-base { left: 0; right: 0; background: var(--rt-uLine, #4d4d4d); }
    .tl-done { left: 0; background: var(--rt-uText, #f8f8f8); }
    .tl-dim { background: var(--rt-uQuiet, #7a7a7a); }
    .tl-handle { position: absolute; top: 22px; width: 18px; height: 18px; margin-left: -9px; border-radius: 50%; background: var(--rt-uText, #f8f8f8); border: 3px solid var(--rt-highlight, #d49500); box-sizing: border-box; pointer-events: none; box-shadow: 0 1px 4px rgba(0, 0, 0, .4); }
    .tl-now { position: absolute; top: 44px; transform: translateX(-50%); font-size: 10.5px; font-weight: 500; }
    .tl-now.past { color: var(--rt-highlightLight, #ffe3a1); font-weight: 600; }
    .tl input { position: absolute; left: -8px; top: 18px; height: 26px; margin: 0; opacity: 0; cursor: grab; }
    .sd { display: flex; flex-direction: column; gap: 6px; border-radius: 10px; }
    .sd.past { background: rgba(0, 0, 0, .22); padding: 10px 12px; }
    .sd-h { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 14px; }
    .sd-h b { font-weight: 500; }
    .sd.past .sd-h b, .sd.past .three b { color: #a8a8a8; }
    .pill { height: 24px; padding: 0 10px; border-radius: 12px; border: 1px solid var(--rt-uOutline, #5a5a5a); font-size: 11.5px; font-weight: 500; white-space: nowrap; }
    @media (max-width: 379px) {
        .route { gap: 12px; padding: 12px; }
        .ring { width: 92px; height: 92px; }
        .ring svg { width: 92px; height: 92px; }
        .ring-in b { font-size: 22px; }
        .bv b { font-size: 44px; }
        .tab { padding: 0 8px; }
    }
</style>
