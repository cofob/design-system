import { addListener, createAttributeStore, createCleanup } from "./internal/dom.js";
import { readLabels } from "./internal/chips.js";
import { formatTime } from "./internal/media.js";
import { resampleWaveform, WAVEFORM_BARS } from "./waveform.js";
import type { Controller, VoiceRecorderLabels, VoiceRecording } from "./types.js";

/** English texts of a voice recorder. */
export const voiceRecorderLabels: VoiceRecorderLabels = {
  recorder: "Voice message",
  waiting: "Waiting for the microphone",
  cancel: "Cancel",
  send: "Send",
  unavailable: "The microphone is not available.",
};

/** Formats the first one that the browser can record. */
const audioTypes = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];
const SAMPLE_INTERVAL = 100;

/** Receives the result of a recording. */
export interface VoiceRecorderControllerOptions {
  /** Receives the recording after a press on the send button. */
  onSend?: (recording: VoiceRecording) => void;
  /** Runs after a press on the cancel button. */
  onCancel?: () => void;
}

/** Starts, sends, and cancels a recording. */
export interface VoiceRecorderController extends Controller {
  /** Asks for the microphone and starts to record. It also works again after an error. */
  start(): Promise<void>;
  send(): void;
  cancel(): void;
}

/** Records the microphone for the markup of a voice recorder. `destroy()` turns the microphone off. */
export function createVoiceRecorderController(
  root: HTMLElement,
  options: VoiceRecorderControllerOptions = {},
): VoiceRecorderController {
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const labels = readLabels(root, voiceRecorderLabels);
  const find = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-cf-voice-${name}]`);
  const [status, time, levelsElement, sendButton, cancelButton] = [
    find("status"),
    find("time"),
    find("levels"),
    find<HTMLButtonElement>("send"),
    find<HTMLButtonElement>("cancel"),
  ];
  attributes.remember(root, "data-state");
  /** Turns off the microphone of the current recording. */
  let stop: (() => void) | null = null;
  let recorder: MediaRecorder | null = null;
  let started = 0;
  let levels: number[] = [];
  /** Changes with each start and end, so that an old answer of the browser has no effect. */
  let run = 0;

  const setState = (state: "idle" | "waiting" | "recording" | "error") => {
    root.dataset.state = state;
    if (status)
      status.textContent = state === "waiting" ? labels.waiting : state === "error" ? labels.unavailable : "";
    if (sendButton) attributes.set(sendButton, "disabled", state === "recording" ? null : "");
  };
  const drawLevels = () => {
    if (!levelsElement) return;
    while (levelsElement.children.length < WAVEFORM_BARS)
      levelsElement.append(root.ownerDocument.createElement("span"));
    const shown = levels.slice(-WAVEFORM_BARS);
    const offset = WAVEFORM_BARS - shown.length;
    Array.from(levelsElement.children).forEach((bar, index) =>
      (bar as HTMLElement).style.setProperty("--cf-voice-level", String(shown[index - offset] ?? 0)),
    );
  };
  const end = () => {
    run += 1;
    stop?.();
    stop = null;
    recorder = null;
    setState("idle");
    if (time) time.textContent = formatTime(0);
    levels = [];
    drawLevels();
  };

  const start = async () => {
    end();
    const current = run;
    setState("waiting");
    try {
      const devices = root.ownerDocument.defaultView?.navigator.mediaDevices;
      if (!devices?.getUserMedia || typeof MediaRecorder === "undefined") throw new Error("No microphone");
      const stream = await devices.getUserMedia({ audio: true });
      // A step below can fail, and then the steps before it must end too.
      const steps = [() => stream.getTracks().forEach((track) => track.stop())];
      const release = () => {
        for (const step of steps.reverse()) step();
      };
      if (current !== run) return release();
      stop = release;
      const type = audioTypes.find((candidate) => MediaRecorder.isTypeSupported(candidate));
      const media = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      const context = new AudioContext();
      steps.push(() => void context.close());
      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      started = performance.now();
      const timer = setInterval(() => {
        analyser.getFloatTimeDomainData(samples);
        const power = samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length;
        // Speech has a small amplitude, so the root makes it visible.
        levels.push(Math.min(1, Math.sqrt(Math.sqrt(power)) * 1.6));
        if (time) time.textContent = formatTime((performance.now() - started) / 1000);
        drawLevels();
      }, SAMPLE_INTERVAL);
      steps.push(() => clearInterval(timer));
      media.addEventListener("error", () => {
        if (current !== run) return;
        end();
        setState("error");
      });
      media.start();
      steps.push(() => {
        if (media.state !== "inactive") media.stop();
      });
      recorder = media;
      setState("recording");
    } catch {
      if (current !== run) return;
      stop?.();
      stop = null;
      setState("error");
    }
  };
  const send = () => {
    const media = recorder;
    if (!media) return;
    const recording = {
      duration: Math.max(1, Math.round((performance.now() - started) / 1000)),
      waveform: resampleWaveform(levels, WAVEFORM_BARS).map((level) => Math.round(level * 100) / 100),
    };
    // The data comes once, after the recorder has stopped.
    media.addEventListener(
      "dataavailable",
      ({ data }) => options.onSend?.({ blob: new Blob([data], { type: media.mimeType }), ...recording }),
      { once: true },
    );
    end();
  };
  const cancel = () => {
    end();
    options.onCancel?.();
  };

  if (sendButton) cleanup.add(addListener(sendButton, "click", send));
  if (cancelButton) cleanup.add(addListener(cancelButton, "click", cancel));
  cleanup.add(
    addListener(root, "keydown", (event) => {
      if ((event as KeyboardEvent).key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      cancel();
    }),
  );
  setState("idle");
  drawLevels();

  return {
    start,
    send,
    cancel,
    destroy() {
      end();
      cleanup.destroy();
      levelsElement?.replaceChildren();
      attributes.restore();
    },
  };
}
