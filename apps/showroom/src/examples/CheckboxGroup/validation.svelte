<script lang="ts">
  import { Button, CheckboxGroup, Stack } from "@cofob/design-system-svelte";

  const toppings = [
    { value: "cheese", label: "Cheese" },
    { value: "olives", label: "Olives" },
  ];

  let selected = $state<string[]>([]);
  let error = $state("");
</script>

<form
  onsubmit={(event) => {
    event.preventDefault();
    error = selected.length > 0 ? "" : "Select at least one topping.";
  }}
>
  <Stack>
    <CheckboxGroup name="toppings" label="Toppings" options={toppings} bind:value={selected} {error} />
    <Button type="submit">Order</Button>
  </Stack>
</form>
