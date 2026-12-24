<script lang="ts">
  import { PasswordInput } from "@cofob/design-system-svelte";
</script>

<PasswordInput
  label="New password"
  name="new-password"
  autocomplete="new-password"
  minlength={12}
  description="At least 12 characters."
  required
/>
