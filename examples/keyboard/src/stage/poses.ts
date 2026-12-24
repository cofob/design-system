import type { Pose } from "./view";

/** Groups of the configurator. The camera shows the part that a group changes. */
export type FocusId =
  "layout" | "case" | "tent" | "knob" | "keycaps" | "switches" | "cable" | "engraving" | undefined;

type View = Omit<Pose, "inset">;

const overview: View = { yaw: -16, pitch: 36, zoom: 1, target: [0, 6, 6], explode: 0 };

const focusViews: Record<NonNullable<FocusId>, View> = {
  layout: { yaw: 0, pitch: 66, zoom: 1, target: [0, 6, 0], explode: 0 },
  case: { yaw: -30, pitch: 24, zoom: 1.25, target: [-20, 8, 10], explode: 0 },
  tent: { yaw: 0, pitch: 7, zoom: 1, target: [0, 16, 0], explode: 0 },
  knob: { yaw: 16, pitch: 38, zoom: 2.6, target: "knob", explode: 0 },
  keycaps: { yaw: -14, pitch: 42, zoom: 1.8, target: "left", explode: 0 },
  switches: { yaw: -22, pitch: 24, zoom: 1.9, target: "left", explode: 0.4 },
  cable: { yaw: 24, pitch: 40, zoom: 0.8, target: [50, 0, -50], explode: 0 },
  engraving: { yaw: -6, pitch: 56, zoom: 3, target: "engraving", explode: 0 },
};

export function getFocusView(focus: FocusId): View {
  return focus ? focusViews[focus] : overview;
}

export const introView: View = { yaw: -20, pitch: 30, zoom: 1, target: [0, 0, 0], explode: 0 };

export function getPartsView(explode: number): View {
  return { yaw: 24, pitch: 20, zoom: 1.75, target: "left", explode };
}
