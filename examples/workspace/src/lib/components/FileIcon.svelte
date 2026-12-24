<script lang="ts">
  import { AudioLines, FileText, Film, Image, SquareTerminal } from "@lucide/svelte";
  import type { FileKind } from "$lib/types";

  let { kind }: { kind: FileKind } = $props();

  const icons = { image: Image, video: Film, audio: AudioLines, recording: SquareTerminal, text: FileText };
  const Icon = $derived(icons[kind]);
</script>

<Icon aria-hidden="true" />
