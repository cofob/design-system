<script lang="ts">
  import { Markdown } from "@cofob/design-system-markdown/svelte";
  import "@cofob/design-system-markdown/styles.css";
  import { Alert, Link } from "@cofob/design-system-svelte";
  import type { Snippet } from "svelte";

  const source = `Restart the server after the update.

> The restart takes about one minute.

See the [status page](/status).`;
</script>

{#snippet blockquote({ children }: { children: Snippet })}
  <Alert tone="warning">{@render children()}</Alert>
{/snippet}

{#snippet link({ href, children }: { href: string; children: Snippet })}
  <Link {href} quiet>{@render children()}</Link>
{/snippet}

<Markdown {source} components={{ blockquote, link }} />
