<script lang="ts">
  import { ToastProvider, ToastViewport } from "../../src/lib/index.js";
  import FeedbackPolling from "./FeedbackPolling.svelte";
  import FeedbackToast from "./FeedbackToast.svelte";

  let { task }: { task?: (signal: AbortSignal) => Promise<string> } = $props();
</script>

{#if task}
  <FeedbackPolling {task} />
{:else}
  <ToastProvider><FeedbackToast name="first" /></ToastProvider>
  <ToastProvider viewport={false}>
    <FeedbackToast name="second" />
    <ToastViewport label="Second" />
    <ToastViewport label="Second copy" closeLabel="Close message" />
  </ToastProvider>
{/if}
