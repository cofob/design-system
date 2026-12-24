import type { Voice } from "../types";
import { createRandom } from "./random";

const RATE = 8000;

/** A voice message of the data. The sound is made from the levels when the message is shown. */
export function createVoice(seed: number, duration: number): Voice {
  const random = createRandom(seed);
  const waveform = Array.from({ length: 48 }, (_, index) => {
    const word = Math.sin(index * 0.55 + seed) > -0.55 ? 1 : 0.12;
    return Math.round(word * (0.35 + random() * 0.65) * 100) / 100;
  });
  return { src: `voice:${seed}`, duration, waveform };
}

/** A WAV file with a humming voice. */
export function createVoiceFile({ duration, waveform }: Voice): Blob {
  const length = Math.round(duration * RATE);
  const bytes = new Uint8Array(44 + length);
  const view = new DataView(bytes.buffer);
  const text = (offset: number, value: string) =>
    bytes.set(
      Array.from(value, (letter) => letter.charCodeAt(0)),
      offset,
    );
  text(0, "RIFF");
  view.setUint32(4, 36 + length, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  text(36, "data");
  view.setUint32(40, length, true);
  let phase = 0;
  for (let index = 0; index < length; index += 1) {
    const position = (index / length) * (waveform.length - 1);
    const left = waveform[Math.floor(position)] ?? 0;
    const right = waveform[Math.ceil(position)] ?? 0;
    const level = left + (right - left) * (position % 1);
    phase += (2 * Math.PI * (130 + 30 * Math.sin(index / 2600))) / RATE;
    const sound = Math.sin(phase) + 0.5 * Math.sin(2 * phase) + 0.25 * Math.sin(3 * phase);
    bytes[44 + index] = 128 + Math.round(sound * level * 45);
  }
  return new Blob([bytes], { type: "audio/wav" });
}
