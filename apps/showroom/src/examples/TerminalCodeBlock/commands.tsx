import { TerminalCodeBlock } from "@cofob/design-system-react";

const entries = [
  { command: "git switch main" },
  { command: "git pull", output: "Already up to date." },
  { command: 'npm run build -- --mode "production"', output: "42 pages built" },
];

export function TerminalCodeBlockCommandsExample() {
  return <TerminalCodeBlock label="Build the site" entries={entries} />;
}
