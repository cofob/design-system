<script lang="ts">
  import { checkPassword, ratePassword } from "$lib/password";
  import { Meter, PasswordInput, Stack, StatusIndicator, VisuallyHidden } from "@cofob/design-system-svelte";
  import { enhanced } from "$lib/enhanced.svelte";

  let { name, currentHint }: { name: string; currentHint: string } = $props();

  let password = $state("");
  const rating = $derived(ratePassword(password, name));
</script>

<PasswordInput label="Current password" name="currentPassword" description={currentHint} required />
<PasswordInput
  label="New password"
  name="newPassword"
  autocomplete="new-password"
  required
  bind:value={password}
/>
{#if enhanced.current}
  <Meter label="Strength" value={rating.value} max={4} valueLabel={rating.label} />
{/if}
<Stack as="ul" gap="xs" role="list" aria-label="Password rules">
  {#each checkPassword(password, name) as rule (rule.label)}
    <li>
      <StatusIndicator tone={rule.met ? "success" : "neutral"}>
        {rule.label}{#if rule.met}<VisuallyHidden>, done</VisuallyHidden>{/if}
      </StatusIndicator>
    </li>
  {/each}
</Stack>
