import { Alert, getContextMenuPosition } from "@cofob/design-system-react";
import { useEffect, useRef, useState } from "react";
import { nudgeWithKey } from "../commands";
import type { OpenMenu } from "../Dock";
import { addAsset, ASSET_TYPE } from "../panels/AssetsPanel";
import { select } from "../store/actions";
import { getState, setState, useEditor } from "../store/store";
import { cameraName } from "./camera";
import { ViewportController } from "./controller";

/** Order of the cameras in the four views: top, first view, front, right. */
const quadOrder = [1, 0, 2, 3];

const hasWebGL = () => document.createElement("canvas").getContext("webgl2") !== null;

export function Viewport({ onOpenMenu }: { onOpenMenu: OpenMenu }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const controller = useRef<ViewportController | null>(null);
  const [supported] = useState(hasWebGL);
  const quad = useEditor((state) => state.quad);
  const cameras = useEditor((state) => state.cameras);
  const activeCamera = useEditor((state) => state.activeCamera);

  useEffect(() => {
    if (!supported) return undefined;
    const created = new ViewportController(host.current!, canvas.current!, overlay.current!);
    controller.current = created;
    return () => {
      created.destroy();
      controller.current = null;
    };
  }, [supported]);

  return (
    <div
      ref={host}
      id="viewport"
      className="viewport"
      data-viewport
      data-quad={quad || undefined}
      role="application"
      aria-label="3D view"
      aria-describedby="viewport-help"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return;
        if (nudgeWithKey(event.key)) event.preventDefault();
      }}
      onContextMenu={(event) => {
        event.preventDefault();
        // Firefox has a mouse event here, and others have a pointer event without a type for the menu key.
        const { pointerType } = event.nativeEvent as PointerEvent;
        const fromKeyboard = pointerType === undefined ? event.button !== 2 : pointerType === "";
        if (!fromKeyboard) {
          const id = controller.current?.objectAt(event.clientX, event.clientY);
          if (!id) select([]);
          else if (!getState().selection.includes(id)) select([id]);
        }
        onOpenMenu(getContextMenuPosition(event.nativeEvent));
      }}
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes(ASSET_TYPE)) event.preventDefault();
      }}
      onDrop={(event) => {
        const id = event.dataTransfer.getData(ASSET_TYPE);
        if (!id) return;
        event.preventDefault();
        const point = controller.current?.scenePoint(event.clientX, event.clientY);
        const { snap } = getState();
        const step = snap.on ? snap.move : 0.01;
        addAsset(
          id,
          point
            ? [Math.round(point[0] / step) * step, Math.max(0, point[1]), Math.round(point[2] / step) * step]
            : undefined,
        );
      }}
    >
      <canvas ref={canvas} aria-hidden="true" />
      <canvas ref={overlay} aria-hidden="true" />
      <p id="viewport-help" hidden>
        Drag to turn the view. Hold Shift to move it. Turn the wheel to zoom. Hold Control and drag to select
        objects in a rectangle. The arrow keys move the selected objects. Page Up and Page Down move them up
        and down.
      </p>
      {supported ? (
        <div className="viewport__labels">
          {(quad ? quadOrder : [activeCamera]).map((index) => (
            <span
              key={index}
              data-active={(quad && index === activeCamera) || undefined}
              onPointerDown={() => setState({ activeCamera: index })}
            >
              {cameraName(cameras[index]!)}
            </span>
          ))}
        </div>
      ) : (
        <div className="viewport__message">
          <Alert tone="warning" title="The 3D view needs WebGL2">
            This browser does not have it, or it is turned off. You can still change the scene in the panels,
            and import and export it.
          </Alert>
        </div>
      )}
    </div>
  );
}
