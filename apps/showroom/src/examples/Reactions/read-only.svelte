<script lang="ts">
  import { Reactions } from "@cofob/design-system-svelte";
</script>

{#snippet heart()}<img
    src="https://sticks.cfb.wtf/telegram-emoji/2764.first-frame.a9731b1d2017.webp"
    alt=""
    width="18"
    height="18"
  />{/snippet}

<Reactions label="Reactions to the photo" items={[{ id: "heart", label: "Heart", icon: heart, count: 12 }]} />
