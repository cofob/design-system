import { placeObjects } from "../scene/animation";
import { add, scaleBy, translationOf } from "../scene/math";
import { isLight, type Scene, type Vec3 } from "../scene/types";
import type { View } from "./camera";
import { axisEnd, circlePoints, planeCorners, planeHandles, type Gizmo, type Handle } from "./gizmo";
import { LIGHT_RADIUS } from "./picking";
import { lightDirection } from "./renderer";

/** Colors of the design system as CSS values. */
export interface OverlayColors {
  axes: readonly [string, string, string];
  text: string;
  surface: string;
  border: string;
  accent: string;
  active: string;
}

type Point = readonly [number, number];

/** Draws everything that keeps its size on the screen: lights, handles, and the axes of the view. */
export class Overlay {
  constructor(
    private readonly context: CanvasRenderingContext2D,
    private readonly colors: OverlayColors,
    private readonly font: string,
  ) {}

  drawLights(scene: Scene, frame: number, view: View, selected: ReadonlySet<string>): void {
    const { context, colors } = this;
    for (const placed of placeObjects(scene, frame).values()) {
      const { object, world, visible } = placed;
      if (!visible || !isLight(object.kind)) continue;
      const position = translationOf(world);
      const at = view.project(position);
      if (!at || !view.contains(...at)) continue;
      context.lineWidth = 1.5;
      context.strokeStyle = selected.has(object.id) ? colors.accent : colors.text;
      context.fillStyle = object.light!.color;
      if (object.kind === "directional") {
        const end = view.project(add(position, scaleBy(lightDirection(placed), -1.2)));
        if (end) this.line([at, end]);
      }
      context.beginPath();
      context.arc(...at, LIGHT_RADIUS / 2, 0, Math.PI * 2);
      context.fill();
      context.stroke();
      for (let ray = 0; ray < 8; ray += 1) {
        const [x, y] = [Math.cos((ray * Math.PI) / 4), Math.sin((ray * Math.PI) / 4)];
        this.line([
          [at[0] + x * 7.5, at[1] + y * 7.5],
          [at[0] + x * LIGHT_RADIUS, at[1] + y * LIGHT_RADIUS],
        ]);
      }
    }
  }

  drawGizmo(gizmo: Gizmo, view: View, hovered: Handle | null): void {
    const { context, colors } = this;
    const color = (handle: Handle, axis: number) => (hovered === handle ? colors.active : colors.axes[axis]!);
    const origin = view.project(gizmo.origin)!;
    context.lineWidth = 2;
    if (gizmo.tool === "rotate") {
      (["x", "y", "z"] as const).forEach((handle, axis) => {
        context.strokeStyle = color(handle, axis);
        for (const part of circlePoints(gizmo, axis, view)) this.line(this.projectAll(part, view));
      });
      return;
    }
    if (gizmo.tool === "move")
      for (const { handle, axes, normal } of planeHandles) {
        const corners = this.projectAll(planeCorners(gizmo, axes), view);
        if (corners.length < 4 || area(corners) < 40) continue;
        context.fillStyle = color(handle, normal);
        context.globalAlpha = hovered === handle ? 0.8 : 0.4;
        this.shape(corners);
        context.globalAlpha = 1;
      }
    (["x", "y", "z"] as const).forEach((handle, axis) => {
      const end = view.project(axisEnd(gizmo, axis));
      if (!end) return;
      const [dx, dy] = [end[0] - origin[0], end[1] - origin[1]];
      const size = Math.hypot(dx, dy);
      if (size < 8) return;
      context.strokeStyle = context.fillStyle = color(handle, axis);
      this.line([origin, end]);
      if (gizmo.tool === "scale") {
        context.fillRect(end[0] - 5, end[1] - 5, 10, 10);
        return;
      }
      const [x, y] = [dx / size, dy / size];
      this.shape([
        [end[0] + x * 9, end[1] + y * 9],
        [end[0] - x * 4 - y * 5.5, end[1] - y * 4 + x * 5.5],
        [end[0] - x * 4 + y * 5.5, end[1] - y * 4 - x * 5.5],
      ]);
    });
    context.fillStyle = hovered === "all" ? colors.active : colors.text;
    context.fillRect(origin[0] - 4, origin[1] - 4, 8, 8);
  }

  /** Small axes in the corner that show how the camera is turned. */
  drawAxes(view: View): void {
    const { context, colors, font } = this;
    const center: Point = [view.rect.x + view.rect.width - 38, view.rect.y + 38];
    const ends = (
      [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ] as const
    ).map((axis: Vec3, index) => {
      const part = (direction: Vec3) => axis.reduce((sum, value, at) => sum + value * direction[at]!, 0);
      return { index, x: part(view.right) * 18, y: -part(view.up) * 18, depth: part(view.forward) };
    });
    context.font = font;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineWidth = 2;
    for (const { index, x, y } of ends.sort((a, b) => b.depth - a.depth)) {
      context.strokeStyle = context.fillStyle = colors.axes[index]!;
      this.line([center, [center[0] + x, center[1] + y]]);
      if (Math.hypot(x, y) > 6) context.fillText("XYZ"[index]!, center[0] + x * 1.45, center[1] + y * 1.45);
    }
  }

  drawSelectionBox([x1, y1]: Point, [x2, y2]: Point): void {
    const { context, colors } = this;
    context.strokeStyle = context.fillStyle = colors.accent;
    context.lineWidth = 1;
    context.globalAlpha = 0.15;
    context.fillRect(x1, y1, x2 - x1, y2 - y1);
    context.globalAlpha = 1;
    context.strokeRect(Math.round(x1) + 0.5, Math.round(y1) + 0.5, Math.round(x2 - x1), Math.round(y2 - y1));
  }

  /** Text next to the pointer, inside the view. */
  drawLabel(text: string, [x, y]: Point, { rect }: View): void {
    const { context, colors, font } = this;
    context.font = font;
    context.textAlign = "start";
    context.textBaseline = "middle";
    const width = context.measureText(text).width + 12;
    const left = Math.min(x + 16, rect.x + rect.width - width - 4);
    const top = Math.max(rect.y + 4, Math.min(y + 16, rect.y + rect.height - 26));
    context.fillStyle = colors.surface;
    context.strokeStyle = colors.border;
    context.lineWidth = 1;
    context.fillRect(left, top, width, 22);
    context.strokeRect(Math.round(left) + 0.5, Math.round(top) + 0.5, Math.round(width) - 1, 21);
    context.fillStyle = colors.text;
    context.fillText(text, left + 6, top + 11.5);
  }

  private projectAll(points: readonly Vec3[], view: View): Point[] {
    return points.map((point) => view.project(point)).filter((point) => point !== null);
  }

  private line(points: readonly Point[]): void {
    this.context.beginPath();
    for (const point of points) this.context.lineTo(...point);
    this.context.stroke();
  }

  private shape(points: readonly Point[]): void {
    this.context.beginPath();
    for (const point of points) this.context.lineTo(...point);
    this.context.fill();
  }
}

function area(points: readonly Point[]): number {
  const sum = points.reduce((total, [x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length]!;
    return total + x * nextY - nextX * y;
  }, 0);
  return Math.abs(sum) / 2;
}
