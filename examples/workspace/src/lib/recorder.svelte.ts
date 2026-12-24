import { readDataUrl } from "./uploads";

/** Records a voice message with the microphone. */
export class Recorder {
  /** Seconds since the start, or null without a recording. */
  seconds = $state<number | null>(null);
  #recorder: MediaRecorder | undefined;
  #timer: ReturnType<typeof setInterval> | undefined;

  /** Throws if the browser has no microphone or the user does not allow it. */
  async start() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.#recorder = new MediaRecorder(stream, { audioBitsPerSecond: 24_000 });
    this.#recorder.start();
    this.seconds = 0;
    this.#timer = setInterval(() => (this.seconds = (this.seconds ?? 0) + 1), 1000);
  }

  async stop() {
    const recorder = this.#recorder;
    if (!recorder) return;
    const seconds = Math.max(1, this.seconds ?? 0);
    const data = new Promise<Blob>((resolve) => {
      recorder.ondataavailable = (event) => resolve(event.data);
    });
    this.cancel();
    return { src: await readDataUrl(await data), seconds };
  }

  cancel() {
    clearInterval(this.#timer);
    this.#recorder?.stop();
    for (const track of this.#recorder?.stream.getTracks() ?? []) track.stop();
    this.#recorder = undefined;
    this.seconds = null;
  }
}
