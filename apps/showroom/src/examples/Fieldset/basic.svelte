<script lang="ts">
  import { Fieldset, TextField } from "@cofob/design-system-svelte";
</script>

<Fieldset label="Address" description="We send the invoice to this address.">
  <TextField label="Street" name="street" autocomplete="street-address" />
  <TextField label="City" name="city" autocomplete="address-level2" />
</Fieldset>
