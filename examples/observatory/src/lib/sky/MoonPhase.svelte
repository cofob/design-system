<script lang="ts">
  interface Props {
    phase: number;
    illumination: number;
    size?: number;
  }

  let { phase, illumination, size = 16 }: Props = $props();
  // The border between light and shadow is a half ellipse.
  const width = $derived(Math.abs(1 - 2 * illumination) * 8);
  const path = $derived(`M0 -8A8 8 0 0 1 0 8A${width} 8 0 0 ${illumination > 0.5 ? 1 : 0} 0 -8`);
</script>

<svg width={size} height={size} viewBox="-9 -9 18 18" aria-hidden="true">
  <circle r="8" class="dark-side" />
  <path d={path} class="light" transform={phase > 0.5 ? "scale(-1 1)" : undefined} />
</svg>

<style>
  svg {
    display: block;
    flex: none;
  }

  .dark-side {
    fill: #4d5464;
    stroke: #858b99;
  }

  .light {
    fill: #f7edcb;
  }
</style>
