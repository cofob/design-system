<script lang="ts">
  import { RadioGroup } from "@cofob/design-system-svelte";

  const contacts = [
    { value: "email", label: "Email" },
    { value: "phone", label: "Phone" },
  ];
</script>

<RadioGroup name="contact" label="Contact method" error="Choose a contact method." options={contacts} />
