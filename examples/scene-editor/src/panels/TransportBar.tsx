import { ButtonGroup, IconButton, NumberField, ToggleGroup } from "@cofob/design-system-react";
import {
  ChevronFirst,
  ChevronLast,
  CircleDot,
  Diamond,
  Pause,
  Play,
  Repeat,
  StepBack,
  StepForward,
} from "lucide-react";
import type { ReactNode } from "react";
import { findCommand, runCommand } from "../commands";
import { setState, useEditor } from "../store/store";

const run = (id: string) => () => runCommand(findCommand(id));

/** Playback, the current frame, and what is specific for a panel. */
export function TransportBar({ children }: { children?: ReactNode }) {
  const playing = useEditor((state) => state.playing);
  const frame = useEditor((state) => Math.round(state.frame));
  const length = useEditor((state) => state.scene.length);
  const loop = useEditor((state) => state.loop);
  const autoKey = useEditor((state) => state.autoKey);
  const hasSelection = useEditor((state) => state.selection.length > 0);
  return (
    <>
      <ButtonGroup label="Playback">
        <IconButton
          size="sm"
          variant="ghost"
          label="First frame"
          icon={ChevronFirst}
          onClick={run("first-frame")}
        />
        <IconButton
          size="sm"
          variant="ghost"
          label="Previous key"
          icon={StepBack}
          onClick={run("previous-key")}
        />
        <IconButton
          size="sm"
          variant="ghost"
          label={playing ? "Pause animation" : "Play animation"}
          icon={playing ? Pause : Play}
          onClick={run("play")}
        />
        <IconButton size="sm" variant="ghost" label="Next key" icon={StepForward} onClick={run("next-key")} />
        <IconButton
          size="sm"
          variant="ghost"
          label="Last frame"
          icon={ChevronLast}
          onClick={run("last-frame")}
        />
      </ButtonGroup>
      <NumberField
        size="sm"
        containerClassName="frame-field"
        aria-label="Frame"
        min={0}
        max={length}
        value={frame}
        onValueChange={(value) => {
          if (value !== null && value !== frame) setState({ frame: Math.round(value), playing: false });
        }}
      />
      <ToggleGroup
        size="sm"
        label="Playback options"
        iconOnly
        multiple
        items={[
          { value: "loop", label: "Repeat", icon: <Repeat /> },
          { value: "autoKey", label: "Automatic keys", icon: <CircleDot /> },
        ]}
        value={[...(loop ? ["loop"] : []), ...(autoKey ? ["autoKey"] : [])]}
        onValueChange={(value) =>
          setState({ loop: value.includes("loop"), autoKey: value.includes("autoKey") })
        }
      />
      <IconButton
        size="sm"
        variant="ghost"
        label="Insert keys"
        icon={Diamond}
        disabled={!hasSelection}
        onClick={run("insert-key")}
      />
      {children}
    </>
  );
}
