import { useState } from "react";
import { Button, CheckboxGroup, Stack } from "@cofob/design-system-react";

const toppings = [
  { value: "cheese", label: "Cheese" },
  { value: "olives", label: "Olives" },
];

export function CheckboxGroupValidationExample() {
  const [error, setError] = useState("");

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const selected = new FormData(event.currentTarget).has("toppings");
        setError(selected ? "" : "Select at least one topping.");
      }}
    >
      <Stack>
        <CheckboxGroup name="toppings" label="Toppings" options={toppings} error={error} />
        <Button type="submit">Order</Button>
      </Stack>
    </form>
  );
}
