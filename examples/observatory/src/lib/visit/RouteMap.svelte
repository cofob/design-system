<script lang="ts">
  interface Props {
    route: string;
  }

  let { route }: Props = $props();

  const contours = [
    "M452 118C520 92 596 104 612 152C628 204 580 252 516 254C452 256 404 222 408 178C410 148 424 128 452 118Z",
    "M470 136C520 118 572 126 584 160C594 196 560 230 512 232C466 234 432 208 434 178C436 156 448 144 470 136Z",
    "M488 152C518 142 552 146 560 168C566 192 544 210 512 211C482 212 460 196 462 178C464 164 474 157 488 152Z",
    "M432 98C520 62 632 80 650 146C668 222 602 280 514 284C424 288 372 238 378 176C382 134 402 110 432 98Z",
    "M60 60C120 30 210 40 232 84C250 124 196 156 130 152C70 148 22 90 60 60Z",
    "M88 74C130 54 188 62 202 88C212 112 176 130 130 128C88 126 62 90 88 74Z",
  ];
  /** Each path starts at the edge of the map or at the last stop. */
  const paths: Record<string, string> = {
    car: "M0 330C90 322 150 300 214 300C290 300 300 262 352 250C404 238 420 220 452 210",
    bus: "M214 400C216 366 216 332 214 300C290 300 300 262 352 250",
    bike: "M720 332C650 330 610 318 560 310C500 300 440 280 404 262C390 254 372 250 352 250C404 238 420 220 452 210",
  };
</script>

<svg
  class="map"
  viewBox="0 0 720 400"
  role="img"
  aria-label="Map with the roads to the observatory. The tabs describe the ways."
>
  {#each contours as path (path)}<path class="contour" d={path} />{/each}
  <path class="water" d="M0 236C80 226 130 252 200 238C262 226 270 190 330 176C366 168 380 120 372 0" />
  <path class="lake" d="M604 336C630 326 664 334 668 350C672 368 632 376 610 368C594 362 590 344 604 336Z" />
  {#each Object.values(paths) as path (path)}<path class="road" d={path} />{/each}
  <path class="track" d="M352 250C380 224 390 196 424 184C450 176 470 186 494 180" />
  <path class="route" d={paths[route]} />
  {#if route !== "car"}<path
      class="route walk"
      d="M352 250C380 224 390 196 424 184C450 176 470 186 494 180"
    />{/if}

  <g class="place">
    <path d="M486 180a11 11 0 0 1 22 0v8h-22z" />
    <text x="497" y="160" text-anchor="middle">Observatory, 430 m</text>
  </g>
  <rect class="stop" x="445" y="203" width="14" height="14" rx="3" />
  <text x="466" y="222">Car park</text>
  <circle class="stop" cx="352" cy="250" r="5" />
  <text x="344" y="240" text-anchor="end">Fell Gate</text>
  <circle class="stop" cx="214" cy="300" r="5" />
  <text x="206" y="332" text-anchor="end">Hardale</text>
  <text class="water-name" x="612" y="392">Balder Tarn</text>
  <text x="8" y="350">Road to the A66</text>
  <text x="712" y="312" text-anchor="end">Cycle route 68</text>
  <text x="224" y="394">Railway station, 14 km</text>

  <g transform="translate(24 372)">
    <path class="scale" d="M0 -5V0H100V-5" />
    <text x="0" y="16">0</text>
    <text x="100" y="16" text-anchor="middle">1 km</text>
  </g>
  <path class="north" d="M696 48l-7 -20l7 5l7 -5z" transform="rotate(180 696 38)" />
  <text x="696" y="66" text-anchor="middle">N</text>
</svg>

<style>
  .map {
    display: block;
    inline-size: 100%;
    border: 1px solid var(--cf-color-border);
    border-radius: var(--cf-radius-lg);
    background: var(--cf-color-canvas);
  }

  path {
    fill: none;
  }

  text {
    fill: var(--cf-color-text-muted);
    font-size: 12px;
    paint-order: stroke;
    stroke: var(--cf-color-canvas);
    stroke-width: 4px;
  }

  .contour {
    stroke: var(--cf-color-border);
  }

  .water {
    stroke: var(--cf-color-info-border);
    stroke-width: 3;
  }

  .lake {
    fill: var(--cf-color-info-surface);
    stroke: var(--cf-color-info-border);
  }

  .road {
    stroke: var(--cf-color-border-strong);
    stroke-width: 4;
  }

  .track {
    stroke: var(--cf-color-border-strong);
    stroke-dasharray: 4 4;
    stroke-width: 2;
  }

  .route {
    stroke: var(--cf-color-accent);
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 4;
  }

  .walk {
    stroke-dasharray: 1 7;
  }

  .stop {
    fill: var(--cf-color-canvas);
    stroke: var(--cf-color-text-strong);
    stroke-width: 2;
  }

  .place path,
  .north {
    fill: var(--cf-color-text-strong);
  }

  .place text {
    fill: var(--cf-color-text-strong);
    font-weight: var(--cf-font-weight-semibold);
  }

  .scale {
    stroke: var(--cf-color-text-muted);
  }

  /* The map becomes smaller on a phone, but the names must stay readable. */
  @media (width < 48rem) {
    .map text {
      font-size: 19px;
    }
  }
</style>
