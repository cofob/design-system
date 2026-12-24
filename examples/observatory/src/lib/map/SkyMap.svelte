<script lang="ts">
  import { SkyRenderer } from "./renderer";
  import type { Camera } from "./projection";
  import { getSky } from "./sky.svelte";

  interface Props {
    label: string;
  }

  let { label }: Props = $props();
  const sky = getSky();

  /** A click moves the pointer less than this number of pixels. */
  const CLICK_DISTANCE = 5;
  /** The sky of 15 minutes passes in one second. */
  const SPEED = 15 * 60;
  const REDUCED_STEP = 10 * 60_000;

  let canvas: HTMLCanvasElement;
  let renderer = $state.raw<SkyRenderer>();
  let visible = $state(false);
  let reducedMotion = $state(false);
  /** Changes when the size, the theme, or the font changes. */
  let version = $state(0);
  let shown: Camera | undefined;

  $effect(() => {
    let active = true;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const readMotion = () => (reducedMotion = motion.matches);
    readMotion();
    motion.addEventListener("change", readMotion);
    let inViewport = false;
    const updateVisible = () => (visible = inViewport && !document.hidden);
    document.addEventListener("visibilitychange", updateVisible);
    // After a fast scroll there is more than one entry. The last one is the newest.
    const intersection = new IntersectionObserver((entries) => {
      inViewport = entries.at(-1)!.isIntersecting;
      updateVisible();
    });
    const resize = new ResizeObserver(() => version++);
    const theme = new MutationObserver(() => version++);
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    // The names need the font. Without it, the map uses the font of the system.
    void document.fonts
      .load('500 12px "Manrope"')
      .catch(() => [])
      .then(() => {
        if (!active) return;
        renderer = new SkyRenderer(canvas);
        intersection.observe(canvas);
        resize.observe(canvas);
      });
    return () => {
      active = false;
      motion.removeEventListener("change", readMotion);
      document.removeEventListener("visibilitychange", updateVisible);
      intersection.disconnect();
      resize.disconnect();
      theme.disconnect();
    };
  });

  // One picture for each change. Without a change there is no drawing.
  $effect(() => {
    if (!renderer || !visible || !sky.now) return;
    void version;
    const { time, layers, red, selected } = sky;
    const target = sky.camera;
    let frame = requestAnimationFrame(function draw() {
      const distance = shown
        ? Math.abs(target.azimuth - shown.azimuth) +
          Math.abs(target.altitude - shown.altitude) +
          Math.abs(target.field - shown.field)
        : 0;
      const part = reducedMotion || drag || distance < 0.05 ? 1 : 0.16;
      shown = shown
        ? {
            azimuth: shown.azimuth + (target.azimuth - shown.azimuth) * part,
            altitude: shown.altitude + (target.altitude - shown.altitude) * part,
            field: shown.field + (target.field - shown.field) * part,
          }
        : target;
      renderer!.draw(time, shown, { layers, red, selected });
      if (part < 1) frame = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(frame);
  });

  $effect(() => {
    if (!sky.playing || !visible) return;
    if (reducedMotion) {
      const timer = setInterval(() => play(REDUCED_STEP), 1000);
      return () => clearInterval(timer);
    }
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      play((now - last) * SPEED);
      last = now;
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  });

  function play(step: number) {
    const night = sky.night!;
    const next = sky.time + step;
    sky.setTime(next < night.end ? next : night.start);
  }

  let drag: { x: number; y: number; distance: number } | undefined;

  function startDrag(event: PointerEvent) {
    if (event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, y: event.clientY, distance: 0 };
  }

  function moveDrag(event: PointerEvent) {
    if (!renderer) return;
    if (!drag) {
      const { left, top } = canvas.getBoundingClientRect();
      canvas.style.cursor = renderer.find(event.clientX - left, event.clientY - top) ? "pointer" : "";
      return;
    }
    const [dx, dy] = [event.clientX - drag.x, event.clientY - drag.y];
    drag = { x: event.clientX, y: event.clientY, distance: drag.distance + Math.hypot(dx, dy) };
    if (drag.distance > CLICK_DISTANCE) sky.setCamera(renderer.drag(sky.camera, dx, dy));
  }

  function endDrag(event: PointerEvent) {
    if (drag && drag.distance <= CLICK_DISTANCE) {
      const { left, top } = canvas.getBoundingClientRect();
      sky.select(renderer?.find(event.clientX - left, event.clientY - top));
    }
    drag = undefined;
  }
</script>

<div role="img" aria-label={label}>
  <canvas
    bind:this={canvas}
    data-ready={renderer && sky.now ? true : undefined}
    onpointerdown={startDrag}
    onpointermove={moveDrag}
    onpointerup={endDrag}
    onpointercancel={() => (drag = undefined)}
  ></canvas>
</div>

<style>
  div {
    block-size: 100%;
  }

  canvas {
    display: block;
    inline-size: 100%;
    block-size: 100%;
    cursor: grab;
    opacity: 0;
    /* A finger scrolls the page up and down and turns the map to the sides. */
    touch-action: pan-y;
    transition: opacity var(--cf-duration-slow) var(--cf-ease-standard);
  }

  canvas[data-ready] {
    opacity: 1;
  }

  canvas:active {
    cursor: grabbing;
  }
</style>
