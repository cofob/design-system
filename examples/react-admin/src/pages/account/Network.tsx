import { Slider, Stack, Switch } from "@cofob/design-system-react";
import { useFormat } from "../../components/format";
import { updateSettings, useSettings } from "../../store/store";

export function Network() {
  const { delay, failing } = useSettings();
  const format = useFormat();
  return (
    <Stack>
      <Switch
        label="All requests fail"
        description="Each change goes back to the old value. Pages that are not loaded show an error."
        checked={failing}
        onCheckedChange={(value) => updateSettings({ failing: value })}
      />
      <Slider
        label="Time of each request"
        min={0}
        max={3000}
        step={100}
        value={delay}
        showValue
        formatValue={(value) => `${format.number(value)} ms`}
        onValueChange={(value) => updateSettings({ delay: value })}
      />
    </Stack>
  );
}
