import { TerminalCodeBlock } from "@cofob/design-system-react";

export function TerminalCodeBlockPromptExample() {
  return (
    <TerminalCodeBlock
      label="PowerShell"
      prompt="PS>"
      entries={[{ command: "node --version", output: "v24.11.0" }]}
    />
  );
}
