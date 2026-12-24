<script lang="ts">
  import { Link, Timeline } from "@cofob/design-system-svelte";
</script>

<Timeline aria-label="Releases">
  <li class="cf-timeline__item" data-tone="accent">
    <span class="cf-timeline__marker" aria-hidden="true"></span>
    <div class="cf-timeline__content">
      <div class="cf-timeline__title"><h3>Version 2.0</h3></div>
      <div class="cf-timeline__body">
        Adds a table component. <Link href="/releases/2.0/">Release notes</Link>
      </div>
    </div>
  </li>
  <li class="cf-timeline__item">
    <span class="cf-timeline__marker" aria-hidden="true"></span>
    <div class="cf-timeline__content">
      <div class="cf-timeline__title"><h3>Version 1.0</h3></div>
    </div>
  </li>
</Timeline>
