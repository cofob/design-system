import { createRandom } from "./random";

/** Height and brightness of the surface on a square map. Craters have a rim and a deep center. */
function createSurface(size: number) {
  const random = createRandom(4);
  const heights = new Float32Array(size * size);
  const shades = new Float32Array(size * size).fill(1);
  const stamp = (
    [cx, cy]: number[],
    radius: number,
    reach: number,
    change: (index: number, distance: number) => void,
  ) => {
    const [x0, y0] = [Math.max(0, Math.floor(cx - reach)), Math.max(0, Math.floor(cy - reach))];
    for (let y = y0; y < Math.min(size, cy + reach); y++)
      for (let x = x0; x < Math.min(size, cx + reach); x++)
        change(y * size + x, Math.hypot(x - cx, y - cy) / radius);
  };
  const place = () => [random() * size, random() * size];

  // The dark plains are groups of soft spots, mostly in the upper half.
  for (let group = 0; group < 11; group++) {
    const [x, y] = [size * (0.2 + random() * 0.65), size * (0.18 + random() * 0.45)];
    for (let count = 0; count < 9; count++) {
      const center = [x + (random() - 0.5) * size * 0.17, y + (random() - 0.5) * size * 0.17];
      const radius = size * (0.03 + random() * 0.05);
      stamp(center, radius, radius, (index, distance) => {
        shades[index] *= 1 - 0.13 * Math.max(0, 1 - distance ** 2);
      });
    }
  }
  for (let count = 0; count < 5200; count++) {
    // Small craters are much more frequent than large ones.
    const radius = size * Math.min(0.045, 0.0026 * random() ** -0.52);
    const [x, y] = place();
    // The plains are younger than the rest, so they have fewer craters.
    if (shades[Math.floor(y) * size + Math.floor(x)] < 0.85 && random() < 0.8) continue;
    stamp([x, y], radius, radius * 1.6, (index, distance) => {
      const bowl = distance < 1 ? distance ** 4 - 1 : 0;
      const rim = 0.7 * Math.exp(-(((distance - 1) / 0.2) ** 2));
      // A crater in a dark plain is flatter, because the lava filled it.
      heights[index] += (bowl * 0.4 + rim) * radius * 0.085 * shades[index] ** 2;
    });
  }
  return { heights, shades };
}

/** The Moon with craters. The light comes from the direction `sun`: right, down, and to the observer. */
export function createMoonImage(size: number, sun: [number, number, number]) {
  const canvas = new OffscreenCanvas(size, size);
  const context = canvas.getContext("2d")!;
  const { heights, shades } = createSurface(size);
  const image = context.createImageData(size, size);
  const radius = size / 2;
  for (let y = 1; y < size - 1; y++)
    for (let x = 1; x < size - 1; x++) {
      const [u, v] = [(x - radius) / radius, (y - radius) / radius];
      const square = u * u + v * v;
      if (square >= 1) continue;
      const index = y * size + x;
      const slopeX = heights[index + 1] - heights[index - 1];
      const slopeY = heights[index + size] - heights[index - size];
      const light = (u - slopeX) * sun[0] + (v - slopeY) * sun[1] + Math.sqrt(1 - square) * sun[2];
      const edge = Math.min(1, (1 - Math.sqrt(square)) * radius);
      const value = Math.max(0, light) ** 0.6 * Math.max(0.4, shades[index]) * 236 + 7;
      image.data.set([value, value * 0.975, value * 0.93, 255 * edge], index * 4);
    }
  context.putImageData(image, 0, 0);
  return canvas;
}
