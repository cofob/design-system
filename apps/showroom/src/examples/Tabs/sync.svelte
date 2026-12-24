<script lang="ts">
  import { Stack, Tabs } from "@cofob/design-system-svelte";

  const install = [
    { id: "npm", label: "npm", content: "npm install sharp" },
    { id: "pnpm", label: "pnpm", content: "pnpm add sharp" },
  ];
  const build = [
    { id: "npm", label: "npm", content: "npm run build" },
    { id: "pnpm", label: "pnpm", content: "pnpm build" },
  ];
</script>

<Stack>
  <Tabs label="Install" tabs={install} syncKey="package-manager" />
  <Tabs label="Build" tabs={build} syncKey="package-manager" />
</Stack>
