import { TerminalCodeBlock } from "@cofob/design-system-react";

const output = [
  "\u001b[32m✓\u001b[0m 212 passed",
  "\u001b[1;31m✗ 2 failed\u001b[0m",
  "\u001b]8;;https://example.com/report\u0007Open the report\u001b]8;;\u0007",
].join("\n");

export function TerminalCodeBlockColorsExample() {
  return <TerminalCodeBlock label="Test results" entries={[{ command: "npm test", output }]} />;
}
