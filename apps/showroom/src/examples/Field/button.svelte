<script lang="ts">
  import { Button, Field, Inline } from "@cofob/design-system-svelte";

  let input: HTMLInputElement;
</script>

<Field label="Invite link" forId="invite-link">
  <Inline gap="sm" wrap={false}>
    <input bind:this={input} class="cf-input" id="invite-link" value="https://example.com/i/4f2a" readonly />
    <Button variant="secondary" onclick={() => input.select()}>Select</Button>
  </Inline>
</Field>
