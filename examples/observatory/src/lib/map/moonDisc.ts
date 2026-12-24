type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Dark plains of the Moon: position and size in parts of the radius. */
const plains = [
  [-0.32, -0.42, 0.3],
  [0.18, -0.38, 0.2],
  [0.42, -0.16, 0.24],
  [0.56, 0.12, 0.17],
  [0.74, -0.28, 0.1],
  [-0.55, 0.02, 0.32],
  [-0.38, 0.4, 0.2],
  [-0.08, 0.32, 0.17],
  [0.36, 0.3, 0.12],
];

/**
 * Draws the disc of the Moon with its phase at the origin.
 * @param angle Direction of the Sun on the screen, in radians from the right side.
 */
export function drawMoonDisc(context: Context, radius: number, illumination: number, angle: number) {
  context.save();
  context.beginPath();
  context.arc(0, 0, radius, 0, 2 * Math.PI);
  context.fillStyle = "#20242f";
  context.fill();

  context.rotate(angle);
  // The border between light and shadow is a half ellipse. Its width is negative for less than half a disc.
  const terminator = (1 - 2 * illumination) * radius;
  context.beginPath();
  context.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2);
  context.ellipse(0, 0, Math.abs(terminator), radius, 0, Math.PI / 2, -Math.PI / 2, terminator > 0);
  context.clip();
  context.rotate(-angle);
  context.fillStyle = "#f3efe4";
  context.fillRect(-radius, -radius, 2 * radius, 2 * radius);
  context.fillStyle = "rgb(150 148 150 / 45%)";
  for (const [x, y, size] of plains) {
    context.beginPath();
    context.arc(x * radius, y * radius, size * radius, 0, 2 * Math.PI);
    context.fill();
  }
  context.restore();
}
