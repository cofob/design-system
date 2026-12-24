<script lang="ts">
  import { Tabs } from "@cofob/design-system-svelte";

  const sections = [
    { id: "profile", label: "Profile", content: "Your name and photo." },
    { id: "security", label: "Security", content: "Your password and sessions." },
  ];
</script>

<Tabs label="Settings" tabs={sections} orientation="vertical" />
