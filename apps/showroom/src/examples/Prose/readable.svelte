<script lang="ts">
  import { Prose } from "@cofob/design-system-svelte";

  const command =
    "curl https://pump.example/values?from=2026-08-01&to=2026-08-31&step=hour&format=csv --output august.csv";
</script>

<Prose size="full" readableText>
  <p>
    The pump sends its data every ten seconds. The server keeps each value for one day. After that, it keeps
    one value for each hour, so a year of data needs less than one megabyte.
  </p>
  <pre><code>{command}</code></pre>
</Prose>
