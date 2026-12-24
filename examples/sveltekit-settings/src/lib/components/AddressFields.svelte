<script lang="ts">
  import { Grid, Select, TextField, type SelectOption } from "@cofob/design-system-svelte";

  interface Address {
    name: string;
    street: string;
    postalCode: string;
    city: string;
    country: string;
    vatId: string;
  }

  let { address, countries }: { address: Address; countries: SelectOption[] } = $props();
</script>

<TextField
  label="Name or company"
  name="name"
  autocomplete="billing organization"
  required
  value={address.name}
/>
<TextField
  label="Street and number"
  name="street"
  autocomplete="billing street-address"
  required
  value={address.street}
/>
<Grid columns={2} minColumnWidth="12rem">
  <TextField
    label="Postal code"
    name="postalCode"
    autocomplete="billing postal-code"
    required
    value={address.postalCode}
  />
  <TextField label="City" name="city" autocomplete="billing address-level2" required value={address.city} />
  <Select
    label="Country"
    name="country"
    autocomplete="billing country"
    options={countries}
    value={address.country}
  />
  <TextField label="VAT ID" name="vatId" description="Optional" value={address.vatId} />
</Grid>
