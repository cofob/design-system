import { useState } from "react";
import { Select, Stack, Text } from "@cofob/design-system-react";

const orders = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];

export function SelectControlledExample() {
  const [order, setOrder] = useState("newest");

  return (
    <Stack gap="sm">
      <Select
        label="Order"
        name="order"
        options={orders}
        value={order}
        onChange={(event) => setOrder(event.target.value)}
      />
      <Text>Order: {order}</Text>
    </Stack>
  );
}
