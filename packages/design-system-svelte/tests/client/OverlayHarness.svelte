<script lang="ts">
  import { useConfirm } from "../../src/lib/index.js";

  let { onResult }: { onResult: (confirmed: boolean) => void } = $props();
  const confirm = useConfirm();
</script>

<button id="ask" onclick={async () => onResult(await confirm({ title: "Sure?" }))}>Ask</button>
