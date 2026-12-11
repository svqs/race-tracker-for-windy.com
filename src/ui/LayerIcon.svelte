<!--
    A Windy layer's round, tinted icon for "Things to look out for" / "The weather he'll cross" (owner, 11 Dec: like
    Windy's own internal tools, a coloured circle with a light glyph). Colours from theme.ts LAYER_TINTS.
-->
<span class="lic" style="background: { tint.bg }; color: { tint.fg }" aria-hidden="true">
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        {#if layer === 'wind'}
            <path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7" />
        {:else if layer === 'gust'}
            <path d="M3 9h9a3 3 0 1 0-3-3M3 14h12a3 3 0 1 1-3 3M18 6l2.5-1.5M19 10h2.5" />
        {:else if layer === 'waves' || layer === 'swell1'}
            <path d="M2 10c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
        {:else if layer === 'pressure'}
            <path d="M5.6 18.4a9 9 0 1 1 12.8 0M12 13l4-4" /><circle cx="12" cy="13" r="1.2" />
        {:else if layer === 'currents' || layer === 'currentsTide'}
            <path d="M3 13c3-4 6-4 9 0s6 4 9 0M16 6h5v5" />
        {:else if layer === 'rain'}
            <path d="M7 14a4 4 0 1 1 .6-7.9A5 5 0 0 1 17 8.5 3 3 0 0 1 17 14H7M8.5 17.5l-1 2.5M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5" />
        {:else if layer === 'dustsm'}
            <path d="M3 9h10a3 3 0 1 0-3-3M3 14h7" /><circle cx="15" cy="14" r="1" /><circle cx="19" cy="11.5" r="1" /><circle cx="18" cy="17" r="1" /><circle cx="13" cy="18.5" r="1" />
        {:else}
            <circle cx="12" cy="12" r="7" />
        {/if}
    </svg>
</span>

<script lang="ts">
    import { LAYER_TINTS } from '../lib/theme';

    export let layer: string;
    $: tint = LAYER_TINTS[layer] ?? LAYER_TINTS.default;
</script>

<style>
    .lic { width: 32px; height: 32px; border-radius: 50%; flex: none; display: flex; align-items: center; justify-content: center; }
</style>
