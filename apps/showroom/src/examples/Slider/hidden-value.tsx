import { Slider } from "@cofob/design-system-react";

export function SliderHiddenValueExample() {
  return (
    <Slider
      label="Balance"
      name="balance"
      min={-1}
      max={1}
      step={0.1}
      showValue={false}
      containerClassName="player-balance"
    />
  );
}
