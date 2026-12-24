<script lang="ts">
  import { getThemeScript } from "@cofob/design-system-css";
  import type { ThemePreference } from "../types.js";

  interface Props {
    storageKey?: string;
    /** Match the `defaultPreference` of ThemeProvider. */
    defaultPreference?: ThemePreference;
    nonce?: string;
  }

  let { storageKey = "cf-theme", defaultPreference = "system", nonce }: Props = $props();

  const code = $derived(getThemeScript(storageKey, defaultPreference));
  const markup = $derived(
    `<script data-cf-theme-script${nonce ? ` nonce="${nonce.replaceAll('"', "&quot;")}"` : ""}>${code}<\/script>`,
  );
</script>

{@html markup}
