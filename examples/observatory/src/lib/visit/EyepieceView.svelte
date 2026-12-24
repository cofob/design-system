<script lang="ts">
  import { createRandom } from "../map/random";
  import type { Target } from "./targets";

  interface Props {
    target: Target;
    /** Width of the visible part of the sky in degrees. */
    field: number;
    label: string;
  }

  let { target, field, label }: Props = $props();
  let canvas: HTMLCanvasElement;
  let size = $state(0);

  $effect(() => {
    if (!size) return;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = canvas.height = Math.round(size * ratio);
    const context = canvas.getContext("2d")!;
    context.scale(ratio, ratio);
    const radius = size / 2;
    context.beginPath();
    context.arc(radius, radius, radius, 0, 2 * Math.PI);
    context.clip();
    context.fillStyle = "#06080e";
    context.fillRect(0, 0, size, size);
    context.translate(radius, radius);
    const degree = size / field;

    // Background stars. Their number depends on the visible area.
    const random = createRandom(target.id.length * 101);
    const spread = 3;
    context.fillStyle = "#dfe6fa";
    for (let index = 0; index < 1800; index++) {
      const x = (random() - 0.5) * spread * degree;
      const y = (random() - 0.5) * spread * degree;
      const star = 0.5 + random() ** 8 * 1.6;
      if (Math.hypot(x, y) > radius) continue;
      context.globalAlpha = 0.25 + random() * 0.6;
      context.beginPath();
      context.arc(x, y, star, 0, 2 * Math.PI);
      context.fill();
    }
    context.globalAlpha = 1;
    target.draw(context, degree);
  });
</script>

<div bind:clientWidth={size} role="img" aria-label={label}><canvas bind:this={canvas}></canvas></div>

<style>
  div {
    overflow: hidden;
    border: 1px solid var(--cf-color-border-strong);
    border-radius: 50%;
    aspect-ratio: 1;
    background: #06080e;
  }

  canvas {
    display: block;
    inline-size: 100%;
    block-size: 100%;
  }
</style>
