import { TerminalCodeBlock } from "@cofob/design-system-react";

export function TerminalCodeBlockLabelsExample() {
  return (
    <TerminalCodeBlock
      label="Free disk space"
      outputLabel="Disk space"
      copyLabel="Copy"
      copiedLabel="Done"
      copyErrorLabel="Copy failed"
      copyResetAfter={4000}
      entries={[{ command: "df -h /", output: "/dev/sda1  40G  12G  26G  32% /" }]}
    />
  );
}
