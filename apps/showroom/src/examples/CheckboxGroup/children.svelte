<script lang="ts">
  import { Checkbox, CheckboxGroup } from "@cofob/design-system-svelte";
</script>

<CheckboxGroup name="allergies" label="Allergies">
  <Checkbox name="allergies" value="nuts" label="Nuts" />
  <Checkbox name="allergies" value="milk" label="Milk" />
  <input class="cf-input" name="otherAllergies" aria-label="Other allergies" placeholder="Other" />
</CheckboxGroup>
