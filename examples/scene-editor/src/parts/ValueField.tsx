import { NumberField, type NumberFieldProps } from "@cofob/design-system-react";
import { finishEdit } from "../store/store";

export interface ValueFieldProps extends Omit<
  NumberFieldProps,
  "value" | "onChange" | "onValueChange" | "onValueCommit"
> {
  value: number;
  /** The value has keys, or a key at the current frame. */
  keyed?: "track" | "key" | undefined;
  onChange: (value: number) => void;
}

/** A number of the scene. All steps of one drag are one entry in the history. */
export function ValueField({ keyed, onChange, ...props }: ValueFieldProps) {
  return (
    <NumberField
      size="sm"
      step={0.1}
      scrub
      calculate
      showStepButtons={false}
      maximumFractionDigits={3}
      containerClassName={keyed && `value-field--${keyed}`}
      onFocus={(event) => event.currentTarget.select()}
      onValueChange={(value) => value !== null && onChange(value)}
      onValueCommit={finishEdit}
      {...props}
    />
  );
}
