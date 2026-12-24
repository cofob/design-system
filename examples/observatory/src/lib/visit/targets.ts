import { createMoonImage } from "../map/moonSurface";
import { createRandom } from "../map/random";
import { getStarColor } from "../map/stars";

type Context = CanvasRenderingContext2D;

export interface Target {
  id: string;
  name: string;
  /** Smallest exit pupil in millimeters at which the object is still bright enough. */
  exitPupil: number;
  /** Draws the object at the origin. `degree` is the number of pixels of one degree. */
  draw: (context: Context, degree: number) => void;
}

function drawStar(context: Context, x: number, y: number, radius: number, color = 0.3) {
  context.fillStyle = getStarColor(color);
  context.beginPath();
  context.arc(x, y, radius, 0, 2 * Math.PI);
  context.fill();
}

/** A soft ellipse. The size is in degrees. */
function drawCloud(
  context: Context,
  degree: number,
  [x, y, width, height, angle]: [number, number, number, number, number],
  color: string,
  strength: number,
) {
  context.save();
  context.translate(x * degree, y * degree);
  context.rotate(angle);
  context.scale(width * degree, height * degree);
  const gradient = context.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const position of [0, 0.15, 0.3, 0.5, 0.75, 1])
    gradient.addColorStop(position, `rgb(${color} / ${strength * (1 - position) ** 2.4})`);
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(0, 0, 1, 0, 2 * Math.PI);
  context.fill();
  context.restore();
}

let moonImage: OffscreenCanvas | undefined;

function drawMoon(context: Context, degree: number) {
  moonImage ??= createMoonImage(1100, [0.94, -0.25, 0.23]);
  const size = 0.52 * degree;
  context.imageSmoothingQuality = "high";
  context.drawImage(moonImage, -size / 2, -size / 2, size, size);
}

function drawJupiter(context: Context, degree: number) {
  const radius = (45 / 3600 / 2) * degree;
  // Io, Europa, Ganymede, and Callisto on one of their evenings.
  for (const distance of [-5.2, 8.6, -13.8, 21.5])
    drawStar(context, distance * radius, distance * radius * 0.05, Math.max(1.4, radius * 0.045), 0.6);
  context.save();
  context.scale(1, 0.94);
  context.beginPath();
  context.arc(0, 0, Math.max(2, radius), 0, 2 * Math.PI);
  context.clip();
  context.fillStyle = "#e9dcc3";
  context.fillRect(-radius, -radius, 2 * radius, 2 * radius);
  const belts: [number, number, string][] = [
    [-0.78, 0.2, "#bfae98"],
    [-0.42, 0.2, "#a97f5d"],
    [0.18, 0.22, "#b08a69"],
    [0.55, 0.1, "#c7b294"],
    [0.76, 0.24, "#b9a995"],
  ];
  for (const [y, height, color] of belts) {
    context.fillStyle = color;
    context.fillRect(-radius, y * radius, 2 * radius, height * radius);
  }
  context.fillStyle = "#b8623f";
  context.beginPath();
  context.ellipse(radius * 0.35, radius * 0.44, radius * 0.17, radius * 0.1, 0, 0, 2 * Math.PI);
  context.fill();
  context.restore();
}

function drawSaturn(context: Context, degree: number) {
  const radius = Math.max(1.6, (18 / 3600 / 2) * degree);
  context.save();
  context.rotate(-0.12);
  const ring = (from: number, to: number) => {
    for (const [inner, outer, color] of [
      [1.3, 1.95, "#d8c69c"],
      [2.03, 2.27, "#b5a47f"],
    ] as const) {
      const middle = (inner + outer) / 2;
      context.strokeStyle = color;
      context.lineWidth = (outer - inner) * radius;
      context.save();
      context.scale(1, 0.24);
      context.beginPath();
      context.arc(0, 0, middle * radius, from, to);
      context.stroke();
      context.restore();
    }
  };
  ring(Math.PI, 2 * Math.PI);
  context.fillStyle = "#e8d6a8";
  context.beginPath();
  context.ellipse(0, 0, radius, radius * 0.91, 0, 0, 2 * Math.PI);
  context.fill();
  context.fillStyle = "rgb(160 130 84 / 45%)";
  context.fillRect(-radius * 0.93, -radius * 0.42, radius * 1.86, radius * 0.2);
  ring(0, Math.PI);
  drawStar(context, radius * 7.8, -radius * 1.4, Math.max(1.3, radius * 0.08), 0.8);
  context.restore();
}

function drawOrionNebula(context: Context, degree: number) {
  const color = "150 196 190";
  drawCloud(context, degree, [0, 0.05, 0.55, 0.42, 0.3], color, 0.4);
  drawCloud(context, degree, [-0.12, 0.02, 0.42, 0.16, 0.7], color, 0.5);
  drawCloud(context, degree, [0.14, 0.03, 0.4, 0.13, -0.5], color, 0.5);
  drawCloud(context, degree, [0, 0, 0.16, 0.13, 0], "206 232 222", 0.95);
  drawCloud(context, degree, [0.02, -0.14, 0.12, 0.08, 0], color, 0.4);
  // The dark area between the two parts of the nebula.
  drawCloud(context, degree, [0.03, -0.065, 0.13, 0.035, 0.2], "6 8 14", 1);
  // The four stars of the Trapezium.
  for (const [x, y] of [
    [-0.0024, 0.0008],
    [0.0004, -0.0026],
    [0.0012, 0.0016],
    [0.0034, -0.0004],
  ])
    drawStar(context, x * degree, y * degree, 1.7, 0);
  for (const [x, y, size] of [
    [0.03, 0.045, 2],
    [0.045, 0.05, 1.8],
    [-0.02, 0.49, 2.8],
    [0.02, -0.5, 1.8],
    [-0.21, 0.12, 1.2],
  ])
    drawStar(context, x * degree, y * degree, size, 0);
}

function drawGlobular(context: Context, degree: number) {
  const random = createRandom(13);
  drawCloud(context, degree, [0, 0, 0.13, 0.13, 0], "238 226 204", 0.75);
  for (let index = 0; index < 900; index++) {
    const distance = 0.012 + 0.19 * random() ** 2.6;
    const angle = random() * 2 * Math.PI;
    context.globalAlpha = 0.45 + random() * 0.55;
    drawStar(
      context,
      Math.cos(angle) * distance * degree,
      Math.sin(angle) * distance * degree,
      0.6 + random() ** 4 * 1.2,
      random() * 1.3,
    );
  }
  context.globalAlpha = 1;
}

function drawPleiades(context: Context, degree: number) {
  // Distance from Alcyone in degrees to the left and up, and the magnitude.
  const stars = [
    [0, 0, 2.9],
    [0.4, -0.05, 3.6],
    [0.4, 0.03, 5.1],
    [-0.61, 0.0, 3.7],
    [-0.52, 0.26, 3.9],
    [-0.27, -0.16, 4.2],
    [-0.39, 0.36, 4.3],
    [-0.64, 0.19, 5.4],
    [-0.36, 0.45, 5.7],
    [-0.12, -0.42, 5.7],
    [0.15, 0.28, 6.3],
    [0.2, -0.36, 6.4],
  ];
  const random = createRandom(45);
  for (let index = 0; index < 70; index++)
    drawStar(
      context,
      (random() * 1.9 - 1.05) * degree,
      (random() * 1.7 - 0.85) * degree,
      0.5 + random() * 0.7,
      0.4,
    );
  for (const [x, y, magnitude] of stars) {
    if (magnitude < 4.4) drawCloud(context, degree, [x, -y, 0.2, 0.17, 0], "140 170 240", 0.24);
    drawStar(context, x * degree, -y * degree, 1 + (6.6 - magnitude) * 0.85, -0.1);
  }
}

function drawAndromeda(context: Context, degree: number) {
  const angle = -0.96;
  drawCloud(context, degree, [0, 0, 1.55, 0.44, angle], "190 200 222", 0.42);
  drawCloud(context, degree, [0, 0, 0.7, 0.24, angle], "222 216 206", 0.6);
  drawCloud(context, degree, [0, 0, 0.16, 0.12, angle], "255 244 220", 0.95);
  // The two small galaxies next to it.
  drawCloud(context, degree, [0.06, 0.4, 0.09, 0.08, 0], "222 220 214", 0.75);
  drawCloud(context, degree, [-0.42, -0.45, 0.17, 0.08, 0.4], "200 206 220", 0.5);
}

export const targets: Target[] = [
  {
    id: "moon",
    name: "Moon",
    exitPupil: 0.4,
    draw: drawMoon,
  },
  { id: "jupiter", name: "Jupiter", exitPupil: 0.5, draw: drawJupiter },
  { id: "saturn", name: "Saturn", exitPupil: 0.6, draw: drawSaturn },
  { id: "m42", name: "Orion Nebula, M42", exitPupil: 1.8, draw: drawOrionNebula },
  { id: "m13", name: "Hercules Cluster, M13", exitPupil: 1.4, draw: drawGlobular },
  { id: "m45", name: "Pleiades, M45", exitPupil: 1.2, draw: drawPleiades },
  { id: "m31", name: "Andromeda Galaxy, M31", exitPupil: 2.4, draw: drawAndromeda },
];
