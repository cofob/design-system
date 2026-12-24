import type { KeySwitch } from "../switches/switches";

let context: AudioContext | undefined;
let noise: AudioBuffer | undefined;

/** A browser allows sound only after a click or a key, so the first call must come from one. */
function getContext() {
  if (!context) {
    context = new AudioContext();
    noise = context.createBuffer(1, context.sampleRate / 4, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let index = 0; index < data.length; index++) data[index] = Math.random() * 2 - 1;
  }
  if (context.state === "suspended") void context.resume();
  return context;
}

/** One short burst of filtered noise that becomes silent. */
function burst(
  audio: AudioContext,
  start: number,
  frequency: number,
  q: number,
  level: number,
  length: number,
) {
  const source = audio.createBufferSource();
  source.buffer = noise!;
  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = frequency;
  filter.Q.value = q;
  const gain = audio.createGain();
  gain.gain.setValueAtTime(level, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start(start, Math.random() * 0.1, length);
}

/** The body of the case is a low tone, the stem is noise, and a click bar is a high tone before them. */
export function playSwitch({ sound, loudness }: KeySwitch, direction: "down" | "up") {
  const audio = getContext();
  const start = audio.currentTime + 0.002;
  const down = direction === "down";
  const level = 10 ** ((loudness - 58) / 20) * (down ? 1 : 0.45);
  // Two keys never sound exactly the same.
  const variation = 0.96 + Math.random() * 0.08;
  if (sound.click) burst(audio, start, 4200 * variation, 9, level * sound.click * 2.4, 0.018);
  const hit = start + (sound.click ? 0.012 : 0);
  burst(audio, hit, 1700 * variation * (down ? 1 : 1.5), 1.2, level * 0.9, sound.damping);

  const body = audio.createOscillator();
  const gain = audio.createGain();
  body.frequency.setValueAtTime(sound.body * 1.6 * variation * (down ? 1 : 1.4), hit);
  body.frequency.exponentialRampToValueAtTime(sound.body * variation, hit + 0.03);
  gain.gain.setValueAtTime(level * 0.7, hit);
  gain.gain.exponentialRampToValueAtTime(0.0001, hit + sound.damping * 1.6);
  body.connect(gain).connect(audio.destination);
  body.start(hit);
  body.stop(hit + sound.damping * 1.6);
}

export function playPress(item: KeySwitch) {
  playSwitch(item, "down");
  setTimeout(() => playSwitch(item, "up"), 110);
}
