<script lang="ts">
  import { Select } from "@cofob/design-system-svelte";

  const roles = [
    { value: "editor", label: "Editor" },
    { value: "viewer", label: "Viewer" },
  ];
</script>

<Select
  label="Role"
  name="role"
  placeholder="Choose a role"
  description="You can change it later."
  options={roles}
  required
/>
