<script lang="ts">
  import { Button, Captcha, Stack } from "@cofob/design-system-svelte";
  import type { CaptchaState } from "@cofob/design-system-svelte";

  let status = $state<CaptchaState>("idle");

  // Replace the timer with a request to your verification endpoint.
  async function verify() {
    status = "verifying";
    await new Promise((resolve) => setTimeout(resolve, 1500));
    status = "success";
  }
</script>

<form onsubmit={(event) => event.preventDefault()}>
  <Stack align="start">
    <Captcha state={status} onclick={verify} />
    <Button type="submit" disabled={status !== "success"}>Send</Button>
  </Stack>
</form>
