import { StatusBar, StatusIndicator } from "@cofob/design-system-react";
import { useSyncExternalStore } from "react";
import { isMesh } from "./scene/types";
import { useEditor } from "./store/store";
import { getStats, subscribeStats } from "./viewport/controller";

const count = new Intl.NumberFormat("en");
const toolHints = {
  select: "Click an object to select it",
  move: "Drag an arrow or a square to move",
  rotate: "Drag a circle to rotate",
  scale: "Drag a square to scale",
} as const;

export function StatusLine() {
  const stats = useSyncExternalStore(subscribeStats, getStats);
  const { objects } = useEditor((state) => state.scene);
  const selection = useEditor((state) => state.selection);
  const pointer = useEditor((state) => state.pointer);
  const tool = useEditor((state) => state.tool);
  const frame = useEditor((state) => Math.round(state.frame));
  const length = useEditor((state) => state.scene.length);
  const saved = useEditor((state) => state.saved);
  const meshes = objects.filter(({ kind }) => isMesh(kind)).length;
  return (
    <footer>
      <StatusBar
        end={
          <>
            {pointer && (
              <span className="pointer-position">
                {(["X", "Y", "Z"] as const).map((axis, index) => (
                  <span key={axis}>
                    {axis} {pointer[index]!.toFixed(2)}
                  </span>
                ))}
              </span>
            )}
            <span>
              Frame {frame} of {length}
            </span>
          </>
        }
      >
        <StatusIndicator tone={saved ? "success" : "warning"}>
          {saved ? "Saved" : "Not saved"}
        </StatusIndicator>
        <span>
          {count.format(objects.length)} {objects.length === 1 ? "object" : "objects"}, {selection.length}{" "}
          selected
        </span>
        <span>{toolHints[tool]}</span>
        <span>
          {count.format(meshes)} {meshes === 1 ? "mesh" : "meshes"}
        </span>
        <span>{count.format(stats.triangles)} triangles</span>
        <span>{count.format(stats.drawCalls)} draw calls</span>
        <span>{stats.milliseconds.toFixed(1)} ms</span>
      </StatusBar>
    </footer>
  );
}
