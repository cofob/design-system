<script lang="ts">
  import { Combobox } from "@cofob/design-system-svelte";

  const channels = [
    { value: "email", label: "Email" },
    { value: "push", label: "Push" },
    { value: "slack", label: "Slack" },
    { value: "sms", label: "SMS" },
  ];
</script>

<Combobox label="Channels" name="channels" options={channels} defaultValue={["email", "push"]} multiple />
