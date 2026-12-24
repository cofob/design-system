"use client";

import { createVoiceRecorderController, voiceRecorderLabels } from "@cofob/design-system-css";
import { forwardRef, useEffect, useRef } from "react";
import type { HTMLAttributes } from "react";
import { useMergedRef } from "./client-utils.js";
import type { DensityProps, VoiceRecorderLabels, VoiceRecording } from "./types.js";
import { cx } from "./utils.js";

export interface VoiceRecorderProps extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
  /** Receives the recording after a press on the send button. */
  onSend?: (recording: VoiceRecording) => void;
  /** Runs after Escape or a press on the cancel button. Remove the recorder here. */
  onCancel?: () => void;
  labels?: Partial<VoiceRecorderLabels>;
}

/** Records the microphone while it is on the page. */
export const VoiceRecorder = forwardRef<HTMLDivElement, VoiceRecorderProps>(function VoiceRecorder(
  { onSend, onCancel, labels, density, className, ...props },
  forwardedRef,
) {
  const texts = { ...voiceRecorderLabels, ...labels };
  const [ref, setRef] = useMergedRef(forwardedRef);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const callbacksRef = useRef({ onSend, onCancel });
  useEffect(() => {
    callbacksRef.current = { onSend, onCancel };
  });
  useEffect(() => {
    if (!ref.current) return;
    const controller = createVoiceRecorderController(ref.current, {
      onSend: (recording) => callbacksRef.current.onSend?.(recording),
      onCancel: () => callbacksRef.current.onCancel?.(),
    });
    // The button that opened the recorder is often gone.
    cancelRef.current?.focus();
    void controller.start();
    return () => controller.destroy();
  }, [ref]);
  // The controller owns the state, the time, the levels, and the status.
  return (
    <div
      {...props}
      ref={setRef}
      role="group"
      aria-label={texts.recorder}
      className={cx("cf-voice-recorder", className)}
      data-density={density}
      data-waiting-label={texts.waiting}
      data-unavailable-label={texts.unavailable}
    >
      <button
        ref={cancelRef}
        type="button"
        className="cf-button"
        data-variant="ghost"
        data-size="sm"
        data-cf-voice-cancel
      >
        {texts.cancel}
      </button>
      <span className="cf-voice-recorder__status" role="status" data-cf-voice-status />
      <span className="cf-voice-recorder__time" data-cf-voice-time />
      <span className="cf-voice-recorder__levels" aria-hidden="true" data-cf-voice-levels />
      <button
        type="button"
        className="cf-icon-button"
        data-variant="primary"
        aria-label={texts.send}
        title={texts.send}
        disabled
        data-cf-voice-send
      >
        <span className="cf-message-composer__send-icon" aria-hidden="true" />
      </button>
    </div>
  );
});
