<script lang="ts">
  import "@cofob/design-system-asciinema-player/styles.css";
  import { page } from "$app/state";
  import { AsciinemaPlayer } from "@cofob/design-system-asciinema-player/svelte";

  let { file, label }: { file: string; label: string } = $props();

  // Recordings are next to the page of the post, in static/blog/<slug>/.
  const source = $derived(`${page.url.pathname}${file}`);

  // A new object starts a new player, so the options stay outside of the markup.
  const options = { poster: "npt:0:12", idleTimeLimit: 2 };
</script>

<AsciinemaPlayer {source} {label} {options} fallbackHref={source} />
