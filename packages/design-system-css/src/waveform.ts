const HEIGHT = 32;

/** Changes the number of levels. Each new level is the largest one of its part. */
export function resampleWaveform(levels: readonly number[], count: number): number[] {
  if (levels.length === 0) return Array.from({ length: count }, () => 0);
  return Array.from({ length: count }, (_, index) => {
    const start = Math.floor((index * levels.length) / count);
    const end = Math.max(start + 1, Math.floor(((index + 1) * levels.length) / count));
    return Math.max(...levels.slice(start, end));
  });
}

/** Number of bars in the waveform of an AudioPlayer. */
export const WAVEFORM_BARS = 40;

/** The size of the drawing for `getWaveformPath`. */
export const waveformViewBox = `0 0 ${WAVEFORM_BARS} ${HEIGHT}`;

/** Path of the bars for levels from 0 to 1. The stroke gives them their width. */
export function getWaveformPath(levels: readonly number[]): string {
  return resampleWaveform(levels, WAVEFORM_BARS)
    .map((level, index) => {
      // A round line cap adds to the height, so silence is a dot.
      const half = Math.max(0.05, (Math.min(1, Math.max(0, level)) * (HEIGHT - 4)) / 2);
      return `M${index + 0.5} ${(HEIGHT / 2 - half).toFixed(1)}V${(HEIGHT / 2 + half).toFixed(1)}`;
    })
    .join("");
}
