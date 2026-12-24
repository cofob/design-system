import { Stack, Tabs } from "@cofob/design-system-react";

const install = [
  { id: "npm", label: "npm", content: "npm install sharp" },
  { id: "pnpm", label: "pnpm", content: "pnpm add sharp" },
];
const build = [
  { id: "npm", label: "npm", content: "npm run build" },
  { id: "pnpm", label: "pnpm", content: "pnpm build" },
];

export function TabsSyncExample() {
  return (
    <Stack>
      <Tabs label="Install" items={install} syncKey="package-manager" />
      <Tabs label="Build" items={build} syncKey="package-manager" />
    </Stack>
  );
}
