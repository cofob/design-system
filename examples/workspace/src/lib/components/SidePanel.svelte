<script lang="ts">
  import { Drawer, IconButton, Inline, Panel } from "@cofob/design-system-svelte";
  import { X } from "@lucide/svelte";
  import type { Snippet } from "svelte";
  import { wide } from "$lib/screen";

  interface Props {
    title: string;
    onClose: () => unknown;
    footer: Snippet;
    children: Snippet;
  }

  /** Fields are not wider than this in a wide panel. */
  const width = "max-inline-size: var(--cf-content-narrow)";

  let { title, onClose, footer, children }: Props = $props();
</script>

{#snippet actions()}
  <IconButton label="Close" variant="ghost" size="sm" onclick={() => onClose()}
    ><X aria-hidden="true" /></IconButton
  >
{/snippet}

{#snippet panelFooter()}
  <Inline justify="between" style={width}>{@render footer()}</Inline>
{/snippet}

{#if wide.current}
  <Panel {title} {actions} footer={panelFooter}>
    <div style={width}>{@render children()}</div>
  </Panel>
{:else}
  <Drawer open {title} onOpenChange={(open) => !open && onClose()} {footer}>{@render children()}</Drawer>
{/if}
