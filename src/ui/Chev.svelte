<!-- a small chevron: › (a tile that opens), ˄ (open: closes it), ˅ (a menu) -->
<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" class:on class:down>
    <path d="M4.5 3 L7.5 6 L4.5 9" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round" />
</svg>

<script lang="ts">
    /** open: points up */
    export let on = false;
    /** points down */
    export let down = false;
</script>

<style>
    svg { flex: none; color: var(--rt-uSub, #b0b0b0); }
    .on { transform: rotate(-90deg); color: var(--rt-uText, #f8f8f8); }
    .down { transform: rotate(90deg); }
</style>
