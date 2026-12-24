<script lang="ts">
  import { Stack, ToggleGroup } from "@cofob/design-system-svelte";
</script>

<Stack gap="sm" align="start">
  <ToggleGroup
    label="Channels"
    defaultValue={["email"]}
    items={[
      { value: "email", label: "Email" },
      { value: "sms", label: "SMS", disabled: true },
      { value: "push", label: "Push" },
    ]}
  />
  <ToggleGroup
    label="Locked channels"
    disabled
    defaultValue={["email"]}
    items={[
      { value: "email", label: "Email" },
      { value: "push", label: "Push" },
    ]}
  />
</Stack>
