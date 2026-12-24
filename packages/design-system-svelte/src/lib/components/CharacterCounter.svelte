<script lang="ts">
  import { watchCharacterCount } from "@cofob/design-system-css";

  /** Internal part of TextField and Textarea. It follows the control in the same `.cf-field`. */
  interface Props {
    count: number;
    maxlength: number;
    label: string | undefined;
  }

  let { count, maxlength, label }: Props = $props();

  let root: HTMLElement;
  let announcement = $state("");

  $effect(() => {
    const control = root
      .closest(".cf-field")
      ?.querySelector<HTMLInputElement | HTMLTextAreaElement>("input, textarea");
    if (!control) return;
    const watcher = watchCharacterCount(control, {
      ...(label === undefined ? {} : { label }),
      onAnnounce: (text) => (announcement = text),
    });
    return () => watcher.destroy();
  });
</script>

<span bind:this={root} class="cf-character-counter">
  <span>{count}/{maxlength}</span>
  <span class="cf-visually-hidden" aria-live="polite">{announcement}</span>
</span>
