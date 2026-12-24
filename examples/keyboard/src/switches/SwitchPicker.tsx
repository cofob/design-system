import { Button, Inline, Select, Text } from "@cofob/design-system-react";
import { Volume2 } from "lucide-react";
import { useState } from "react";
import type { Change } from "../config/useConfiguration";
import { playPress } from "../sound/click";
import { ForceCurve } from "./ForceCurve";
import { getSwitch, switches } from "./switches";

/** Switch selection in the configurator: one chart and one sound for the selected switch. */
export function SwitchPicker({ value, change }: { value: string; change: Change }) {
  const selected = getSwitch(value);
  const [travel, setTravel] = useState(2);
  return (
    <>
      <Select
        label="Switch"
        hint={`${selected.type}. ${selected.description}.`}
        value={value}
        onChange={(event) => change({ switch: event.target.value })}
        options={switches.map(({ id, name }) => ({ value: id, label: name }))}
      />
      <ForceCurve selected={selected} travel={travel} onTravelChange={setTravel} />
      <Inline justify="between">
        <Text size="sm" tone="muted">
          {selected.loudness} dB at 30 cm
        </Text>
        <Button variant="secondary" size="sm" startIcon={Volume2} onClick={() => playPress(selected)}>
          Play the sound
        </Button>
      </Inline>
    </>
  );
}
