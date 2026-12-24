<script lang="ts">
  import { Stepper } from "@cofob/design-system-svelte";

  const steps = [
    { id: "account", label: "Account" },
    { id: "domain", label: "Domain" },
    { id: "review", label: "Review" },
  ];
</script>

<Stepper label="Site setup" currentStep="domain" items={steps} />
