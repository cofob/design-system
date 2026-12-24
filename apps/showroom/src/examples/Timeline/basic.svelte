<script lang="ts">
  import { Timeline } from "@cofob/design-system-svelte";

  const events = [
    { id: "start", title: "Build started", time: "09:00", dateTime: "2026-07-19T09:00Z" },
    {
      id: "deploy",
      title: "Deployed",
      time: "09:04",
      dateTime: "2026-07-19T09:04Z",
      body: "The new version is live.",
    },
  ];
</script>

<Timeline aria-label="Deployment" items={events} />
