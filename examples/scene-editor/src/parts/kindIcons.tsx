import { Box, Circle, Cone, Cylinder, Folder, Lightbulb, Square, Sun, Torus } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ObjectKind } from "../scene/types";

export const kindIcons: Record<ObjectKind, LucideIcon> = {
  box: Box,
  sphere: Circle,
  cylinder: Cylinder,
  cone: Cone,
  torus: Torus,
  plane: Square,
  directional: Sun,
  point: Lightbulb,
  group: Folder,
};

export function KindIcon({ kind }: { kind: ObjectKind }) {
  const Icon = kindIcons[kind];
  return <Icon />;
}
