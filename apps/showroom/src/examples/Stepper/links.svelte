<script lang="ts">
  import { Stepper } from "@cofob/design-system-svelte";

  const steps = [
    { id: "plan", label: "Plan", href: "/order/plan/" },
    { id: "details", label: "Details", href: "/order/details/" },
    { id: "summary", label: "Summary", href: "/order/summary/", disabled: true },
  ];
</script>

<Stepper label="Order" currentStep="details" items={steps} />
