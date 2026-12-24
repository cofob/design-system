import { spawnSync } from "node:child_process";

import sharp from "sharp";

export async function renderVideoFirstFrameWebp(filename, size) {
  const result = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      // The native decoder ignores the alpha layer of VP9.
      "-c:v",
      "libvpx-vp9",
      "-i",
      filename,
      "-vf",
      `scale=${size}:${size}:force_original_aspect_ratio=decrease,pad=${size}:${size}:(ow-iw)/2:(oh-ih)/2:color=0x00000000`,
      "-frames:v",
      "1",
      "-f",
      "rawvideo",
      "-pix_fmt",
      "rgba",
      "pipe:1",
    ],
    { encoding: null, maxBuffer: 8_000_000, shell: false },
  );
  if (result.status !== 0) {
    throw new Error(`Could not decode the first video frame: ${result.stderr.toString()}`);
  }
  const expected = size * size * 4;
  if (result.stdout.byteLength !== expected) {
    throw new Error(`Decoded video frame has ${result.stdout.byteLength} bytes; expected ${expected}.`);
  }
  return sharp(result.stdout, { raw: { width: size, height: size, channels: 4 } })
    .webp({ quality: 82, alphaQuality: 100, effort: 6, smartSubsample: true })
    .toBuffer();
}
