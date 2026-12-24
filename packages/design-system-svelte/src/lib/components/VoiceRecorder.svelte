<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { createVoiceRecorderController, voiceRecorderLabels } from "@cofob/design-system-css";
  import { cx } from "../internal.js";
  import type { DensityProps, VoiceRecorderLabels, VoiceRecording } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
    /** Receives the recording after a press on the send button. */
    onSend?: (recording: VoiceRecording) => void;
    /** Runs after Escape or a press on the cancel button. Remove the recorder here. */
    onCancel?: () => void;
    labels?: Partial<VoiceRecorderLabels>;
  }

  let { onSend, onCancel, labels, density, class: className, ...rest }: Props = $props();

  const texts = $derived({ ...voiceRecorderLabels, ...labels });
  let root: HTMLDivElement;
  let cancelButton: HTMLButtonElement;

  // The controller owns the state, the time, the levels, and the status.
  $effect(() => {
    const controller = createVoiceRecorderController(root, {
      onSend: (recording) => onSend?.(recording),
      onCancel: () => onCancel?.(),
    });
    // The button that opened the recorder is often gone.
    cancelButton.focus();
    void controller.start();
    return () => controller.destroy();
  });
</script>

<div
  {...rest}
  bind:this={root}
  role="group"
  aria-label={texts.recorder}
  class={cx("cf-voice-recorder", className)}
  data-density={density}
  data-waiting-label={texts.waiting}
  data-unavailable-label={texts.unavailable}
>
  <button
    bind:this={cancelButton}
    type="button"
    class="cf-button"
    data-variant="ghost"
    data-size="sm"
    data-cf-voice-cancel>{texts.cancel}</button
  >
  <span class="cf-voice-recorder__status" role="status" data-cf-voice-status></span>
  <span class="cf-voice-recorder__time" data-cf-voice-time></span>
  <span class="cf-voice-recorder__levels" aria-hidden="true" data-cf-voice-levels></span>
  <button
    type="button"
    class="cf-icon-button"
    data-variant="primary"
    aria-label={texts.send}
    title={texts.send}
    disabled
    data-cf-voice-send
  >
    <span class="cf-message-composer__send-icon" aria-hidden="true"></span>
  </button>
</div>
