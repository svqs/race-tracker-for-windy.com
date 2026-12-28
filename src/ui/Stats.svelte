<!-- Who we follow and the three numbers that matter in this phase of the race -->
<div class="who">
    {@html avatarHtml(race.athlete.name, photo, 'panel')}
    <span class="who-t">
        <b class="name"><span class="nm">{ race.athlete.name }</span>{@html flagHtml(race.athlete.flag, 13)}{#if rank}{#if race.officialUrl}<a class="rank" href={ race.officialUrl } target="_blank" rel="noopener noreferrer" title={ fill($words.rankTitle, rank) }>{ fill($words.rank, rank) }</a>{:else}<span class="rank" title={ fill($words.rankTitle, rank) }>{ fill($words.rank, rank) }</span>{/if}{/if}</b>
        {#if MISSION_STYLE === 'inline' && (race.athlete.tagline || race.athlete.mission)}
            <span class="tagline">{ [race.athlete.tagline, race.athlete.mission].filter(Boolean).join(' · ') }</span>
        {:else}
            {#if race.athlete.tagline}<span class="tagline">{ race.athlete.tagline }</span>{/if}
            {#if race.athlete.mission}<span class="mission">{ race.athlete.mission }</span>{/if}
        {/if}
        <small>{ [race.athlete.boat, race.athlete.boatName, race.race.short].filter(Boolean).join(' · ') }</small>
        {#if race.athlete.donate && DONATE_IN.includes('top')}<span class="dn"><Donate link={ race.athlete.donate } small /></span>{/if}
    </span>
</div>
{#if numbers}
<div class="stats" class:two={ st.phase === 'before' && !race.start.confirmed }>
    {#if st.phase === 'before' && !race.start.confirmed}
        <!-- a start window, not a fixed time: the target day, no countdown -->
        <div><span class="lbl">{ $words.statLeaves }</span><span class="big num">{ startClock }</span></div>
        <div><span class="lbl">{ $words.statDistance }</span><span class="big num">{ fmtDist(st.toFinish, u.dist) } <small>{ distLabel(u.dist) }</small></span></div>
    {:else if st.phase === 'before'}
        <div><span class="lbl">{ $words.statStartsIn }</span><span class="big num">{ countdown }</span></div>
        <div><span class="lbl">{ $words.statDistance }</span><span class="big num">{ fmtDist(st.toFinish, u.dist) } <small>{ distLabel(u.dist) }</small></span></div>
        <div><span class="lbl">{ $words.statStart }</span><span class="big num">{ startClock }</span></div>
    {:else if st.phase === 'racing'}
        <div><span class="lbl">{ $words.statSpeed }</span><span class="big num">{ fmtSpeed(st.speed, u.wind) } <small>{ windLabel(speedUnit(u.wind)) }</small></span></div>
        <div><span class="lbl">{ $words.statToFinish }</span><span class="big num">{ fmtDist(st.toFinish, u.dist) } <small>{ distLabel(u.dist) }</small></span></div>
        <div><span class="lbl">{ $words.statAtSea }</span><span class="big num">{ days(st.elapsed) }</span></div>
    {:else}
        <div><span class="lbl">{ $words.statTime }</span><span class="big num">{ days(st.elapsed) }</span></div>
        <div><span class="lbl">{ $words.statSailed }</span><span class="big num">{ fmtDist(st.sailed, u.dist) } <small>{ distLabel(u.dist) }</small></span></div>
        <div><span class="lbl">{ $words.statAverage }</span><span class="big num">{ fmtSpeed(st.average, u.wind) } <small>{ windLabel(speedUnit(u.wind)) }</small></span></div>
    {/if}
</div>
{/if}

<script lang="ts">
    import { words, fill, nth } from '../lib/copy';
    import { avatarHtml, flagHtml } from '../lib/athlete';
    import { fmtDist, distLabel, fmtSpeed, windLabel, speedUnit } from '../lib/units';
    import type { RaceInfo, Settings } from '../lib/types';
    import type { RaceState } from '../lib/race';
    import { DONATE_IN, MISSION_STYLE } from '../lib/theme';
    import Donate from './Donate.svelte';

    export let race: RaceInfo;
    export let st: RaceState;
    export let u: Settings;
    export let photo = '';
    export let countdown = '';
    export let startClock = '';
    /** false: just who it is (the teaser before an unconfirmed start has no numbers) */
    export let numbers = true;

    /** the rank in the class, only while racing (the organisers' report, data/ranking.json) */
    $: rank = race.ranking && st.phase === 'racing' ? { nth: nth(race.ranking.rank), of: race.ranking.of, class: race.ranking.class || race.athlete.boat } : null;

    /** "4 d 6 h" or, in the first day, "14 h" */
    function days(ms: number): string {
        const h = Math.floor(ms / 3600e3);
        return h >= 24 ? `${Math.floor(h / 24)} d ${h % 24} h` : `${h} h`;
    }
</script>

<style lang="less">
    .who { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .who-t { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
    .name { display: flex; flex-wrap: wrap; row-gap: 4px; align-items: center; gap: 8px; font-size: var(--rt-titleSize, 17px); font-weight: 600; min-width: 0;
        .nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } }
    .rank { flex: none; padding: 3px 8px; border-radius: 9px; background: var(--rt-rankBg); border: 1px solid var(--rt-rankLine); color: var(--rt-rankText);
        font-size: 11.5px; font-weight: 600; line-height: 1; white-space: nowrap; font-variant-numeric: tabular-nums; text-decoration: none; }
    /* the rank opens the organisers' tracker in a new window (owner, 2 Nov) */
    a.rank { cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease;
        &:hover, &:focus-visible { background: var(--rt-rankLine); border-color: var(--rt-rankText); color: #fff; } }
    small { color: var(--rt-uSub, #b0b0b0); font-size: 12px; }
    /* "Windy athlete" (race.json athlete.tagline), right under the name */
    .tagline { font-size: 12.5px; font-weight: 500; color: var(--rt-uText, #f8f8f8); opacity: 0.92; margin-top: -2px; }
    /* what they do it for (athlete.mission), when it has its own line */
    .mission { font-size: 12.5px; font-weight: 600; color: var(--rt-uText, #f8f8f8); margin-top: -2px; }
    .dn { margin-top: 3px; }
    .stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; > div { display: flex; flex-direction: column; gap: 4px; min-width: 0; } }
    /* before a start window there are two numbers (the day, the distance): half the width each */
    .stats.two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .lbl { font-size: 12px; color: var(--rt-uSub, #b0b0b0); white-space: nowrap; }
    .big { font-family: inherit; font-weight: 400; font-size: 22px; line-height: 1; white-space: nowrap; small { font-size: 12px; } }
    @media (max-width: 380px) { .big { font-size: 19px; } }
</style>
