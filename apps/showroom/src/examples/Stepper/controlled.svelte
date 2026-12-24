<script lang="ts">
  import { Container, Stack, Stepper, Text } from "@cofob/design-system-svelte";

  const steps = [
    { id: "address", label: "Address" },
    { id: "payment", label: "Payment" },
    { id: "confirm", label: "Confirm" },
  ];
  let step = $state("address");
</script>

<Container size="narrow"
  ><Stack>
    <Stepper label="Checkout" currentStep={step} items={steps} onStepChange={(id) => (step = id)} />
    <Text>Current step: {step}</Text>
  </Stack></Container
>
