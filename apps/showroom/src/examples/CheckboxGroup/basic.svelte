<script lang="ts">
  import { CheckboxGroup } from "@cofob/design-system-svelte";

  const channels = [
    { value: "email", label: "Email" },
    { value: "push", label: "Push" },
    { value: "sms", label: "SMS" },
  ];
</script>

<CheckboxGroup name="channels" label="Notifications" options={channels} defaultValue={["email"]} />
