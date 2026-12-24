<script lang="ts">
  import { CheckboxGroup } from "@cofob/design-system-svelte";

  const scopes = [
    { value: "read", label: "Read", description: "List and download files." },
    { value: "write", label: "Write", description: "Upload and delete files." },
  ];
</script>

<CheckboxGroup name="scopes" label="Token access" description="You can change this later." options={scopes} />
