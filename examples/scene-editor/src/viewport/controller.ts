import { clamp, add, scaleBy, translationOf, axisOf, length } from "../scene/math";
import { placeObjects } from "../scene/animation";
import { isLocked, withDescendants } from "../scene/tree";
import type { Scene, Vec3 } from "../scene/types";
import { select } from "../store/actions";
import { edit, getState, setState, subscribe, type EditorState } from "../store/store";
import { View, type Camera, type Rect } from "./camera";
import { createGizmo, handleAt, startDrag, type GizmoDrag, type Handle } from "./gizmo";
import { Overlay, type OverlayColors } from "./overlay";
import { pick, pickInside, pointAt } from "./picking";
import { Renderer, type FrameStats, type ViewportColors } from "./renderer";

/** Larger canvases are drawn with fewer pixels, so an ultrawide screen stays fast. */
const MAX_PIXELS = 9_000_000;
const GAP = 1;

/** Changes of other parts of the state do not need a new picture. */
const drawnParts = [
  "scene",
  "selection",
  "tool",
  "space",
  "shading",
  "wireOverlay",
  "grid",
  "quad",
  "cameras",
  "activeCamera",
  "frame",
  "playing",
] as const;

export interface ViewportStats extends FrameStats {
  milliseconds: number;
}

let stats: ViewportStats = { drawCalls: 0, triangles: 0, milliseconds: 0 };
const statsListeners = new Set<() => void>();
export const getStats = () => stats;
export function subscribeStats(listener: () => void): () => void {
  statsListeners.add(listener);
  return () => statsListeners.delete(listener);
}

type Gesture =
  | { kind: "orbit" | "pan" }
  | { kind: "box"; from: readonly [number, number]; view: View }
  | { kind: "gizmo"; drag: GizmoDrag; view: View; key: string };

const setCamera = (index: number, change: Partial<Camera>) =>
  setState({
    cameras: getState().cameras.map((camera, at) => (at === index ? { ...camera, ...change } : camera)),
  });

/** Moves the active camera, or all cameras, so that the objects fill the view. */
export function frameObjects(ids: readonly string[], allCameras = getState().quad): void {
  const { scene, frame, cameras, activeCamera } = getState();
  const placed = placeObjects(scene, frame);
  const spheres = withDescendants(scene, ids)
    .filter(({ id, kind }) => kind !== "group" && kind !== "directional" && placed.get(id)!.visible)
    .map(({ id, kind }) => {
      const { world } = placed.get(id)!;
      const radius = length([0, 1, 2].map((axis) => length(axisOf(world, axis)) / 2) as unknown as Vec3);
      return { center: translationOf(world), radius: kind === "point" ? 0.5 : radius };
    });
  if (spheres.length === 0) return;
  const bounds = [0, 1, 2].map((axis) => [
    Math.min(...spheres.map(({ center, radius }) => center[axis]! - radius)),
    Math.max(...spheres.map(({ center, radius }) => center[axis]! + radius)),
  ]);
  const target = bounds.map(([min, max]) => (min! + max!) / 2) as unknown as Vec3;
  const size = length(bounds.map(([min, max]) => (max! - min!) / 2) as unknown as Vec3);
  const change = { target, distance: clamp(size * 1.9, 0.5, 300) };
  if (allCameras) setState({ cameras: cameras.map((camera) => ({ ...camera, ...change })) });
  else setCamera(activeCamera, change);
}

export const orbit = (yaw: number, pitch: number) => {
  const { cameras, activeCamera } = getState();
  const camera = cameras[activeCamera]!;
  setCamera(activeCamera, { yaw: camera.yaw + yaw, pitch: clamp(camera.pitch + pitch, -90, 90) });
};

export const zoom = (factor: number, index = getState().activeCamera) =>
  setCamera(index, { distance: clamp(getState().cameras[index]!.distance * factor, 0.2, 400) });

function token(style: CSSStyleDeclaration, name: string): string {
  return style.getPropertyValue(`--cf-color-${name}`).trim();
}

/** Tokens are written as #rgb or #rrggbb. */
function rgb(hex: string): Vec3 {
  const digits = hex.length === 4 ? [...hex.slice(1)].map((digit) => digit + digit).join("") : hex.slice(1);
  return [0, 2, 4].map((at) => Number.parseInt(digits.slice(at, at + 2), 16) / 255) as unknown as Vec3;
}

/**
 * Connects the canvases with the state of the editor. It draws only after a change.
 * Throws if the browser has no WebGL2.
 */
export class ViewportController {
  private readonly renderer: Renderer;
  private readonly context: CanvasRenderingContext2D;
  private readonly cleanup: (() => void)[] = [];
  private overlay!: Overlay;
  private colors!: ViewportColors;
  private views: View[] = [];
  private request = 0;
  private lastTime = 0;
  private gesture: Gesture | null = null;
  private hovered: Handle | null = null;
  private label: { text: string; at: readonly [number, number] } | null = null;
  private pointers = new Map<number, readonly [number, number]>();
  private moved = 0;

  constructor(
    private readonly host: HTMLElement,
    private readonly canvas: HTMLCanvasElement,
    private readonly overlayCanvas: HTMLCanvasElement,
  ) {
    this.renderer = new Renderer(canvas);
    this.context = overlayCanvas.getContext("2d")!;
    this.readColors();

    const theme = new MutationObserver(() => {
      this.readColors();
      this.draw();
    });
    theme.observe(document.documentElement, { attributeFilter: ["data-theme", "data-density"] });
    const size = new ResizeObserver(this.draw);
    size.observe(host);
    this.cleanup.push(
      () => theme.disconnect(),
      () => size.disconnect(),
      subscribe(this.update),
    );
    this.listen("pointerdown", this.pointerDown);
    this.listen("pointermove", this.pointerMove);
    this.listen("pointerup", this.pointerUp);
    this.listen("pointercancel", this.pointerUp);
    this.listen("pointerleave", this.pointerLeave);
    this.listen("wheel", this.wheel, { passive: false });
    this.draw();
  }

  destroy(): void {
    cancelAnimationFrame(this.request);
    for (const clean of this.cleanup) clean();
    this.renderer.destroy();
  }

  /** The point under the pointer, for new objects that are dropped or added from the menu. */
  scenePoint(clientX: number, clientY: number): Vec3 | null {
    const [x, y] = this.position({ clientX, clientY });
    const { scene, frame } = getState();
    return pointAt(scene, frame, this.viewAt(x, y), x, y);
  }

  objectAt(clientX: number, clientY: number): string | null {
    const [x, y] = this.position({ clientX, clientY });
    const { scene, frame } = getState();
    return pick(scene, frame, this.viewAt(x, y), x, y)?.id ?? null;
  }

  private listen<Name extends keyof HTMLElementEventMap>(
    name: Name,
    handler: (event: HTMLElementEventMap[Name]) => void,
    options?: AddEventListenerOptions,
  ) {
    this.host.addEventListener(name, handler, options);
    this.cleanup.push(() => this.host.removeEventListener(name, handler, options));
  }

  private readColors(): void {
    const style = getComputedStyle(document.documentElement);
    const names = { x: "danger", y: "success", z: "accent" };
    this.colors = {
      background: rgb(token(style, "surface-muted")),
      line: rgb(token(style, "text-subtle")),
      wire: rgb(token(style, "text")),
      accent: rgb(token(style, "focus")),
      selected: rgb(token(style, "marker")),
      x: rgb(token(style, names.x)),
      y: rgb(token(style, names.y)),
      z: rgb(token(style, names.z)),
    };
    const colors: OverlayColors = {
      axes: [token(style, names.x), token(style, names.y), token(style, names.z)],
      text: token(style, "text-strong"),
      surface: token(style, "surface-raised"),
      border: token(style, "border"),
      accent: token(style, "focus"),
      active: token(style, "warning"),
    };
    this.overlay = new Overlay(this.context, colors, `600 12px ${getComputedStyle(this.host).fontFamily}`);
  }

  private rects(quad: boolean): { rect: Rect; camera: number }[] {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (!quad) return [{ rect: { x: 0, y: 0, width, height }, camera: getState().activeCamera }];
    const [left, top] = [Math.floor((width - GAP) / 2), Math.floor((height - GAP) / 2)];
    const [right, bottom] = [width - left - GAP, height - top - GAP];
    return [
      { rect: { x: 0, y: 0, width: left, height: top }, camera: 1 },
      { rect: { x: left + GAP, y: 0, width: right, height: top }, camera: 0 },
      { rect: { x: 0, y: top + GAP, width: left, height: bottom }, camera: 2 },
      { rect: { x: left + GAP, y: top + GAP, width: right, height: bottom }, camera: 3 },
    ];
  }

  private drawnState: EditorState | undefined;
  private readonly update = (): void => {
    const state = getState();
    if (drawnParts.some((part) => state[part] !== this.drawnState?.[part])) this.draw();
  };

  private readonly draw = (): void => {
    if (!this.request) this.request = requestAnimationFrame(this.render);
  };

  private readonly render = (time: number): void => {
    this.request = 0;
    if (getState().playing) this.advance(time);
    this.lastTime = time;
    const state = getState();
    this.drawnState = state;
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (width < 2 || height < 2) return;
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(MAX_PIXELS / (width * height)));
    const start = performance.now();
    this.renderer.resize(Math.round(width * ratio), Math.round(height * ratio));
    this.views = this.rects(state.quad).map(({ rect, camera }) => new View(state.cameras[camera]!, rect));
    const inside = (ids: readonly string[]) => new Set(withDescendants(state.scene, ids).map(({ id }) => id));
    const selected = inside(state.selection);
    const active = inside(state.selection.slice(-1));
    const drawn = this.renderer.render({
      ...state,
      views: this.views,
      selected,
      active,
      colors: this.colors,
    });
    this.drawOverlay(state, selected, width, height);
    this.report({ ...drawn, milliseconds: performance.now() - start }, time);
    if (state.playing) this.draw();
  };

  private reported = -Infinity;
  private report(next: ViewportStats, time: number): void {
    if (time - this.reported < 250 && next.triangles === stats.triangles) return;
    this.reported = time;
    stats = next;
    for (const listener of statsListeners) listener();
  }

  private advance(time: number): void {
    const { frame, scene, loop } = getState();
    const next = frame + (Math.min(100, time - this.lastTime) / 1000) * scene.fps;
    if (next <= scene.length) setState({ frame: next });
    else if (loop) setState({ frame: next % scene.length });
    else setState({ frame: scene.length, playing: false });
  }

  private drawOverlay(
    state: EditorState,
    selected: ReadonlySet<string>,
    width: number,
    height: number,
  ): void {
    const { context, overlayCanvas, overlay } = this;
    const ratio = Math.min(devicePixelRatio, 2);
    overlayCanvas.width = Math.round(width * ratio);
    overlayCanvas.height = Math.round(height * ratio);
    context.scale(ratio, ratio);
    for (const view of this.views) {
      const { rect } = view;
      context.save();
      context.beginPath();
      context.rect(rect.x, rect.y, rect.width, rect.height);
      context.clip();
      overlay.drawLights(state.scene, state.frame, view, selected);
      const gizmo = state.playing ? null : createGizmo(state, view);
      const ownGesture = this.gesture?.kind === "gizmo" && sameRect(this.gesture.view, view);
      if (gizmo) overlay.drawGizmo(gizmo, view, ownGesture || !this.gesture ? this.hovered : null);
      overlay.drawAxes(view);
      if (this.label && view.contains(...this.label.at))
        overlay.drawLabel(this.label.text, this.label.at, view);
      if (this.gesture?.kind === "box" && sameRect(this.gesture.view, view)) {
        const to = [...this.pointers.values()][0];
        if (to) overlay.drawSelectionBox(this.gesture.from, to);
      }
      context.restore();
    }
  }

  private position({ clientX, clientY }: { clientX: number; clientY: number }): readonly [number, number] {
    const box = this.canvas.getBoundingClientRect();
    return [clientX - box.left, clientY - box.top];
  }

  private viewAt(x: number, y: number): View {
    return this.views.find((view) => view.contains(x, y)) ?? this.views[0]!;
  }

  private readonly pointerDown = (event: PointerEvent): void => {
    // Buttons and labels on top of the canvas keep their own behavior.
    if (event.target !== this.overlayCanvas) return;
    if (event.button === 2) return;
    const at = this.position(event);
    this.host.setPointerCapture(event.pointerId);
    this.pointers.set(event.pointerId, at);
    if (this.pointers.size > 1) {
      this.gesture = { kind: "pan" };
      return;
    }
    this.moved = 0;
    const view = this.viewAt(...at);
    const camera = getState().cameras.indexOf(view.camera);
    if (camera !== getState().activeCamera) setState({ activeCamera: camera });
    if (event.button === 1 || event.shiftKey) this.gesture = { kind: "pan" };
    else {
      const state = getState();
      const gizmo = createGizmo(state, view);
      const handle = gizmo && handleAt(gizmo, view, ...at, event.pointerType === "touch" ? 22 : 9);
      if (gizmo && handle) {
        this.hovered = handle;
        setState({ playing: false });
        const drag = startDrag(getState(), gizmo, handle, view, ...at);
        this.gesture = { kind: "gizmo", drag, view, key: `drag:${event.timeStamp}` };
      } else if (event.ctrlKey || event.metaKey) this.gesture = { kind: "box", from: at, view };
      else this.gesture = { kind: "orbit" };
    }
  };

  private readonly pointerMove = (event: PointerEvent): void => {
    const at = this.position(event);
    const last = this.pointers.get(event.pointerId);
    if (!last) return this.hover(event, at);
    const [dx, dy] = [at[0] - last[0], at[1] - last[1]];
    this.moved += Math.abs(dx) + Math.abs(dy);
    const before = this.pinch();
    this.pointers.set(event.pointerId, at);
    // A click with a small movement is still a click.
    if (this.moved < 4 || !this.gesture) return;
    const { activeCamera, cameras, snap } = getState();
    const camera = cameras[activeCamera]!;
    switch (this.gesture.kind) {
      case "orbit":
        orbit(-dx * 0.4, dy * 0.4);
        break;
      case "pan": {
        const view = this.viewAt(...at);
        const size = view.pixelSize(camera.target) / this.pointers.size;
        const target = add(camera.target, add(scaleBy(view.right, -dx * size), scaleBy(view.up, dy * size)));
        const after = this.pinch();
        const distance =
          before && after ? clamp((camera.distance * before) / after, 0.2, 400) : camera.distance;
        setCamera(activeCamera, { target, distance });
        break;
      }
      case "gizmo": {
        const { drag, key } = this.gesture;
        // Control changes the snapping for the time of the drag.
        const { scene, text } = drag.update(...at, snap.on !== event.ctrlKey);
        this.label = { text, at };
        edit(dragLabel(scene), () => scene, key);
        this.draw();
        break;
      }
      case "box":
        this.draw();
    }
  };

  private readonly pointerUp = (event: PointerEvent): void => {
    const at = this.pointers.get(event.pointerId);
    if (!at) return;
    this.pointers.delete(event.pointerId);
    const gesture = this.gesture;
    if (this.pointers.size > 0) return;
    this.gesture = null;
    this.label = null;
    if (event.type === "pointerup") {
      const { scene, frame } = getState();
      if (gesture?.kind === "box" && this.moved >= 4)
        select(pickInside(scene, frame, gesture.view, gesture.from, at));
      else if (this.moved < 4 && gesture?.kind !== "gizmo" && event.button === 0) this.click(event, at);
    }
    this.draw();
  };

  private click(event: PointerEvent, at: readonly [number, number]): void {
    const { scene, frame, selection } = getState();
    const id = pick(scene, frame, this.viewAt(...at), ...at)?.id;
    const adds = event.shiftKey || event.ctrlKey || event.metaKey;
    if (
      !id ||
      isLocked(
        scene,
        scene.objects.find((object) => object.id === id)!,
      )
    ) {
      if (!adds && selection.length > 0) select([]);
      return;
    }
    select([id], adds ? "toggle" : "replace");
  }

  private hover(event: PointerEvent, at: readonly [number, number]): void {
    const state = getState();
    const view = this.viewAt(...at);
    const gizmo = event.target === this.overlayCanvas ? createGizmo(state, view) : null;
    const hovered = gizmo && handleAt(gizmo, view, ...at, 9);
    if (hovered !== this.hovered) {
      this.hovered = hovered;
      this.host.style.cursor = hovered ? "grab" : "";
      this.draw();
    }
    setState({ pointer: pointAt(state.scene, state.frame, view, ...at) });
  }

  private readonly pointerLeave = (): void => {
    if (getState().pointer) setState({ pointer: null });
  };

  private pinch(): number | null {
    const [a, b] = [...this.pointers.values()];
    return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : null;
  }

  private readonly wheel = (event: WheelEvent): void => {
    if (event.target !== this.overlayCanvas) return;
    event.preventDefault();
    const camera = getState().cameras.indexOf(this.viewAt(...this.position(event)).camera);
    zoom(Math.exp(clamp(event.deltaY, -120, 120) * 0.0015), camera);
  };
}

const sameRect = (a: View, b: View) => a.rect.x === b.rect.x && a.rect.y === b.rect.y;

function dragLabel(scene: Scene): string {
  const { selection, tool } = getState();
  const name =
    selection.length === 1
      ? scene.objects.find(({ id }) => id === selection[0])!.name
      : `${selection.length} objects`;
  return `${{ select: "Change", move: "Move", rotate: "Rotate", scale: "Scale" }[tool]} ${name}`;
}
