import { addListener, createCleanup } from "./internal/dom.js";
import { finiteDuration, formatTime } from "./internal/media.js";
import { getWaveformPath, waveformViewBox } from "./waveform.js";
import type { Controller } from "./types.js";

export interface AudioPlayerControllerOptions {
  durationHint?: number;
}

export interface AudioPlayerController extends Controller {
  play(): Promise<void>;
  pause(): void;
  seek(time: number): void;
  setVolume(volume: number): void;
  toggleMute(): void;
}

/** Draws the levels in `data-waveform` after the timeline. */
function createWaveform(timeline: HTMLElement, levels: string): SVGSVGElement {
  const create = <Name extends "svg" | "path">(name: Name) =>
    timeline.ownerDocument.createElementNS("http://www.w3.org/2000/svg", name);
  const drawing = create("svg");
  drawing.setAttribute("class", "cf-audio-player__waveform");
  drawing.setAttribute("viewBox", waveformViewBox);
  drawing.setAttribute("preserveAspectRatio", "none");
  drawing.setAttribute("aria-hidden", "true");
  const path = getWaveformPath(
    levels
      .trim()
      .split(/[\s,]+/u)
      .map(Number),
  );
  for (let index = 0; index < 2; index += 1) {
    const bars = create("path");
    bars.setAttribute("d", path);
    drawing.append(bars);
  }
  timeline.after(drawing);
  return drawing;
}

/** Connects the portable audio-player markup to its native media element. */
export function createAudioPlayerController(
  root: HTMLElement,
  options: AudioPlayerControllerOptions = {},
): AudioPlayerController {
  const audio = root.querySelector<HTMLAudioElement>("audio");
  const playButton = root.querySelector<HTMLButtonElement>("[data-cf-audio-play]");
  const timeline = root.querySelector<HTMLInputElement>("[data-cf-audio-timeline]");
  const time = root.querySelector<HTMLElement>("[data-cf-audio-time]");
  const muteButton = root.querySelector<HTMLButtonElement>("[data-cf-audio-mute]");
  const volume = root.querySelector<HTMLInputElement>("[data-cf-audio-volume]");
  const waveform = root.dataset.waveform;
  if (!audio || !playButton || !timeline || !time) {
    throw new Error("AudioPlayer requires audio, playback, timeline, and time elements.");
  }
  if (waveform === undefined && (!muteButton || !volume)) {
    throw new Error("AudioPlayer requires mute and volume elements, or a waveform.");
  }

  const cleanup = createCleanup();
  const durationHint = finiteDuration(options.durationHint ?? Number(root.dataset.durationHint ?? 0));
  const original = {
    state: root.getAttribute("data-state"),
    muted: root.getAttribute("data-muted"),
    playLabel: playButton.getAttribute("aria-label"),
    muteLabel: muteButton?.getAttribute("aria-label") ?? null,
    timelineMax: timeline.getAttribute("max"),
    timelineValue: timeline.value,
    timelineStyle: timeline.getAttribute("style"),
    volumeValue: volume?.value ?? "",
    volumeStyle: volume?.getAttribute("style") ?? null,
    timelineText: timeline.getAttribute("aria-valuetext"),
    volumeText: volume?.getAttribute("aria-valuetext") ?? null,
    timeText: time.textContent,
  };
  const playLabel = playButton.dataset.playLabel ?? "Play audio";
  const pauseLabel = playButton.dataset.pauseLabel ?? "Pause audio";
  const muteLabel = muteButton?.dataset.muteLabel ?? "Mute audio";
  const unmuteLabel = muteButton?.dataset.unmuteLabel ?? "Unmute audio";
  const drawing = waveform === undefined ? null : createWaveform(timeline, waveform);
  let previousVolume = audio.volume || 1;

  const resolvedDuration = () => finiteDuration(audio.duration) || durationHint;
  const sync = () => {
    const duration = resolvedDuration();
    const maximum = Math.max(duration, 0.01);
    const current = Math.min(Math.max(audio.currentTime || 0, 0), maximum);
    const timelineProgress = duration > 0 ? (current / duration) * 100 : 0;
    const volumeProgress = audio.muted ? 0 : audio.volume * 100;
    // Live streams and unloaded media have no duration, but still report elapsed time.
    const elapsed = formatTime(duration > 0 ? current : audio.currentTime);
    timeline.max = String(maximum);
    timeline.value = String(current);
    timeline.style.setProperty("--cf-audio-progress", `${timelineProgress}%`);
    timeline.setAttribute("aria-valuetext", `${elapsed} of ${formatTime(duration)}`);
    drawing?.style.setProperty("--cf-audio-progress", `${timelineProgress}%`);
    if (volume) {
      volume.value = String(audio.muted ? 0 : audio.volume);
      volume.style.setProperty("--cf-audio-progress", `${volumeProgress}%`);
      volume.setAttribute("aria-valuetext", `${Math.round(volumeProgress)}%`);
    }
    // A short recording shows its length until it plays.
    time.textContent = drawing
      ? formatTime(audio.paused && !(audio.currentTime > 0) ? duration : audio.currentTime)
      : `${elapsed} / ${formatTime(duration)}`;
    root.dataset.state = audio.paused ? "paused" : "playing";
    root.dataset.muted = String(audio.muted || audio.volume === 0);
    playButton.setAttribute("aria-label", audio.paused ? playLabel : pauseLabel);
    muteButton?.setAttribute("aria-label", audio.muted || audio.volume === 0 ? unmuteLabel : muteLabel);
  };
  const play = async () => {
    try {
      await audio.play();
    } catch {
      root.dataset.state = "paused";
    }
    sync();
  };
  const pause = () => {
    audio.pause();
    sync();
  };
  const seek = (nextTime: number) => {
    if (!Number.isFinite(nextTime)) return;
    audio.currentTime = Math.max(0, Math.min(nextTime, resolvedDuration() || Number.POSITIVE_INFINITY));
    sync();
  };
  const setVolume = (nextVolume: number) => {
    const normalized = Math.max(0, Math.min(nextVolume, 1));
    audio.volume = normalized;
    audio.muted = normalized === 0;
    if (normalized > 0) previousVolume = normalized;
    sync();
  };
  const toggleMute = () => {
    if (audio.muted || audio.volume === 0) {
      audio.muted = false;
      audio.volume = audio.volume || previousVolume || 1;
    } else {
      previousVolume = audio.volume;
      audio.muted = true;
    }
    sync();
  };

  cleanup.add(addListener(playButton, "click", () => (audio.paused ? void play() : pause())));
  cleanup.add(
    addListener(timeline, "input", () => (resolvedDuration() > 0 ? seek(timeline.valueAsNumber) : sync())),
  );
  if (muteButton) cleanup.add(addListener(muteButton, "click", toggleMute));
  if (volume) cleanup.add(addListener(volume, "input", () => setVolume(volume.valueAsNumber)));
  for (const eventName of [
    "durationchange",
    "loadedmetadata",
    "pause",
    "play",
    "timeupdate",
    "ended",
    "emptied",
    "volumechange",
  ]) {
    cleanup.add(addListener(audio, eventName, sync));
  }
  sync();

  return {
    play,
    pause,
    seek,
    setVolume,
    toggleMute,
    destroy() {
      cleanup.destroy();
      drawing?.remove();
      audio.pause();
      for (const [attribute, value] of [
        ["data-state", original.state],
        ["data-muted", original.muted],
      ] as const) {
        if (value === null) root.removeAttribute(attribute);
        else root.setAttribute(attribute, value);
      }
      if (original.playLabel === null) playButton.removeAttribute("aria-label");
      else playButton.setAttribute("aria-label", original.playLabel);
      if (original.muteLabel === null) muteButton?.removeAttribute("aria-label");
      else muteButton?.setAttribute("aria-label", original.muteLabel);
      if (original.timelineMax === null) timeline.removeAttribute("max");
      else timeline.setAttribute("max", original.timelineMax);
      if (original.timelineText === null) timeline.removeAttribute("aria-valuetext");
      else timeline.setAttribute("aria-valuetext", original.timelineText);
      if (original.volumeText === null) volume?.removeAttribute("aria-valuetext");
      else volume?.setAttribute("aria-valuetext", original.volumeText);
      timeline.value = original.timelineValue;
      if (volume) volume.value = original.volumeValue;
      if (original.timelineStyle === null) timeline.removeAttribute("style");
      else timeline.setAttribute("style", original.timelineStyle);
      if (original.volumeStyle === null) volume?.removeAttribute("style");
      else volume?.setAttribute("style", original.volumeStyle);
      time.textContent = original.timeText;
    },
  };
}
