<script lang="ts">
  import { Select, Stack, Text } from "@cofob/design-system-svelte";

  const orders = [
    { value: "newest", label: "Newest first" },
    { value: "oldest", label: "Oldest first" },
  ];

  let order = $state("newest");
</script>

<Stack gap="sm">
  <Select label="Order" name="order" options={orders} bind:value={order} />
  <Text>Order: {order}</Text>
</Stack>
