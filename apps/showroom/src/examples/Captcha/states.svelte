<script lang="ts">
  import { Captcha, Stack } from "@cofob/design-system-svelte";
</script>

<Stack gap="sm">
  <Captcha state="idle" />
  <Captcha state="verifying" />
  <Captcha state="success" />
  <Captcha state="error" />
</Stack>
