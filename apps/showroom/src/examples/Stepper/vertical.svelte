<script lang="ts">
  import { Stepper } from "@cofob/design-system-svelte";

  const steps = [
    { id: "packed", label: "Packed", description: "14 July" },
    { id: "sent", label: "Sent", description: "15 July" },
    { id: "delivered", label: "Delivered", description: "Expected on 17 July" },
  ];
</script>

<Stepper label="Delivery" orientation="vertical" completeLabel="Done" currentStep="sent" items={steps} />
