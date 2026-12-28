<!-- a button to support the athlete's cause (race.json athlete.donate; Koen's team, 28 Dec): opens the page in a new window -->
<script lang="ts">
    import type { Link } from '../lib/types';
    export let link: Link;
    export let small = false;
</script>

<a class="donate" class:small href={ link.url } target="_blank" rel="noopener noreferrer">
    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M8 1.6C6.2 4.3 3.8 6.7 3.8 9.6a4.2 4.2 0 0 0 8.4 0C12.2 6.7 9.8 4.3 8 1.6Z" fill="currentColor" /></svg>
    <span>{ link.label }</span><span class="out" aria-hidden="true">↗</span>
</a>

<style>
    .donate { display: inline-flex; align-items: center; gap: 7px; padding: 9px 14px; border-radius: 10px; text-decoration: none;
        background: var(--rt-donateBg, #f8f8f8); color: var(--rt-donateText, #1c1c1c); font-size: 13.5px; font-weight: 600; line-height: 1;
        transition: background 0.15s ease; }
    .donate:hover, .donate:focus-visible { background: var(--rt-donateHover, #ffffff); }
    .donate svg { color: var(--rt-donateIcon, #2b8fd6); flex: none; }
    .out { opacity: 0.55; font-weight: 400; }
    .small { padding: 5px 10px; border-radius: 8px; font-size: 12px; gap: 6px; }
</style>
