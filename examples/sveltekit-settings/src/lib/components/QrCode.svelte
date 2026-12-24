<script lang="ts">
  import { createQrCode } from "$lib/qr";

  let { text, label }: { text: string; label: string } = $props();

  const rows = $derived(createQrCode(text));
  // Scanners need a free border of 4 modules.
  const size = $derived(rows.length + 8);
  const path = $derived(
    rows.flatMap((row, y) => row.flatMap((dark, x) => (dark ? `M${x + 4} ${y + 4}h1v1h-1z` : []))).join(""),
  );
</script>

<svg
  class="qr-code"
  viewBox={`0 0 ${size} ${size}`}
  role="img"
  aria-label={label}
  shape-rendering="crispEdges"
>
  <path d={path} fill="currentColor" />
</svg>

<style>
  .qr-code {
    display: block;
    inline-size: 12rem;
    max-inline-size: 100%;
    border-radius: var(--cf-radius-md);

    /* Cameras need dark modules on a light ground in both themes. */
    background: #fff;
    color: #000;
  }
</style>
