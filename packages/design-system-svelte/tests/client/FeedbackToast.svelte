<script lang="ts">
  import { useToast } from "../../src/lib/index.js";

  let { name }: { name: string } = $props();
  const { toast } = useToast();
</script>

<button type="button" id={name} onclick={() => toast({ title: name, duration: 0 })}>{name}</button>
