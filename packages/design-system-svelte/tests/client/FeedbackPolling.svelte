<script lang="ts">
  import { usePolling } from "../../src/lib/index.js";

  let { task }: { task: (signal: AbortSignal) => Promise<string> } = $props();
  let enabled = $state(true);
  const status = usePolling(
    (signal) => task(signal),
    () => ({ interval: 1000, enabled }),
  );
</script>

<output>{status.data ?? "none"} {status.error ? "failed" : "ok"} {status.loading ? "loading" : "idle"}</output
>
<button type="button" id="refresh" onclick={status.refresh}>Refresh</button>
<button type="button" id="stop" onclick={() => (enabled = false)}>Stop</button>
