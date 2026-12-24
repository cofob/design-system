import { Alert, ButtonGroup, IconButton, Switch, useTheme } from "@cofob/design-system-react";
import { ArrowDownToLine, Redo2, RotateCcw, Undo2 } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState, type PointerEvent } from "react";
import { describe } from "../config/describe";
import { defaultConfiguration, type Configuration } from "../config/options";
import { getHalves } from "../layout/layout";
import { PlanDrawing } from "../layout/PlanDrawing";
import { playSwitch } from "../sound/click";
import { getSwitch } from "../switches/switches";
import { layerNames } from "./layerNames";
import { getFocusView, getPartsView, introView, type FocusId } from "./poses";
import { layers } from "./scene";
import { getTourPosition } from "./tour";
import { KeyboardView, type Pose } from "./view";

interface StageProps {
  config: Configuration;
  focus: FocusId;
}

/** A click moves the pointer less than this number of pixels. */
const CLICK_DISTANCE = 5;

/** The keyboard that stays in view while the first three parts of the page scroll. */
export function Stage({ config, focus }: StageProps) {
  const { resolvedTheme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<KeyboardView>(null);
  const [state, setState] = useState<"loading" | "ready" | "unavailable">("loading");
  const [sound, setSound] = useState(false);

  function press(code: string, down: boolean) {
    viewRef.current?.press(code, down);
    if (sound) playSwitch(getSwitch(config.switch), down ? "down" : "up");
  }
  const pressFromKeyboard = useEffectEvent(press);

  const updatePose = useEffectEvent(() => {
    const view = viewRef.current;
    const canvas = canvasRef.current;
    if (!view || !canvas) return;
    const { chapter, explode, layer, panel } = getTourPosition();
    const wide = panel > 0;
    let pose: Pose;
    if (chapter === "intro")
      pose = {
        ...introView,
        inset: wide
          ? { left: 0.02, right: 0.02, top: 0.26, bottom: 0.06 }
          : { left: 0, right: 0, top: 0.06, bottom: 0.12 },
      };
    else {
      const right = panel / canvas.clientWidth;
      const parts = chapter === "parts";
      const left = parts ? (wide ? 0.14 : 0.3) : 0.02;
      pose = {
        ...(parts ? getPartsView(explode) : getFocusView(focus)),
        inset: { left, right: wide ? right + 0.02 : 0.02, top: 0.06, bottom: 0.1 },
      };
    }
    view.setPose(pose);
    for (const label of labelsRef.current?.children ?? [])
      (label as HTMLElement).dataset.active = String(label.id === `label-${layer}`);
  });

  useEffect(() => {
    const canvas = canvasRef.current!;
    let view: KeyboardView;
    try {
      view = new KeyboardView(canvas);
    } catch {
      queueMicrotask(() => setState("unavailable"));
      return;
    }
    viewRef.current = view;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const readMotion = () => (view.reducedMotion = motion.matches);
    readMotion();
    motion.addEventListener("change", readMotion);

    let moved = "";
    view.onFrame = (positions, explode) => {
      const labels = labelsRef.current!;
      labels.style.opacity = String(Math.max(0, explode * 3 - 2));
      labels.style.visibility = explode > 0.66 ? "visible" : "hidden";
      if (explode <= 0.66) return;
      for (const { id } of layers) {
        const { x, y } = positions[id];
        const label = labels.querySelector<HTMLElement>(`#label-${id}`)!;
        label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      }
    };

    // After a fast scroll there is more than one entry. The last one is the newest.
    const intersection = new IntersectionObserver((entries) =>
      view.setVisible(entries.at(-1)!.isIntersecting),
    );
    const resize = new ResizeObserver(() => {
      updatePose();
      view.request();
    });
    // The legends need the font. Without it, they use the font of the system.
    let active = true;
    void document.fonts
      .load('600 16px "Manrope"')
      .catch(() => [])
      .then(() => {
        if (!active) return;
        intersection.observe(canvas);
        resize.observe(canvas);
        updatePose();
        setState("ready");
      });

    const scroll = () => {
      const position = JSON.stringify(getTourPosition());
      if (position === moved) return;
      // The user turned the keyboard in another part of the page.
      if (moved && JSON.parse(moved).chapter !== JSON.parse(position).chapter) view.resetTurn();
      moved = position;
      updatePose();
    };
    const keyDown = (event: KeyboardEvent) => !event.repeat && pressFromKeyboard(event.code, true);
    const keyUp = (event: KeyboardEvent) => pressFromKeyboard(event.code, false);
    const release = () => view.releaseAll();
    const lose = () => setState("unavailable");
    addEventListener("scroll", scroll, { passive: true });
    addEventListener("keydown", keyDown);
    addEventListener("keyup", keyUp);
    addEventListener("blur", release);
    canvas.addEventListener("webglcontextlost", lose);
    return () => {
      active = false;
      viewRef.current = null;
      intersection.disconnect();
      resize.disconnect();
      motion.removeEventListener("change", readMotion);
      removeEventListener("scroll", scroll);
      removeEventListener("keydown", keyDown);
      removeEventListener("keyup", keyUp);
      removeEventListener("blur", release);
      canvas.removeEventListener("webglcontextlost", lose);
      view.destroy();
    };
  }, []);

  useEffect(() => {
    if (state === "ready") viewRef.current?.configure(config);
  }, [config, state]);

  // One wave over the keys shows that they move.
  useEffect(() => {
    if (state !== "ready" || viewRef.current?.reducedMotion || scrollY > 0) return;
    const keys = getHalves(defaultConfiguration.layout).flatMap((half) =>
      half.keys.map(({ code, x }) => ({
        code,
        x: x - half.center.x + (half.side === "right" ? half.width : 0),
      })),
    );
    const timers = keys.flatMap(({ code, x }) => {
      const start = 700 + x * 2.6;
      return [
        setTimeout(() => viewRef.current?.press(code, true), start),
        setTimeout(() => viewRef.current?.press(code, false), start + 110),
      ];
    });
    return () => timers.forEach(clearTimeout);
  }, [state]);

  useEffect(() => viewRef.current?.setDark(resolvedTheme === "dark"), [resolvedTheme, state]);

  useEffect(() => {
    viewRef.current?.resetTurn();
    updatePose();
  }, [focus, state]);

  const drag = useRef<{ x: number; y: number; distance: number; code?: string }>(null);

  function startDrag(event: PointerEvent<HTMLCanvasElement>) {
    if (event.button !== 0) return;
    const { left, top } = event.currentTarget.getBoundingClientRect();
    const code = viewRef.current?.findKey(event.clientX - left, event.clientY - top);
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, distance: 0, code };
    if (code) press(code, true);
  }

  function moveDrag(event: PointerEvent<HTMLCanvasElement>) {
    const current = drag.current;
    if (!current) return;
    const [dx, dy] = [event.clientX - current.x, event.clientY - current.y];
    current.distance += Math.hypot(dx, dy);
    if (current.distance > CLICK_DISTANCE) {
      releaseKey();
      viewRef.current?.turn(-dx * 0.3, dy * 0.25);
    }
    current.x = event.clientX;
    current.y = event.clientY;
  }

  function releaseKey() {
    if (!drag.current?.code) return;
    press(drag.current.code, false);
    drag.current.code = undefined;
  }

  function endDrag() {
    releaseKey();
    drag.current = null;
  }

  return (
    <div className="stage" data-state={state}>
      <PlanDrawing config={config} className="stage__plan" />
      <canvas
        ref={canvasRef}
        className="stage__canvas"
        role="img"
        aria-label={`Picture of the keyboard: ${describe(config)}`}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      />
      <div ref={labelsRef} className="stage__labels" aria-hidden="true">
        {layers.map(({ id }) => (
          <span key={id} id={`label-${id}`}>
            {layerNames[id]}
          </span>
        ))}
      </div>
      {state === "unavailable" ? (
        <Alert className="stage__message" tone="info">
          This browser has no WebGL 2, so the page shows a flat drawing. The drawing changes with your
          selection.
        </Alert>
      ) : (
        <div className="stage__controls cf-screen-only">
          <ButtonGroup label="View" attached>
            <IconButton
              label="Turn left"
              variant="secondary"
              size="sm"
              icon={Undo2}
              onClick={() => viewRef.current?.turn(30, 0)}
            />
            <IconButton
              label="Turn right"
              variant="secondary"
              size="sm"
              icon={Redo2}
              onClick={() => viewRef.current?.turn(-30, 0)}
            />
            <IconButton
              label="View from above"
              variant="secondary"
              size="sm"
              icon={ArrowDownToLine}
              onClick={() => viewRef.current?.turn(0, 90)}
            />
            <IconButton
              label="Reset view"
              variant="secondary"
              size="sm"
              icon={RotateCcw}
              onClick={() => viewRef.current?.resetTurn()}
            />
          </ButtonGroup>
          <Switch label="Sound" size="sm" checked={sound} onCheckedChange={setSound} />
        </div>
      )}
    </div>
  );
}
