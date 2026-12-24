import { spawn, spawnSync } from "node:child_process";

import sharp from "sharp";

export function assertFfmpeg() {
  const result = spawnSync("ffmpeg", ["-hide_banner", "-encoders"], { encoding: "utf8", shell: false });
  if (result.status !== 0 || !result.stdout.includes("libvpx-vp9")) {
    throw new Error("FFmpeg with libvpx-vp9 is required.");
  }
}

function runFfmpeg(args, description) {
  return new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", ["-hide_banner", "-loglevel", "error", ...args], {
      shell: false,
      stdio: ["ignore", "ignore", "pipe"],
    });
    let stderr = "";
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => {
      stderr = `${stderr}${chunk}`.slice(-16_000);
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${description} failed with FFmpeg code ${code}: ${stderr.trim()}`));
    });
  });
}

export async function normalizeVideo(input, output, size) {
  await runFfmpeg(
    [
      "-y",
      // The native decoder ignores the alpha layer of VP9.
      "-c:v",
      "libvpx-vp9",
      "-i",
      input,
      "-vf",
      `scale=${size}:${size}:force_original_aspect_ratio=decrease,pad=${size}:${size}:(ow-iw)/2:(oh-ih)/2:color=0x00000000`,
      "-an",
      "-c:v",
      "libvpx-vp9",
      "-b:v",
      "0",
      "-crf",
      "28",
      "-pix_fmt",
      "yuva420p",
      "-auto-alt-ref",
      "0",
      "-row-mt",
      "1",
      "-metadata:s:v:0",
      "alpha_mode=1",
      output,
    ],
    "Video normalization",
  );
}

/** Animated WebP for browsers that do not show the transparency of VP9, for example Safari. */
export async function animatedWebp(input, output) {
  await runFfmpeg(
    [
      "-y",
      "-c:v",
      "libvpx-vp9",
      "-i",
      input,
      "-vf",
      "fps=min(30\\,source_fps)",
      "-c:v",
      "libwebp_anim",
      "-pix_fmt",
      "yuva420p",
      "-q:v",
      "70",
      "-compression_level",
      "4",
      "-loop",
      "0",
      output,
    ],
    "Animated WebP conversion",
  );
}

/** JPEG has no transparency, so the background is white. */
export function flattenJpeg(input) {
  return sharp(input).flatten({ background: "#ffffff" }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
}

function ratio(value) {
  const [numerator, denominator = "1"] = String(value).split("/");
  const result = Number(numerator) / Number(denominator);
  return Number.isFinite(result) ? result : 0;
}

export function inspectVideo(filename) {
  const result = spawnSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=width,height,avg_frame_rate,nb_frames:format=duration",
      "-of",
      "json",
      filename,
    ],
    { encoding: "utf8", maxBuffer: 1_000_000, shell: false },
  );
  if (result.status !== 0) throw new Error(`ffprobe failed: ${result.stderr.trim()}`);
  const data = JSON.parse(result.stdout);
  const stream = data.streams?.[0];
  const duration = Number(data.format?.duration ?? 0);
  const fps = ratio(stream?.avg_frame_rate);
  const reportedFrames = Number(stream?.nb_frames);
  return {
    width: Number(stream?.width),
    height: Number(stream?.height),
    fps,
    duration,
    frameCount:
      Number.isFinite(reportedFrames) && reportedFrames > 0 ? reportedFrames : Math.round(duration * fps),
  };
}

export function optimizeStatic(input, size) {
  return sharp(input, { animated: false })
    .rotate()
    .resize(size, size, { fit: "contain", background: "#00000000", withoutEnlargement: true })
    .webp({ quality: 82, effort: 4 })
    .toBuffer();
}
