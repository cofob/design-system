<script lang="ts">
  import { Stepper } from "@cofob/design-system-svelte";

  const steps = [
    { id: "build", label: "Build" },
    { id: "test", label: "Test", description: "2 tests failed", state: "error" as const },
    { id: "deploy", label: "Deploy" },
  ];
</script>

<Stepper label="Release" errorLabel="Not passed" currentStep="test" items={steps} />
