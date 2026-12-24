<script lang="ts">
  import { Fieldset, TextField } from "@cofob/design-system-svelte";
</script>

<Fieldset label="Contact" name="contact" error="Enter an email address or a phone number.">
  <TextField label="Work email" name="work-email" type="email" />
  <TextField label="Phone" name="phone" type="tel" />
</Fieldset>
