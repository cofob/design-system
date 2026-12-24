<script lang="ts">
  import { AudioPlayer, Button, VoiceRecorder, type VoiceRecording } from "@cofob/design-system-svelte";

  let recording = $state(false);
  let voice = $state.raw<VoiceRecording & { src: string }>();
</script>

{#if recording}
  <VoiceRecorder
    onCancel={() => (recording = false)}
    onSend={(result) => {
      recording = false;
      voice = { ...result, src: URL.createObjectURL(result.blob) };
    }}
  />
{:else}
  <Button onclick={() => (recording = true)}>Record</Button>
  {#if voice}
    <AudioPlayer src={voice.src} durationHint={voice.duration} waveform={voice.waveform} />
  {/if}
{/if}
