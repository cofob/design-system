import { CircularProgress } from "@cofob/design-system-react";

export function CircularProgressFormatExample() {
  return (
    <CircularProgress
      label="Completed lessons"
      value={3}
      max={8}
      formatValue={(_percentage, value, max) => `${value} / ${max}`}
    />
  );
}
