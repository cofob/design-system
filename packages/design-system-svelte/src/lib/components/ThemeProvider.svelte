<script lang="ts">
  import { onMount, setContext, untrack } from "svelte";
  import type { Snippet } from "svelte";
  import { applyTheme, THEME_CONTEXT, type ThemeContext } from "../theme-context.js";
  import type { ThemePreference } from "../types.js";

  interface Props {
    preference?: ThemePreference;
    defaultPreference?: ThemePreference;
    storageKey?: string;
    children?: Snippet;
    onPreferenceChange?: (preference: ThemePreference) => void;
  }

  let {
    preference = $bindable<ThemePreference | undefined>(undefined),
    defaultPreference = "system",
    storageKey = "cf-theme",
    children,
    onPreferenceChange,
  }: Props = $props();

  const controlled = untrack(() => preference !== undefined);
  let internalPreference = $state<ThemePreference>();
  let mounted = $state(false);
  const current = $derived(preference ?? internalPreference ?? defaultPreference);

  const context: ThemeContext = {
    get preference() {
      return current;
    },
    setPreference(next) {
      internalPreference = next;
      preference = next;
      onPreferenceChange?.(next);
    },
  };

  setContext(THEME_CONTEXT, context);

  onMount(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (preference === undefined && (stored === "light" || stored === "dark" || stored === "system")) {
        internalPreference = stored;
        preference = stored;
      }
    } catch {
      // Storage can be unavailable in hardened browsing contexts.
    }

    mounted = true;

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const updateSystemTheme = () => {
      if (current === "system") applyTheme(current);
    };
    // A null key means that another tab cleared the storage.
    const followOtherTabs = (event: StorageEvent) => {
      if (controlled || (event.key !== storageKey && event.key !== null)) return;
      const stored = event.newValue;
      const next =
        stored === "light" || stored === "dark" || stored === "system" ? stored : defaultPreference;
      if (next !== current) context.setPreference(next);
    };
    media.addEventListener("change", updateSystemTheme);
    window.addEventListener("storage", followOtherTabs);
    return () => {
      media.removeEventListener("change", updateSystemTheme);
      window.removeEventListener("storage", followOtherTabs);
    };
  });

  $effect(() => {
    if (!mounted) return;
    applyTheme(current);
    // Persisting an untouched default would pin it for visitors who never chose a theme.
    if (preference === undefined && internalPreference === undefined) return;
    try {
      localStorage.setItem(storageKey, current);
    } catch {
      // Keep theme switching functional when persistence is blocked.
    }
  });
</script>

{@render children?.()}
