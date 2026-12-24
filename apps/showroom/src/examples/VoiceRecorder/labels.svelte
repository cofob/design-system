<script lang="ts">
  import { Button, VoiceRecorder } from "@cofob/design-system-svelte";

  const labels = {
    recorder: "Sprachnachricht",
    waiting: "Warten auf das Mikrofon",
    cancel: "Abbrechen",
    send: "Senden",
    unavailable: "Das Mikrofon ist nicht verfügbar.",
  };

  let recording = $state(false);
</script>

{#if recording}
  <VoiceRecorder lang="de" {labels} onCancel={() => (recording = false)} />
{:else}
  <Button lang="de" onclick={() => (recording = true)}>Aufnehmen</Button>
{/if}
