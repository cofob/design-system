<script lang="ts">
  import { Timeline } from "@cofob/design-system-svelte";
  import { Package, Truck } from "@lucide/svelte";
</script>

{#snippet packed()}<Package />{/snippet}
{#snippet sent()}<Truck />{/snippet}

<Timeline
  aria-label="Order"
  items={[
    { id: "packed", title: "Packed", marker: packed },
    { id: "sent", title: "Sent", marker: sent, tone: "success", toneLabel: "Current step" },
    { id: "delivered", title: "Delivery", marker: "3" },
  ]}
/>
